/*
 * (c) Copyright Ascensio System SIA 2010-2023
 *
 * This program is a free software product. You can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License (AGPL)
 * version 3 as published by the Free Software Foundation. In accordance with
 * Section 7(a) of the GNU AGPL its Section 15 shall be amended to the effect
 * that Ascensio System SIA expressly excludes the warranty of non-infringement
 * of any third-party rights.
 *
 * This program is distributed WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR  PURPOSE. For
 * details, see the GNU AGPL at: http://www.gnu.org/licenses/agpl-3.0.html
 *
 * You can contact Ascensio System SIA at 20A-6 Ernesta Birznieka-Upish
 * street, Riga, Latvia, EU, LV-1050.
 *
 * The  interactive user interfaces in modified source and object code versions
 * of the Program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU AGPL version 3.
 *
 * Pursuant to Section 7(b) of the License you must retain the original Product
 * logo when distributing the program. Pursuant to Section 7(e) we decline to
 * grant you any rights under trademark law for use of our trademarks.
 *
 * All the Product's GUI elements, including illustrations and icon sets, as
 * well as technical writing content are licensed under the terms of the
 * Creative Commons Attribution-ShareAlike 4.0 International. See the License
 * terms at http://creativecommons.org/licenses/by-sa/4.0/legalcode
 *
 */
/**
 *    FileMenuPanels.js
 *
 *    Contains views for menu 'File'
 *
 *    Created by Maxim Kadushkin on 20 February 2014
 *    Copyright (c) 2018 Ascensio System SIA. All rights reserved.
 *
 */

define([
    'text!presentationeditor/main/app/template/TemplatesPanel.template',
    'common/main/lib/view/DocumentAccessDialog',
    'common/main/lib/view/AutoCorrectDialog',
    'common/main/lib/component/CheckBox'
], function (templatesPanel) {
    'use strict';

    !PE.Views.FileMenuPanels && (PE.Views.FileMenuPanels = {});

    PE.Views.FileMenuPanels.ViewSaveAs = Common.UI.BaseView.extend({
        el: '#panel-saveas',
        menu: undefined,

        formats: [[
            {name: 'PPTX',  imgCls: 'pptx',  type: Asc.c_oAscFileType.PPTX},
            {name: 'PPSX',  imgCls: 'ppsx',  type: Asc.c_oAscFileType.PPSX},
            {name: 'PDF',   imgCls: 'pdf',   type: Asc.c_oAscFileType.PDF},
            {name: 'ODP',   imgCls: 'odp',   type: Asc.c_oAscFileType.ODP}
        ],[
            {name: 'POTX',  imgCls: 'potx',   type: Asc.c_oAscFileType.POTX},
            {name: 'PPTM',  imgCls: 'pptm',  type: Asc.c_oAscFileType.PPTM},
            {name: 'PDFA',  imgCls: 'pdfa',  type: Asc.c_oAscFileType.PDFA},
            {name: 'OTP',   imgCls: 'otp',   type: Asc.c_oAscFileType.OTP}
        ], [
            {name: 'JPG',   imgCls: 'jpg',  type: Asc.c_oAscFileType.JPG},
            {name: 'PNG',   imgCls: 'png',  type: Asc.c_oAscFileType.PNG}
        ]],


        template: _.template([
            '<div class="content-container">',
                '<div class="header"><%= header %></div>',
                '<div class="format-items">',
                    '<% _.each(rows, function(row) { %>',
                        '<% _.each(row, function(item) { %>',
                            '<% if (item.type!==Asc.c_oAscFileType.PPTM || fileType=="pptm") { %>',
                                '<div class="format-item"><div class="btn-doc-format" format="<%= item.type %>" data-hint="2" data-hint-direction="left-top" data-hint-offset="4, 4">',
                                    '<div class ="svg-format-<%= item.imgCls %>"></div>',
                                '</div></div>',
                            '<% } %>',
                        '<% }) %>',
                        '<div class="divider"></div>',
                    '<% }) %>',
                '</div>',
            '</div>'
        ].join('')),

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);

            this.menu = options.menu;
            this.fileType = options.fileType;

            Common.NotificationCenter.on({
                'window:resize': _.bind(function() {
                    var divided = Common.Utils.innerWidth() >= this.maxWidth;
                    if (this.isDivided !== divided) {
                        this.$el.find('.divider').css('width', divided ? '100%' : '0');
                        this.isDivided = divided;
                    }
                }, this)
            });
        },

        render: function() {
            this.$el.html(this.template({rows:this.formats,
                fileType: (this.fileType || 'pptx').toLowerCase(),
                header: /*this.textDownloadAs*/ Common.Locale.get('btnDownloadCaption', {name:'PE.Views.FileMenu', default:this.textDownloadAs})}));
            $('.btn-doc-format',this.el).on('click', _.bind(this.onFormatClick,this));

            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.$el,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            var itemWidth = 70 + 24, // width + margin
                maxCount = 0;
            this.formats.forEach(_.bind(function (item, index) {
                var count = item.length;
                if (count > maxCount) {
                    maxCount = count;
                }
            }, this));
            this.maxWidth = $('#file-menu-panel .panel-menu').outerWidth() + 20 + 10 + itemWidth * maxCount; // menu + left padding + margin

            if (Common.Utils.innerWidth() >= this.maxWidth) {
                this.$el.find('.divider').css('width', '100%');
                this.isDivided = true;
            }

            return this;
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);
            this.scroller && this.scroller.update();
        },

        onFormatClick: function(e) {
            var type = e.currentTarget.attributes['format'];
            if (!_.isUndefined(type) && this.menu) {
                this.menu.fireEvent('saveas:format', [this.menu, parseInt(type.value)]);
            }
        },

        textDownloadAs: "Download as"
    });

    PE.Views.FileMenuPanels.ViewSaveCopy = Common.UI.BaseView.extend({
        el: '#panel-savecopy',
        menu: undefined,

        formats: [[
            {name: 'PPTX',  imgCls: 'pptx',  type: Asc.c_oAscFileType.PPTX, ext: '.pptx'},
            {name: 'PPSX',  imgCls: 'ppsx',  type: Asc.c_oAscFileType.PPSX, ext: '.ppsx'},
            {name: 'PDF',   imgCls: 'pdf',   type: Asc.c_oAscFileType.PDF, ext: '.pdf'},
            {name: 'ODP',   imgCls: 'odp',   type: Asc.c_oAscFileType.ODP, ext: '.odp'}
        ],[
            {name: 'POTX',  imgCls: 'potx',   type: Asc.c_oAscFileType.POTX, ext: '.potx'},
            {name: 'PPTM',  imgCls: 'pptm',  type: Asc.c_oAscFileType.PPTM, ext: '.pptm'},
            {name: 'PDFA',  imgCls: 'pdfa',  type: Asc.c_oAscFileType.PDFA, ext: '.pdf'},
            {name: 'OTP',   imgCls: 'otp',   type: Asc.c_oAscFileType.OTP, ext: '.otp'}
        ], [
            {name: 'JPG',   imgCls: 'jpg',  type: Asc.c_oAscFileType.JPG, ext: '.zip'},
            {name: 'PNG',   imgCls: 'png',  type: Asc.c_oAscFileType.PNG, ext: '.zip'}
        ]],

        template: _.template([
            '<div class="content-container">',
                '<div class="header"><%= header %></div>',
                '<div class="format-items">',
                    '<% _.each(rows, function(row) { %>',
                        '<% _.each(row, function(item) { %>',
                            '<% if (item.type!==Asc.c_oAscFileType.PPTM || fileType=="pptm") { %>',
                                '<div class="format-item"><div class="btn-doc-format" format="<%= item.type %>" format-ext="<%= item.ext %>" data-hint="2" data-hint-direction="left-top" data-hint-offset="4, 4">',
                                    '<div class ="svg-format-<%= item.imgCls %>"></div>',
                                '</div></div>',
                            '<% } %>',
                        '<% }) %>',
                        '<div class="divider"></div>',
                    '<% }) %>',
                '</div>',
            '</div>'
        ].join('')),

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);

            this.menu = options.menu;
            this.fileType = options.fileType;

            Common.NotificationCenter.on({
                'window:resize': _.bind(function() {
                    var divided = Common.Utils.innerWidth() >= this.maxWidth;
                    if (this.isDivided !== divided) {
                        this.$el.find('.divider').css('width', divided ? '100%' : '0');
                        this.isDivided = divided;
                    }
                }, this)
            });
        },

        render: function() {
            this.$el.html(this.template({rows:this.formats,
                fileType: (this.fileType || 'pptx').toLowerCase(),
                header: /*this.textSaveCopyAs*/ Common.Locale.get('btnSaveCopyAsCaption', {name:'PE.Views.FileMenu', default:this.textSaveCopyAs})}));
            $('.btn-doc-format',this.el).on('click', _.bind(this.onFormatClick,this));

            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.$el,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            var itemWidth = 70 + 24, // width + margin
                maxCount = 0;
            this.formats.forEach(_.bind(function (item, index) {
                var count = item.length;
                if (count > maxCount) {
                    maxCount = count;
                }
            }, this));
            this.maxWidth = $('#file-menu-panel .panel-menu').outerWidth() + 20 + 10 + itemWidth * maxCount; // menu + left padding + margin

            if (Common.Utils.innerWidth() >= this.maxWidth) {
                this.$el.find('.divider').css('width', '100%');
                this.isDivided = true;
            }

            return this;
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);
            this.scroller && this.scroller.update();
        },

        onFormatClick: function(e) {
            var type = e.currentTarget.attributes['format'],
                ext = e.currentTarget.attributes['format-ext'];
            if (!_.isUndefined(type) && !_.isUndefined(ext) && this.menu) {
                this.menu.fireEvent('savecopy:format', [this.menu, parseInt(type.value), ext.value]);
            }
        },

        textSaveCopyAs: "Save Copy as"
    });

    PE.Views.FileMenuPanels.Settings = Common.UI.BaseView.extend(_.extend({
        el: '#panel-settings',
        menu: undefined,
        autoCloseDuration: 5000,

        template: _.template([
        '<div class="flex-settings">',
            '<div class="header"><%= scope.txtAdvancedSettings %></div>',
            '<table><tbody>',
                '<tr class="editsave">',
                    '<td colspan="2" class="group-name top"><label><%= scope.txtEditingSaving %></label></td>',
                '</tr>',
                // R7 [
                (window["AscDesktopEditor"] ?
                '<tr class="periodic-autosave">' +
                    '<td>'+
                        '<span id="fms-chb-periodic-autosave"></span>'+
                    '</td>'+
                    '<td>'+
                        '<div>'+
                            '<div id="fms-input-periodic-autosave"></div>'+
                            '<label style="padding: 4px 0 0 8px;"><%= scope.txtMin %></label>'+
                        '</div>'+
                    '</td>'+
                '</tr>'
                : ''),
                // R7 ]
                '<tr class="autosave">',
                    '<td colspan="2"><span id="fms-chb-autosave"></span></td>',
                '</tr>',
                '<tr class="forcesave">',
                    '<td colspan="2" class="right"><span id="fms-chb-forcesave"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><div id="fms-chb-paste-settings"></div></td>',
                '</tr>',
                '<tr class ="editsave divider-group"></tr>',
                '<tr class="coauth changes">',
                    '<td colspan="2" class="group-name"><label><%= scope.txtCollaboration %></label></td>',
                '</tr>',
                '<tr class="coauth changes">',
                    '<td colspan="2" class="subgroup-name"><label><%= scope.strCoAuthMode %></label></td>',
                '</tr>',
                '<tr class="coauth changes">',
                    '<td colspan="2"><div style="display: flex;">',
                        '<div id="fms-rb-coauth-mode-fast"></div>',
                        '<span style ="display: flex; flex-direction: column;"><label><%= scope.strFast %></label>',
                        '<label class="comment-text"><%= scope.txtFastTip %></label></span>',
                    '</div></td>',
                '</tr>',
                '<tr class="coauth changes">',
                    '<td colspan="2"><div style="display: flex;">',
                        '<div id="fms-rb-coauth-mode-strict"></div>',
                        '<span style ="display: flex; flex-direction: column;"><label><%= scope.strStrict %></label>',
                        '<label class="comment-text"><%= scope.txtStrictTip %></label></span>',
                    '</div></td>',
                '</tr>',
                '<tr class ="coauth changes divider-group"></tr>',
                '<tr class="live-viewer">',
                    '<td colspan="2" class="group-name"><label><%= scope.txtCollaboration %></label></td>',
                '</tr>',
                '<tr class="live-viewer">',
                    '<td colspan="2"><div id="fms-chb-live-viewer"></div></td>',
                '</tr>',
                '<tr class ="live-viewer divider-group"></tr>',
                '<tr class="edit">',
                    '<td colspan="2" class="group-name"><label><%= scope.txtProofing %></label></td>',
                '</tr>',
                '<tr class="edit spellcheck">',
                    '<td colspan="2"><div id="fms-chb-spell-check"></div></td>',
                '</tr>',
                '<tr class="edit spellcheck">',
                    '<td colspan="2"><span id="fms-chb-ignore-uppercase-words"></span></td>',
                '</tr>',
                '<tr class="edit spellcheck">',
                    '<td colspan="2"><span id="fms-chb-ignore-numbers-words"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><button type="button" class="btn btn-text-default" id="fms-btn-auto-correct" style="width:auto; display: inline-block;padding-right: 10px;padding-left: 10px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium"><%= scope.txtAutoCorrect %></button></div></td>',
                '</tr>',
                '<tr class ="edit divider-group"></tr>',
                '<tr>',
                    '<td colspan="2" class="group-name"><label><%= scope.txtWorkspace %></label></td>',
                    '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><span id="fms-chb-align-guides"></span></td>',
                '</tr>',
                '<tr>',
                    '<td colspan="2"><div id="fms-chb-use-alt-key"></div></td>',
                '</tr>',
                '<tr class="ui-rtl">',
                    '<td colspan="2"><div id="fms-chb-rtl-ui"></div></td>',
                '</tr>',
                '<tr class="quick-print">',
                    '<td colspan="2"><div style="display: flex;"><div id="fms-chb-quick-print"></div>',
                        '<span style ="display: flex; flex-direction: column;"><label><%= scope.txtQuickPrint %></label>',
                        '<label class="comment-text"><%= scope.txtQuickPrintTip %></label></span></div>',
                    '</td>',
                '</tr>',
                // R7 [
                '<tr class="print">',
                    '<td colspan="2"><div style="display: flex;"><div id="fms-chb-print"></div>',
                    // '<label class="comment-text"><%= scope.txtPrintTip %></label></span></div>',
                    '</td>',
                '</tr>',
                '<tr class="save">',
                    '<td colspan="2"><div style="display: flex;"><div id="fms-chb-save"></div>',
                    // '<label class="comment-text"><%= scope.txtSaveTip %></label></span></div>',
                    '</td>',
                '</tr>',
                '<tr class="undo">',
                    '<td colspan="2"><div style="display: flex;"><div id="fms-chb-undo"></div>',
                    // '<label class="comment-text"><%= scope.txtUndoTip %></label></span></div>',
                    '</td>',
                '</tr>',
                '<tr class="redo">',
                    '<td colspan="2"><div style="display: flex;"><div id="fms-chb-redo"></div>',
                    // '<label class="comment-text"><%= scope.txtRedoTip %></label></span></div>',
                    '</td>',
                '</tr>',
                // R7 ]
                '<tr class="themes">',
                    '<td><label><%= scope.strTheme %></label></td>',
                    '<td><span id="fms-cmb-theme"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td><label><%= scope.strUnit %></label></td>',
                    '<td><span id="fms-cmb-unit"></span></td>',
                '</tr>',
                '<tr>',
                    '<td><label><%= scope.strZoom %></label></td>',
                    '<td><div id="fms-cmb-zoom" class="input-group-nr"></div></td>',
                '</tr>',
                '<tr>',
                    '<td><label><%= scope.strFontRender %></label></td>',
                    '<td><span id="fms-cmb-font-render"></span></td>',
                '</tr>',
                '<tr class="macros">',
                    '<td><label><%= scope.strMacrosSettings %></label></td>',
                    '<td><div><div id="fms-cmb-macros"></div></div></td>',
                '</tr>',
                '<tr class ="divider-group"></tr>',
                // R7 [
                '<tr class="r7-shortcuts-fms">',
                    '<td colspan="2" class="group-name top"><label><%= scope.txtShortcuts %></label></td>',
                '</tr>',
                '<tr class="r7-shortcuts-fms">',
                    '<td colspan="2"><button type="button" class="btn btn-text-default" id="fms-btn-r7-shortcuts" style="width:auto; display: inline-block;padding-right: 10px;padding-left: 10px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium"><%= scope.strShortcuts %></button></div></td>',
                '</tr>',
                '<tr class="r7-shortcuts-fms divider-group"></tr>',
                // R7 ]
                '<tr class="fms-btn-apply">',
                    '<td style="padding-top:15px; padding-bottom: 15px;"><button class="btn normal dlg-btn primary" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium"><%= scope.okButtonText %></button></td>',
                    '<td></td>',
                '</tr>',
            '</tbody></table>',
        '</div>',
        '<div class="fms-flex-apply hidden">',
            '<table style="margin: 10px 14px;"><tbody>',
                '<tr>',
                    '<td><button class="btn normal dlg-btn primary" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.okButtonText %></button></td>',
                    '<td></td>',
                '</tr>',
            '</tbody></table>',
        '</div>'
        ].join('')),

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);

            this.menu = options.menu;
        },

        render: function(node) {
            var me = this;
            var $markup = $(this.template({scope: this}));

            this.chSpell = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-spell-check'),
                labelText: this.txtSpellCheck,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('change', function(field, newValue, oldValue, eOpts){
                me.chIgnoreUppercase.setDisabled(field.getValue()!=='checked');
                me.chIgnoreNumbers.setDisabled(field.getValue()!=='checked');
            });

            this.chIgnoreUppercase = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-ignore-uppercase-words'),
                labelText: this.strIgnoreWordsInUPPERCASE,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.chIgnoreNumbers = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-ignore-numbers-words'),
                labelText: this.strIgnoreWordsWithNumbers,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.chUseAltKey = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-use-alt-key'),
                labelText: Common.Utils.isMac ? this.txtUseOptionKey : this.txtUseAltKey,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            (Common.Utils.isIE || Common.Utils.isMac && Common.Utils.isGecko) && this.chUseAltKey.$el.parent().parent().hide();

            this.cmbZoom = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-zoom'),
                style       : 'width: 160px;',
                editable    : false,
                menuCls     : 'menu-aligned',
                cls         : 'input-group-nr',
                menuStyle   : 'min-width:100%; max-height: 157px;',
                data        : [
                    { value: -1, displayValue: this.txtFitSlide },
                    { value: -2, displayValue: this.txtFitWidth },
                    { value: 50, displayValue: "50%" },
                    { value: 60, displayValue: "60%" },
                    { value: 70, displayValue: "70%" },
                    { value: 80, displayValue: "80%" },
                    { value: 90, displayValue: "90%" },
                    { value: 100, displayValue: "100%" },
                    { value: 110, displayValue: "110%" },
                    { value: 120, displayValue: "120%" },
                    { value: 150, displayValue: "150%" },
                    { value: 175, displayValue: "175%" },
                    { value: 200, displayValue: "200%" },
                    { value: 300, displayValue: "300%" },
                    { value: 400, displayValue: "400%" },
                    { value: 500, displayValue: "500%" }
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.rbCoAuthModeFast = new Common.UI.RadioBox({
                el          : $markup.findById('#fms-rb-coauth-mode-fast'),
                name        : 'coauth-mode',
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('change', function () {
                me.chAutosave.setValue(1);
            });
            this.rbCoAuthModeFast.$el.parent().on('click', function (){me.rbCoAuthModeFast.setValue(true);});

            this.rbCoAuthModeStrict = new Common.UI.RadioBox({
                el          : $markup.findById('#fms-rb-coauth-mode-strict'),
                name        : 'coauth-mode',
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            this.rbCoAuthModeStrict.$el.parent().on('click', function (){me.rbCoAuthModeStrict.setValue(true);});

            this.chLiveViewer = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-live-viewer'),
                labelText: this.strShowOthersChanges,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.chAutosave = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-autosave'),
                labelText: this.textAutoSave,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('change', function(field, newValue, oldValue, eOpts){
                if (field.getValue()!=='checked' && me.rbCoAuthModeFast.getValue()) {
                    me.rbCoAuthModeStrict.setValue(1);
                }
            });

            this.chForcesave = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-forcesave'),
                labelText: this.textForceSave,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.chAlignGuides = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-align-guides'),
                labelText: this.textAlignGuides,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            var itemsTemplate =
                _.template([
                    '<% _.each(items, function(item) { %>',
                    '<li id="<%= item.id %>" data-value="<%= item.value %>" <% if (item.value === "custom") { %> class="border-top" style="margin-top: 5px;padding-top: 5px;" <% } %> ><a tabindex="-1" type="menuitem" <% if (typeof(item.checked) !== "undefined" && item.checked) { %> class="checked" <% } %> ><%= scope.getDisplayValue(item) %></a></li>',
                    '<% }); %>'
                ].join(''));
            this.cmbFontRender = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-font-render'),
                style       : 'width: 160px;',
                editable    : false,
                menuCls     : 'menu-aligned',
                menuStyle   : 'min-width:100%;',
                cls         : 'input-group-nr',
                itemsTemplate: itemsTemplate,
                data        : [
                    { value: Asc.c_oAscFontRenderingModeType.hintingAndSubpixeling, displayValue: this.txtWin },
                    { value: Asc.c_oAscFontRenderingModeType.noHinting, displayValue: this.txtMac },
                    { value: Asc.c_oAscFontRenderingModeType.hinting, displayValue: this.txtNative },
                    { value: 'custom', displayValue: this.txtCacheMode }
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbFontRender.on('selected', _.bind(this.onFontRenderSelected, this));

            this.cmbUnit = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-unit'),
                style       : 'width: 160px;',
                editable    : false,
                menuCls     : 'menu-aligned',
                menuStyle   : 'min-width:100%;',
                cls         : 'input-group-nr',
                data        : [
                    { value: Common.Utils.Metric.c_MetricUnits['cm'], displayValue: this.txtCm },
                    { value: Common.Utils.Metric.c_MetricUnits['pt'], displayValue: this.txtPt },
                    { value: Common.Utils.Metric.c_MetricUnits['inch'], displayValue: this.txtInch }
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.cmbMacros = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-macros'),
                style       : 'width: 160px;',
                editable    : false,
                menuCls     : 'menu-aligned',
                menuStyle   : 'min-width:100%;',
                cls         : 'input-group-nr',
                data        : [
                    { value: 2, displayValue: this.txtStopMacros, descValue: this.txtStopMacrosDesc },
                    { value: 0, displayValue: this.txtWarnMacros, descValue: this.txtWarnMacrosDesc },
                    { value: 1, displayValue: this.txtRunMacros, descValue: this.txtRunMacrosDesc }
                ],
                itemsTemplate: _.template([
                    '<% _.each(items, function(item) { %>',
                    '<li id="<%= item.id %>" data-value="<%- item.value %>"><a tabindex="-1" type="menuitem" style ="display: flex; flex-direction: column;">',
                    '<label><%= scope.getDisplayValue(item) %></label><label class="comment-text"><%= item.descValue %></label></a></li>',
                    '<% }); %>'
                ].join('')),
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            }).on('selected', function(combo, record) {
                me.lblMacrosDesc.text(record.descValue);
            });
            this.lblMacrosDesc = $markup.findById('#fms-lbl-macros');

            this.chPaste = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-paste-settings'),
                labelText: this.strPasteButton,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.btnAutoCorrect = new Common.UI.Button({
                el: $markup.findById('#fms-btn-auto-correct')
            });
            this.btnAutoCorrect.on('click', _.bind(this.autoCorrect, this));

            this.cmbTheme = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-theme'),
                style       : 'width: 160px;',
                editable    : false,
                menuCls     : 'menu-aligned',
                menuStyle   : 'min-width:100%;',
                cls         : 'input-group-nr',
                dataHint    : '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.chRTL = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-rtl-ui'),
                labelText: this.strRTLSupport,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            $markup.find('.btn.primary').each(function(index, el){
                (new Common.UI.Button({
                    el: $(el)
                })).on('click', _.bind(me.applySettings, me));
            });

            this.chQuickPrint = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-quick-print'),
                labelText: '',
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            this.chQuickPrint.$el.parent().on('click', function (){
                me.chQuickPrint.setValue(!me.chQuickPrint.isChecked());
            });
            // R7 [
            // Periodic autosave
            if (window['AscDesktopEditor']) {
                this.chPeriodicSave = new Common.UI.CheckBox({
                    el: $markup.findById('#fms-chb-periodic-autosave'),
                    labelText: this.txtAutosaveEvery,
                    dataHint: '2',
                    dataHintDirection: 'left',
                    dataHintOffset: 'small'
                });
                this.chPeriodicSave.$el.parent().on('click', function (){
                    me.chPeriodicSave.setValue(!me.chPeriodicSave.isChecked());
                });

                this.inputPeriodicSave = new Common.UI.InputField({
                    el: $markup.findById('#fms-input-periodic-autosave'),
                    style: 'width: 50px;',
                    type: 'number',
                    value: 10,
                });
                this.inputPeriodicSave._input.on('input', (event) => {
                    const $input = $(event.target);
                    const number = Number.parseInt($input.val());
                    if (!Number.isInteger(number)) {
                        this.inputPeriodicSave.setValue('10');
                    } else if (number <= 0) {
                        this.inputPeriodicSave.setValue('1');
                    } else if (number >= 120) {
                        this.inputPeriodicSave.setValue('120');
                    } else {
                        this.inputPeriodicSave.setValue('');
                        this.inputPeriodicSave.setValue(String(number));
                    }
                });

                // If values changed outside
                window.addEventListener('R7PeriodicAutosaveChanged', () => {
                    me.chPeriodicSave.setValue(me.api['asc_R7GetIsPeriodicAutosave']());
                });
            }

            this.chPrint = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-print'),
                labelText: this.txtPrint,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            this.chPrint.$el.parent().on('click', function (){
                me.chPrint.setValue(!me.chPrint.isChecked());
            });

            this.chSave = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-save'),
                labelText: this.txtSave,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            this.chSave.$el.parent().on('click', function (){
                me.chSave.setValue(!me.chSave.isChecked());
            });

            this.chUndo = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-undo'),
                labelText: this.txtUndo,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            this.chUndo.$el.parent().on('click', function (){
                me.chUndo.setValue(!me.chUndo.isChecked());
            });

            this.chRedo = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-redo'),
                labelText: this.txtRedo,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            this.chRedo.$el.parent().on('click', function (){
                me.chRedo.setValue(!me.chRedo.isChecked());
            });

            // сочетания
            this.btnShortcuts = new Common.UI.Button({
                el: $markup.findById('#fms-btn-r7-shortcuts')
            });
            this.btnShortcuts.on('click', _.bind(this.openShortcuts, this));
            // R7 ]
            this.pnlSettings = $markup.find('.flex-settings').addBack().filter('.flex-settings');
            this.pnlApply = $markup.find('.fms-flex-apply').addBack().filter('.fms-flex-apply');
            this.pnlTable = this.pnlSettings.find('table');
            this.trApply = $markup.find('.fms-btn-apply');

            this.$el = $(node).html($markup);

            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.pnlSettings,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            Common.NotificationCenter.on({
                'window:resize': function() {
                    me.isVisible() && me.updateScroller();
                }
            });

            return this;
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);

            this.updateSettings();
            this.updateScroller();
        },

        updateScroller: function() {
            if (this.scroller) {
                Common.UI.Menu.Manager.hideAll();
                var scrolled = this.$el.height()< this.pnlTable.height() + 25 + this.pnlApply.height() + this.$el.find('.header').outerHeight(true);
                this.pnlApply.toggleClass('hidden', !scrolled);
                this.trApply.toggleClass('hidden', scrolled);
                this.pnlSettings.css('overflow', scrolled ? 'hidden' : 'visible');
                this.scroller.update();
                this.pnlSettings.toggleClass('bordered', this.scroller.isVisible());
            }
        },

        setMode: function(mode) {
            this.mode = mode;

            var fast_coauth = Common.Utils.InternalSettings.get("pe-settings-coauthmode");

            $('tr.editsave', this.el)[mode.isEdit || mode.canForcesave ?'show':'hide']();
            $('tr.edit', this.el)[mode.isEdit?'show':'hide']();
            $('tr.autosave', this.el)[mode.isEdit && (mode.canChangeCoAuthoring || !fast_coauth) ? 'show' : 'hide']();
            if (this.mode.isDesktopApp && this.mode.isOffline) {
                this.chAutosave.setCaption(this.textAutoRecover);
            }
            $('tr.forcesave', this.el)[mode.canForcesave ? 'show' : 'hide']();
            /** coauthoring begin **/
            $('tr.coauth.changes', this.el)[mode.isEdit && !mode.isOffline && mode.canCoAuthoring && mode.canChangeCoAuthoring ? 'show' : 'hide']();
            /** coauthoring end **/
            $('tr.live-viewer', this.el)[mode.canLiveView && !mode.isOffline && mode.canChangeCoAuthoring ? 'show' : 'hide']();
            $('tr.macros', this.el)[(mode.customization && mode.customization.macros===false) ? 'hide' : 'show']();
            $('tr.spellcheck', this.el)[mode.isEdit && Common.UI.FeaturesManager.canChange('spellcheck') ? 'show' : 'hide']();
            $('tr.quick-print', this.el)[mode.canQuickPrint && !(mode.customization && mode.customization.compactHeader && mode.isEdit) ? 'show' : 'hide']();
            $('tr.ui-rtl', this.el)[mode.uiRtl ? 'show' : 'hide']();

            if ( !Common.UI.Themes.available() ) {
                $('tr.themes, tr.themes + tr.divider', this.el).hide();
            }
            // R7 [
            $('tr.r7-shortcuts-fms', this.el)[mode.isEdit && this.mode.isDesktopApp && mode.isOffline ? 'show' : 'hide']()
            // R7 ]
        },

        setApi: function(o) {
            this.api = o;
            return this;
        },

        updateSettings: function() {
            if (Common.UI.FeaturesManager.canChange('spellcheck')) {
                this.chSpell.setValue(Common.Utils.InternalSettings.get("pe-settings-spellcheck"));
                this.chIgnoreUppercase.setValue(Common.Utils.InternalSettings.get("pe-spellcheck-ignore-uppercase-words"));
                this.chIgnoreNumbers.setValue(Common.Utils.InternalSettings.get("pe-spellcheck-ignore-numbers-words"));
            }

            this.chUseAltKey.setValue(Common.Utils.InternalSettings.get("pe-settings-show-alt-hints"));

            var value = Common.Utils.InternalSettings.get("pe-settings-zoom");
            value = (value!==null) ? parseInt(value) : (this.mode.customization && this.mode.customization.zoom ? parseInt(this.mode.customization.zoom) : -1);
            var item = this.cmbZoom.store.findWhere({value: value});
            this.cmbZoom.setValue(item ? parseInt(item.get('value')) : (value>0 ? value+'%' : 100));

            /** coauthoring begin **/
            var fast_coauth = Common.Utils.InternalSettings.get("pe-settings-coauthmode");
            this.rbCoAuthModeFast.setValue(fast_coauth);
            this.rbCoAuthModeStrict.setValue(!fast_coauth);
            /** coauthoring end **/
            this.chLiveViewer.setValue(Common.Utils.InternalSettings.get("pe-settings-coauthmode"));

            value = Common.Utils.InternalSettings.get("pe-settings-fontrender");
            item = this.cmbFontRender.store.findWhere({value: parseInt(value)});
            this.cmbFontRender.setValue(item ? item.get('value') : Asc.c_oAscFontRenderingModeType.hintingAndSubpixeling);
            this._fontRender = this.cmbFontRender.getValue();

            value = Common.Utils.InternalSettings.get("pe-settings-cachemode");
            item = this.cmbFontRender.store.findWhere({value: 'custom'});
            item && value && item.set('checked', !!value);
            item && value && this.cmbFontRender.cmpEl.find('#' + item.get('id') + ' a').addClass('checked');

            value = Common.Utils.InternalSettings.get("pe-settings-unit");
            item = this.cmbUnit.store.findWhere({value: value});
            this.cmbUnit.setValue(item ? parseInt(item.get('value')) : Common.Utils.Metric.getDefaultMetric());
            this._oldUnits = this.cmbUnit.getValue();

            value = Common.Utils.InternalSettings.get("pe-settings-autosave");
            this.chAutosave.setValue(value == 1);

            if (this.mode.canForcesave) {
                this.chForcesave.setValue(Common.Utils.InternalSettings.get("pe-settings-forcesave"));
            }

            this.chAlignGuides.setValue(Common.Utils.InternalSettings.get("pe-settings-showsnaplines"));

            item = this.cmbMacros.store.findWhere({value: Common.Utils.InternalSettings.get("pe-macros-mode")});
            this.cmbMacros.setValue(item ? item.get('value') : 0);
            this.lblMacrosDesc.text(item ? item.get('descValue') : this.txtWarnMacrosDesc);

            this.chPaste.setValue(Common.Utils.InternalSettings.get("pe-settings-paste-button"));
            this.chRTL.setValue(Common.localStorage.getBool("ui-rtl"));
            this.chQuickPrint.setValue(Common.Utils.InternalSettings.get("pe-settings-quick-print-button"));
            // R7 [
            this.chPeriodicSave && this.chPeriodicSave.setValue(this.api['asc_R7GetIsPeriodicAutosave']());
            this.inputPeriodicSave && this.inputPeriodicSave.setValue(this.api.asc_R7GetPeriodicAutosaveMinutes());
            this.chPrint.setValue(Common.Utils.InternalSettings.get("pe-settings-print-button"));
            this.chSave.setValue(Common.Utils.InternalSettings.get("pe-settings-save-button"));
            this.chUndo.setValue(Common.Utils.InternalSettings.get("pe-settings-undo-button"));
            this.chRedo.setValue(Common.Utils.InternalSettings.get("pe-settings-redo-button"));
            // R7 ]

            var data = [];
            for (var t in Common.UI.Themes.map()) {
                data.push({value: t, displayValue: Common.UI.Themes.get(t).text});
            }

            if ( data.length ) {
                this.cmbTheme.setData(data);
                item = this.cmbTheme.store.findWhere({value: Common.UI.Themes.currentThemeId()});
                this.cmbTheme.setValue(item ? item.get('value') : Common.UI.Themes.defaultThemeId());
            }
        },

        showAlert: function (config, autoCloseTime) {
            const alertBox = Common.UI.alert(config);
            if (typeof autoCloseTime === 'number' && autoCloseTime > 0 && isFinite(autoCloseTime)) {
                setTimeout(() => alertBox.close(), autoCloseTime);
            }
        },

        applySettings: function() {
            try {
                Common.UI.Themes.setTheme(this.cmbTheme.getValue());
                if (Common.UI.FeaturesManager.canChange('spellcheck') && this.mode.isEdit) {
                    Common.localStorage.setItem("pe-settings-spellcheck", this.chSpell.isChecked() ? 1 : 0);
                    Common.localStorage.setBool("pe-spellcheck-ignore-uppercase-words", this.chIgnoreUppercase.isChecked());
                    Common.localStorage.setBool("pe-spellcheck-ignore-numbers-words", this.chIgnoreNumbers.isChecked());
                }
                Common.localStorage.setItem("pe-settings-show-alt-hints", this.chUseAltKey.isChecked() ? 1 : 0);
                Common.Utils.InternalSettings.set("pe-settings-show-alt-hints", Common.localStorage.getBool("pe-settings-show-alt-hints"));
                Common.localStorage.setItem("pe-settings-zoom", this.cmbZoom.getValue());
                Common.Utils.InternalSettings.set("pe-settings-zoom", Common.localStorage.getItem("pe-settings-zoom"));
                /** coauthoring begin **/
                if (this.mode.isEdit && !this.mode.isOffline && this.mode.canCoAuthoring && this.mode.canChangeCoAuthoring) {
                    Common.localStorage.setItem("pe-settings-coauthmode", this.rbCoAuthModeFast.getValue() ? 1 : 0);
                } else if (this.mode.canLiveView && !this.mode.isOffline && this.mode.canChangeCoAuthoring) { // viewer
                    Common.localStorage.setItem("pe-settings-view-coauthmode", this.chLiveViewer.isChecked() ? 1 : 0);
                }
                /** coauthoring end **/
                Common.localStorage.setItem("pe-settings-fontrender", this.cmbFontRender.getValue());
                var item = this.cmbFontRender.store.findWhere({value: 'custom'});
                Common.localStorage.setItem("pe-settings-cachemode", item && !item.get('checked') ? 0 : 1);
                Common.localStorage.setItem("pe-settings-unit", this.cmbUnit.getValue());
                if (this.mode.isEdit && (this.mode.canChangeCoAuthoring || !Common.Utils.InternalSettings.get("pe-settings-coauthmode")))
                    Common.localStorage.setItem("pe-settings-autosave", this.chAutosave.isChecked() ? 1 : 0);
                if (this.mode.canForcesave)
                    Common.localStorage.setItem("pe-settings-forcesave", this.chForcesave.isChecked() ? 1 : 0);

                Common.localStorage.setBool("pe-settings-showsnaplines", this.chAlignGuides.isChecked());

                Common.localStorage.setItem("pe-macros-mode", this.cmbMacros.getValue());
                Common.Utils.InternalSettings.set("pe-macros-mode", this.cmbMacros.getValue());

                Common.localStorage.setItem("pe-settings-paste-button", this.chPaste.isChecked() ? 1 : 0);
                var isRtlChanged = this.chRTL.$el.is(':visible') && Common.localStorage.getBool("ui-rtl") !== this.chRTL.isChecked();
                Common.localStorage.setBool("ui-rtl", this.chRTL.isChecked());
                Common.localStorage.setBool("pe-settings-quick-print-button", this.chQuickPrint.isChecked());
                // R7 [
                this.chPeriodicSave && this.api.asc_R7SetIsPeriodicAutosave(this.chPeriodicSave.isChecked());
                this.inputPeriodicSave && this.api.asc_R7SetPeriodicAutosaveMinutes(this.inputPeriodicSave.getValue());
                Common.localStorage.setBool("pe-settings-print-button", this.chPrint.isChecked());
                Common.localStorage.setBool("pe-settings-save-button", this.chSave.isChecked());
                Common.localStorage.setBool("pe-settings-undo-button", this.chUndo.isChecked());
                Common.localStorage.setBool("pe-settings-redo-button", this.chRedo.isChecked());
                // R7 ]

                Common.localStorage.save();

                if (this.menu) {
                    this.menu.fireEvent('settings:apply', [this.menu]);

                    if (this._oldUnits !== this.cmbUnit.getValue())
                        Common.NotificationCenter.trigger('settings:unitschanged', this);
                }

                if (isRtlChanged) {
                    var config = {
                        title: this.txtWorkspaceSettingChange,
                        msg: this.txtRestartEditor,
                        iconCls: 'warn',
                        buttons: ['ok']
                    };
                    Common.UI.alert(config);
                } else {
                    this.showAlert({
                        closable: false,
                        title: this.txtNotification,
                        msg: this.txtSettingsSaved,
                        iconCls: 'info',
                        buttons: ['ok']
                    }, this.autoCloseDuration);
                }
            } catch (err) {
                this.menu.hide();
                console.error(err);

                this.showAlert({
                    closable: false,
                    title: this.textWarning,
                    msg: this.settingsNotSaved,
                    iconCls: 'warn',
                    buttons: ['ok']
                }, this.autoCloseDuration);
            }
        },

        onFontRenderSelected: function(combo, record) {
            if (record.value == 'custom') {
                var item = combo.store.findWhere({value: 'custom'});
                item && item.set('checked', !record.checked);
                combo.cmpEl.find('#' + record.id + ' a').toggleClass('checked', !record.checked);
                combo.setValue(this._fontRender);
            }
            this._fontRender = combo.getValue();
        },

        autoCorrect: function() {
            if (this.dlgAutoCorrect && this.dlgAutoCorrect.isVisible()) return;
            this.dlgAutoCorrect = new Common.Views.AutoCorrectDialog({
                api: this.api
            });
            this.dlgAutoCorrect.show();
        },

        // R7 [
        openShortcuts: function() {
            const shortcuts = new Common.UI.Shortcuts({
                model: new Common.Models.Shortcuts(),
            });
            shortcuts.show();
        },
        // R7 ]

        // R7 [
        txtPrint: 'Show Print button in editor header',
        txtSave: 'Show Save button in editor header',
        txtUndo: 'Show Undo button in editor header',
        txtRedo: 'Show Redo button in editor header',
        txtAutosaveEvery: 'Periodically save the document every',
        txtMin: 'min',
        txtShortcuts: 'Shortcuts',
        strShortcuts: 'Shortcuts',
        // R7 ]
        strZoom: 'Default Zoom Value',
        okButtonText: 'Apply',
        txtFitSlide: 'Fit to Slide',
        txtWin: 'as Windows',
        txtMac: 'as OS X',
        txtNative: 'Native',
        strFontRender: 'Font Hinting',
        strUnit: 'Unit of Measurement',
        txtCm: 'Centimeter',
        txtPt: 'Point',
        textAutoSave: 'Autosave',
        txtAll: 'View All',
        txtLast: 'View Last',
        textAlignGuides: 'Alignment Guides',
        strCoAuthMode: 'Co-editing mode',
        strFast: 'Fast',
        strStrict: 'Strict',
        textAutoRecover: 'Autorecover',
        txtInch: 'Inch',
        txtFitWidth: 'Fit to Width',
        textForceSave: 'Save to Server',
        txtSpellCheck: 'Spell Checking',
        txtCacheMode: 'Default cache mode',
        strRTLSupport: 'RTL interface',
        strMacrosSettings: 'Macros Settings',
        txtWarnMacros: 'Show Notification',
        txtRunMacros: 'Enable All',
        txtStopMacros: 'Disable All',
        txtWarnMacrosDesc: 'Disable all macros with notification',
        txtRunMacrosDesc: 'Enable all macros without notification',
        txtStopMacrosDesc: 'Disable all macros without notification',
        strPasteButton: 'Show Paste Options button when content is pasted',
        txtProofing: 'Proofing',
        strTheme: 'Theme',
        txtThemeLight: 'Light',
        txtThemeDark: 'Dark',
        txtAutoCorrect: 'AutoCorrect options...',
        txtEditingSaving: 'Editing and saving',
        txtCollaboration: 'Collaboration',
        txtWorkspace: 'Workspace',
        txtHieroglyphs: 'Hieroglyphs',
        txtUseAltKey: 'Use Alt key to navigate the user interface using the keyboard',
        txtUseOptionKey: 'Use ⌘F6 to navigate the user interface using the keyboard',
        txtFastTip: 'Real-time co-editing. All changes are saved automatically',
        txtStrictTip: 'Use the \'Save\' button to sync the changes you and others make',
        strIgnoreWordsInUPPERCASE: 'Ignore words in UPPERCASE',
        strIgnoreWordsWithNumbers: 'Ignore words with numbers',
        strShowOthersChanges: 'Show changes from other users',
        txtAdvancedSettings: 'Advanced Settings',
        txtQuickPrint: 'Show the Quick Print button in the editor header',
        txtQuickPrintTip: 'The document will be printed on the last selected or default printer',
        txtWorkspaceSettingChange: 'Workspace setting (RTL interface) change',
        txtRestartEditor: 'Please restart presentation editor so that your workspace settings can take effect'
    }, PE.Views.FileMenuPanels.Settings || {}));

    PE.Views.FileMenuPanels.RecentFiles = Common.UI.BaseView.extend({
        el: '#panel-recentfiles',
        menu: undefined,

        template: _.template([
            '<div class="header"><%= scope.txtOpenRecent %></div>',
            '<div id="id-recent-view"></div>'
        ].join('')),

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);

            this.menu = options.menu;
            this.recent = options.recent;
        },

        render: function() {
            this.$el.html(this.template({scope: this}));

            this.viewRecentPicker = new Common.UI.DataView({
                el: $('#id-recent-view'),
                store: new Common.UI.DataViewStore(this.recent),
                itemTemplate: _.template([
                    '<div class="recent-wrap">',
                        '<div class="recent-icon">',
                            '<div>',
                                '<div class="svg-file-recent"></div>',
                            '</div>',
                        '</div>',
                        '<div class="file-name"><% if (typeof title !== "undefined") {%><%= Common.Utils.String.htmlEncode(title || "") %><% } %></div>',
                        '<div class="file-info"><% if (typeof folder !== "undefined") {%><%= Common.Utils.String.htmlEncode(folder || "") %><% } %></div>',
                    '</div>'
                ].join(''))
            });

            this.viewRecentPicker.on('item:click', _.bind(this.onRecentFileClick, this));

            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.$el,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            return this;
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);
            this.scroller && this.scroller.update();
        },

        onRecentFileClick: function(view, itemview, record){
            if ( this.menu )
                this.menu.fireEvent('recent:open', [this.menu, record.get('url')]);
        },

        txtOpenRecent: 'Open Recent'
    });

    //
    // ─────────────────────── BaseTemplatesPanel (common) ───────────────────────
    //

    /**
     * @typedef {Object} Template
     * @property {string} id       Уникальный идентификатор шаблона
     * @property {string} url      Декодированный путь `folder/file.ext`
     * @property {string} title    Человекочитаемый заголовок (декодированный)
     * @property {string} image    URL картинки превью (путь или data URL)
     */

    /**
     * @typedef {Object} Category
     * @property {string} category Название категории (человекочитаемое)
     * @property {Template[]} templates Массив шаблонов в категории
     */

    /**
     * @typedef {Object} TemplatesPanelSelectors
     * @property {string} THUMB_CATEGORIES
     * @property {string} THUMBS_CONTAINER
     * @property {string} THUMBS
     * @property {string} THUMB_LIST
     * @property {string} SEARCH_LIST
     * @property {string} FILTER_PANEL
     * @property {string} BTN_SAVE_TEMPLATE
     * @property {string} BTN_ALL
     * @property {string} BTN_FAVORITES
     * @property {string} EMPTY_MESSAGE
     * @property {string} SEARCH_INPUT
     * @property {string} BLANK_BTN
     * @property {string} TPL_PATH_BTN
     * @property {string} FILTER_BTNS
     * @property {string} SEARCH_ITEM
     * @property {string} THUMB_ITEM
     * @property {string} THUMB_FAV_BTN
     */

    /**
     * Базовый панельный компонент галереи шаблонов: рендер списков, поиск, избранное.
     * @class
     * @extends Common.UI.BaseView
     */
    PE.Views.FileMenuPanels.BaseTemplatesPanel = Common.UI.BaseView.extend(_.extend({
        /** @type {string|null} Корневой элемент панели */
        el: null,

        /** Неймспейсы событий (внутри класса) */
        EVT: {
            RESIZE: 'resize.baseTplMain',
            IMG_LOAD: 'load.baseTplMain',
            IMG_ERROR: 'error.baseTplMain',
            SEARCH_NS: '.search',
            RETRY_NS: '.templatesRetry'
        },

        /** @type {TemplatesPanelSelectors} CSS-селекторы элементов UI */
        SELECTORS: {
            THUMB_CATEGORIES: '.thumb-list-categories',
            THUMBS_CONTAINER: '.thumbs-container',
            THUMBS: '.thumb-wrap',
            THUMB_LIST: '.thumb-list',
            SEARCH_LIST: '.search-list',
            FILTER_PANEL: '.thumb-list-filter-panel',
            WRAPPER_BTN_SAVE_TEMPLATE: '#btn-save-template',
            BTN_SAVE_TEMPLATE: '#save-template-btn',
            BTN_ALL: '#thumb-list-btn-all',
            BTN_FAVORITES: '#thumb-list-btn-favorites',
            EMPTY_MESSAGE: '.text-emptylist',
            SEARCH_INPUT: '#thumb-list-search',
            BLANK_BTN: '.blank-document-btn',
            TPL_PATH_BTN: '#templates-path-config',
            FILTER_BTNS: '.thumb-list-filter-panel button',
            SEARCH_ITEM: '.search-list .search-item',
            THUMB_ITEM: '.thumb-list .thumb-wrap',
            THUMB_FAV_BTN: '.thumb-favorite-btn'
        },

        /** @type {{ showBlank:boolean, allowedExtRe:RegExp, storageKeyFallback:string, mainScrollSelector:string }} */
        optionsDefaults: {
            showBlank: true,
            allowedExtRe: /^(?:pps|ppsx|ppt|pptx|odp|pptt|ppty|gslides|pot|potm|potx|ppsm|pptm|fodp|otp)$/i,
            storageKeyFallback: 'default_favorites_key',
            mainScrollSelector: '.thumb-list'
        },

        /**
         * Инициализация панели.
         * @param {Object} options
         */
        initialize: function (options) {
            Common.UI.BaseView.prototype.initialize.call(this, arguments);

            this._cfg = _.extend({}, this.optionsDefaults, options || {});
            this.menu = this._cfg.menu || null;

            this._rawDocs = Array.isArray(this._cfg.docs) ? this._cfg.docs : (this._cfg.docs || null);
            this._showBlank = this._cfg.blank === false ? false : !!this._cfg.showBlank;

            /** @type {{ load: () => Promise<Object|null> }} */
            this._provider = this._resolveProvider(this._cfg.provider);

            // Избранное
            this.favoriteItemsStorage = Common.Utils.favoriteTemplatesStorage();
            this._favorites = [];
            this._favoritesMgr = null;

            // Служебка
            this.isDesktopApp = Common.Controllers.Desktop.isActive();
            this._compiledTmpl = null;
            this._searchScroller = null;
            this._searchInput = null;
            this._storageKey = this._cfg.storageKeyFallback;
            this._mainScroller = null;
            this._$mainContainer = null;

            this._mainResizeHandlerBound = false;
            this._mainMutationObserver = null;
            this._isRemoved = false;
            this._storageListenerAttached = false;

            // Поисковый индекс и кэш DOM-элементов (uid → el)
            /** @type {{uid:string,titleLC:string,descriptionLC:string}[]} */
            this._searchIndex = [];
            /** @type {Map<string, HTMLElement>} */
            this._searchDom = new Map();

            // Ошибки загрузки
            this._loadError = null;

            this._onExternalStorage = _.bind(this._onExternalStorage, this);

            // Debounce для update() скроллера
            this._debouncedUpdateScroller = _.debounce(() => {
                this._updateScroller();
            }, 100);

            // Начинаем с загрузки данных, если их нет
            this.reloadTemplates()

            if (!this._storageListenerAttached) {
                window.addEventListener('storage', this._onExternalStorage);
                this._storageListenerAttached = true;
            }
        },

        /** @returns {boolean} Есть ли данные о шаблонах */
        hasDocs: function () {
            return Boolean(this._rawDocs && (!Array.isArray(this._rawDocs) || this._rawDocs.length > 0));
        },

        /** @param {any} raw */
        setDocs: function (raw) {
            this._rawDocs = raw || null;
        },

        clearDocs: function () {
            this._rawDocs = null;
        },

        /**
         * Перезагрузка списка шаблонов (провайдер) с последующим перерендером.
         * @returns {Promise<boolean>} true — данные обновлены
         */
        reloadTemplates: function () {
            return this._loadTemplates({ force: true })
                .then((ok) => {
                    if (ok) {
                        this.render();
                        return true;
                    }
                    this._loadError = new Error('Invalid templates payload');
                    this._showErrorState();
                    return false;
                })
                .catch((error) => {
                    // eslint-disable-next-line no-console
                    console.error('Failed to reload templates:', error);
                    this._loadError = error || new Error('Templates loading failed');
                    this._showErrorState();
                    return false;
                });
        },

        events: function () {
            const S = this.SELECTORS;
            const map = {};
            map['click ' + S.FILTER_BTNS] = this._handleFilterClick;
            map['click ' + S.SEARCH_ITEM] = this._handleTemplateClick;
            map['click ' + S.THUMB_ITEM] = this._handleTemplateClick;
            map['click ' + S.THUMB_FAV_BTN] = this._handleToggleFavorite;
            return map;
        },

        render: function () {
            // если ранее показывали экран ошибки и вешали делегированный обработчик — снимем его
            if (this.$el && this.$el.off) {
                this.$el.off(this.EVT.RETRY_NS);
            }
            // обновляем привязку на случай пересоздания DOM-узла
            if (typeof this.el === 'string') {
                const $fresh = $(this.el).first();

                if ($fresh.length && (!this.$el || this.$el[0] !== $fresh[0])) {
                    this.setElement($fresh, true);
                }
            }

            const prepared = this._prepareDocs();
            const docsWithCategories = prepared.docsWithCategories;
            const docsWithoutCategories = prepared.docsWithoutCategories;

            this._compiledTmpl = this._asTemplateFn(this.panelTemplate());

            this.$el.html(this._compiledTmpl({
                scope: this,
                docs: docsWithCategories,
                blank: this._showBlank
            }));

            // Ключ избранного и менеджер
            const firstThumb = this.$(this.SELECTORS.THUMBS).first();
            this._storageKey = this._buildStorageKey(firstThumb);
            this._favoritesMgr = this._createFavoritesManager(this._storageKey);
            this._favorites = this._favoritesMgr.load();

            this._applyFavoriteState();

            // Инициализация контролов: кнопка → поиск → панель фильтра
            this._initControls(docsWithoutCategories);

            this._rebindMainScroller();

            window.setTimeout(() => {
                // сразу и ещё раз в rAF
                this._debouncedUpdateScroller();

                if (typeof window.requestAnimationFrame === 'function') {
                    window.requestAnimationFrame(() => {
                        this._debouncedUpdateScroller();
                    });
                }
            }, 0);

            return this;
        },

        show: function () {
        Common.UI.BaseView.prototype.show.apply(this, arguments);
        this._debouncedUpdateScroller();
        },

        remove: function () {
            this._isRemoved = true;

            if (this._storageListenerAttached) {
                window.removeEventListener('storage', this._onExternalStorage);
                this._storageListenerAttached = false;
            }

            if (this._mainResizeHandlerBound) {
                $(window).off(this.EVT.RESIZE);
                this._mainResizeHandlerBound = false;
            }

            if (this._mainMutationObserver) {
                this._mainMutationObserver.disconnect();
                this._mainMutationObserver = null;
            }

            // снять img-слушатели, если они вешались
            if (this._$mainContainer) {
                this._$mainContainer.find('img').off(this.EVT.IMG_LOAD + ' ' + this.EVT.IMG_ERROR);
                this._$mainContainer = null;
            }

            this._safeDestroyScroller(this._mainScroller);
            this._mainScroller = null;

            this._safeDestroyScroller(this._searchScroller);
            this._searchScroller = null;

            if (this._searchInput && this._searchInput._input && this._searchInput._input.off) {
                this._searchInput._input.off(this.EVT.SEARCH_NS);
            }

            this._searchInput = null;

            // снять делегированный Retry
            if (this.$el && this.$el.off) {
                this.$el.off(this.EVT.RETRY_NS);
            }

            // очистить поиск-структуры
            this._searchIndex = [];
            this._searchDom.clear();

            return Common.UI.BaseView.prototype.remove.apply(this, arguments);
        },

        panelTemplate: function () {
            throw new Error('panelTemplate() must be overridden in a subclass.');
        },

        performBlankAction: function () {
            if (this.mode && this.mode.createUrl) {
                window.open(this.mode.createUrl, '_blank');
            }
        },

        /**
         * Вызывает создание документа из выбранного шаблона.
         * @param {string} url Полный путь шаблона (декодированный)
         * @param {string} id  Идентификатор шаблона
         */
        performTemplateAction: function (url, id) {
            if (this.menu && this.menu.fireEvent) {
                this.menu.fireEvent('create:fromtemplate', [this.menu, url, id]);
            }
        },

        iconClassFor: function () {
            return 'img-format pptx';
        },

        /** @returns {RegExp} Разрешённые расширения для шаблонов */
        allowedExtRe: function () {
            return this._cfg.allowedExtRe;
        },

        /**
         * Компилирует строку-шаблон или возвращает переданную функцию.
         * @private
         * @param {Function|string} maybeFnOrHtml
         * @returns {Function}
         */
        _asTemplateFn: function (maybeFnOrHtml) {
            if (!maybeFnOrHtml) {
                throw new Error('Template not provided.');
            }
            return typeof maybeFnOrHtml === 'function' ? maybeFnOrHtml : _.template(String(maybeFnOrHtml));
        },

        /** @private */
        _safeDestroyScroller: function (scroller) {
            if (scroller && typeof scroller.destroy === 'function') {
                scroller.destroy();
            }
        },

        /** @private */
        _decodeB64: function (str) {
            try {
                return Common.Utils.base64DecodeToText(str);
            } catch (e) {
                return String(str || '');
            }
        },

        /**
         * Безопасное обновление скроллера (дергается через debounce).
         * @private
         */
        _updateScroller: function () {
            if (this._mainScroller && typeof this._mainScroller.update === 'function') {
                this._mainScroller.update();
            }
        },

        /**
         * Пересоздаёт основной скроллер после рендера; привязывает автообновления.
         * @private
         */
        _rebindMainScroller: function () {
            // уничтожаем старый
            if (this._mainScroller) {
                this._safeDestroyScroller(this._mainScroller);
                this._mainScroller = null;
            }

            if (this._mainMutationObserver) {  // отключаем старый
                this._mainMutationObserver.disconnect();
                this._mainMutationObserver = null;
            }

            // снять img-слушатели со старого контейнера (если был)
            if (this._$mainContainer) {
                this._$mainContainer.find('img').off(this.EVT.IMG_LOAD + ' ' + this.EVT.IMG_ERROR);
            }

            let $el = this.$el || $('#panel-templates');

            // Важные стили-опоры для кастомного скролла
            $el.css({
                'overflow-y': 'hidden',
                'position': $el.css('position') === 'static' ? 'relative' : $el.css('position')
            });

            // запоминаем актуальный контейнер (для снятия слушателей позже)
            this._$mainContainer = $el;

            // создаём скроллер
            this._mainScroller = new Common.UI.Scroller({
                el: $el,
                suppressScrollX: true,
                alwaysVisibleY: true
            });

            // подписки на авто-обновления
            this._bindMainScrollerAutoUpdate($el);

            // первичный просчёт — сразу, в rAF и с маленькой задержкой (на случай картинок/шрифтов)
            if (this._mainScroller && typeof this._mainScroller.update === 'function') {
                this._mainScroller.update();

                if (typeof window.requestAnimationFrame === 'function') {
                    window.requestAnimationFrame(() => {
                        if (this._mainScroller && typeof this._mainScroller.update === 'function') {
                            this._mainScroller.update();
                        }
                    });
                }

                window.setTimeout(() => {
                    if (this._mainScroller && typeof this._mainScroller.update === 'function') {
                        this._mainScroller.update();
                    }
                }, 80);
            }
        },

        /**
         * Подписки на resize и изменения DOM для авто-обновления скроллера.
         * @private
         * @param {JQuery} $container
         */
        _bindMainScrollerAutoUpdate: function ($container) {
            if (!this._mainResizeHandlerBound) {
                $(window).on(this.EVT.RESIZE, () => {
                    this._debouncedUpdateScroller();
                });

                this._mainResizeHandlerBound = true;
            }

            $container.find('img').each((_, img) => {
                if (!img || img.complete) {
                    return;
                }

                $(img).on(this.EVT.IMG_LOAD + ' ' + this.EVT.IMG_ERROR, () => {
                    this._debouncedUpdateScroller();
                });
            });

            if (typeof MutationObserver === 'function' && $container && $container[0]) {
                this._mainMutationObserver = new MutationObserver(() => {
                    this._debouncedUpdateScroller();
                });

                // сузили наблюдение: только изменения детей без глубокого subtree
                this._mainMutationObserver.observe($container[0], { childList: true });
            }
            // новый добивающий апдейт
            this._debouncedUpdateScroller();
        },

        /**
         * Строит ключ хранилища избранного на основе URL первого превью.
         * Включает контекст панели для устранения коллизий.
         * @private
         * @param {JQuery} $firstThumb
         * @returns {string}
         */
        _buildStorageKey: function ($firstThumb) {
            const tpl = $firstThumb && $firstThumb.attr && $firstThumb.attr('template');
            const scope = (this.el && String(this.el)) || 'panel';

            if (tpl) {
                return scope + ':' + this.favoriteItemsStorage.keyFromUrl(tpl);
            }

            return scope + ':' + this._cfg.storageKeyFallback;
        },

        /**
         * Создаёт менеджер избранного для текущего storageKey.
         * @private
         * @param {string} storageKey
         * @returns {{ load:() => string[], save:(items:string[])=>void, has:(url:string)=>boolean, toggle:(url:string)=>boolean }}
         */
        _createFavoritesManager: function (storageKey) {
            const storage = this.favoriteItemsStorage;

            const load = function () {
                return storage.load(storageKey) || [];
            };

            const save = function (items) {
                storage.save(storageKey, items);
            };

            const has = function (url) {
                const items = load();
                return items.indexOf(url) !== -1;
            };

            const toggle = function (url) {
                const items = load();
                const index = items.indexOf(url);

                if (index !== -1) {
                items.splice(index, 1);
                save(items);
                return false; // новое состояние — не в избранном
                }

                items.push(url);
                save(items);
                return true; // новое состояние — в избранном
            };

            return { load: load, save: save, has: has, toggle: toggle };
        },

        /**
         * Веб-загрузка шаблонов через провайдера. Нормализует результат в `_rawDocs`.
         * @private
         * @param {{force?:boolean}} [opts]  // force=true — игнорировать локальные данные и грузить с провайдера
         * @returns {Promise<boolean>} true — данные обновлены
         */
        _loadTemplates: function (opts) {
            const force = Boolean(opts && opts.force);

            // раньше здесь было: if (this.hasDocs()) return Promise.resolve(true);
            // это ломало reload. теперь при force — всегда идём к провайдеру.
            if (!force && this.hasDocs()) {
                return Promise.resolve(true);
            }

            return Promise
                .resolve(this._provider.load())
                .then((raw) => {
                    let cloned = raw;
                    try {
                        cloned = JSON.parse(JSON.stringify(raw));
                    } catch (e) {
                        // noop
                    }

                    const struct = this._inferTemplateStruct(cloned);
                    if (struct) {
                        this.setDocs({ template_struct: struct });
                        return true;
                    }

                    // eslint-disable-next-line no-console
                    console.warn('[Templates] Invalid payload from provider');
                    return Promise.reject(new Error('Invalid templates payload'));
                })
                .catch((err) => {
                    // eslint-disable-next-line no-console
                    console.error('[Templates] Failed to load templates', err);
                    return Promise.reject(err);
                });
        },

        /**
         * Достаёт структуру из разных форматов ответа контроллера.
         * Поддерживаются: {template_struct}, корневые {templates|subcategory|category}, а также raw.data.*
         * @private
         * @param {any} raw
         * @returns {Object|null}
         */
        _inferTemplateStruct: function (raw) {
            if (!raw) {
                return null;
            }

            if (raw.template_struct) {
                return raw.template_struct;
            }

            if (raw.templates || raw.subcategory || raw.category) {
                return raw;
            }

            if (raw.data) {
                if (raw.data.template_struct) {
                    return raw.data.template_struct;
                }

                if (raw.data.templates || raw.data.subcategory || raw.data.category) {
                    return raw.data;
                }
            }

            return null;
        },

        /**
         * Готовит структуру данных для рендера и поиска.
         * @private
         * @returns {{docsWithCategories: Category[], docsWithoutCategories: Template[]}}
         */
        _prepareDocs: function () {
            const categoriesRaw = this._fetchTemplates();
            const categories = Array.isArray(categoriesRaw) ? categoriesRaw : [];

            const flat = categories.reduce(function (acc, c) {
                const list = c && Array.isArray(c.templates) ? c.templates : [];
                return acc.concat(list);
            }, []);

            return { docsWithCategories: categories, docsWithoutCategories: flat };
        },

        /** @private */
        _fetchTemplates: function () {
            return this._templatesList();
        },

        /**
         * Возвращает нормализованный список категорий из `_rawDocs`.
         * @private
         * @returns {Category[]}
         */
        _templatesList: function () {
            const data = this._rawDocs;
            const struct = data && (data.template_struct || this._inferTemplateStruct(data));

            if (!struct) {
                return [];
            }

            return this._normalizeTemplateData(struct);
        },

        /**
         * Нормализация древовидной структуры в плоский список категорий.
         * @private
         * @param {Object} rawData
         * @param {string} [fallbackImage]
         * @returns {Category[]}
         */
        _normalizeTemplateData: function (rawData, fallbackImage) {
            const categories = this._extractCategories(rawData);
            return this._processCategories(categories, fallbackImage);
        },

        /**
         * Обход древовидной структуры и сбор плоского списка "категория → шаблоны".
         * @private
         * @param {Object} rawData
         * @returns {{category:string,templates:any[],subcategory?:any[]}[]}
         */
        _extractCategories: function (rawData) {
            /** @type {{category:string, templates:any[], subcategory?:any[]}[]} */
            const flatCats = [];

            const walk = (node) => {
                if (!node || !Array.isArray(node.templates) || node.templates.length === 0) {
                    return;
                }

                flatCats.push({
                    category: node.category,
                    templates: node.templates,
                    subcategory: node.subcategory
                });

                if (Array.isArray(node.subcategory)) {
                    for (let i = 0; i < node.subcategory.length; i += 1) {
                        walk(node.subcategory[i]);
                    }
                }
            };

            walk(rawData);
            return flatCats;
        },

        /**
         * Обработка списка категорий.
         * @private
         * @param {{category:string,templates:any[]}[]} categories
         * @param {string} [fallbackImage]
         * @returns {Category[]}
         */
        _processCategories: function (categories, fallbackImage) {
            const result = [];

            for (let i = 0; i < categories.length; i += 1) {
                const cat = this._processCategory(categories[i], fallbackImage);

                if (cat) {
                    result.push(cat);
                }
            }

            return result;
        },

        /**
         * Обработка одной категории (имя + фильтрованные шаблоны).
         * @private
         * @param {{category:string,templates:any[]}} cat
         * @param {string} [fallbackImage]
         * @returns {Category|null}
         */
        _processCategory: function (cat, fallbackImage) {
            if (!cat || !Array.isArray(cat.templates) || cat.templates.length === 0) {
                return null;
            }

            const firstUrl = this._decodeB64(cat.templates[0] && cat.templates[0].url || '');
            const rootFolder = firstUrl.split('/')[this.isDesktopApp ? 1 : 0] || '';
            const categoryName = this._decodeB64(cat.category) || rootFolder;

            const templates = [];
            for (let t = 0; t < cat.templates.length; t += 1) {
                const item = this._processTemplate(cat.templates[t], fallbackImage);

                if (item) {
                    templates.push(item);
                }
            }

            if (templates.length === 0) {
                return null;
            }

            return { category: categoryName, templates: templates };
        },

        /**
         * Обработка одного шаблона: декодирование, фильтрация по расширению.
         * @private
         * @param {any} tpl
         * @param {string} [fallbackImage]
         * @returns {Template|null}
         */
        _processTemplate: function (tpl, fallbackImage) {
            if (!tpl) {
                return null;
            }

            const url = this._decodeB64(tpl.url);

            if (!url) {
                return null;
            }

            const ext = url.split('.').pop() || '';
            const extRe = this.allowedExtRe();

            if (!extRe.test(ext)) {
                return null;
            }

            return {
                id: tpl.id,
                url: url,
                title: this._decodeB64(tpl.title),
                image: tpl.image || ('data:image/png;base64,' + (fallbackImage || ''))
            };
        },

        /**
         * Полная подготовка UI-контролов и поиска.
         * @private
         * @param {Template[]} thumbnails
         */
        _initControls: function (thumbnails) {
            this._initSaveTemplateButton();
            this._buildSearchSystem(thumbnails);
            this._setupFilterPanel();
        },

        /**
         * Кнопка «Сохранить как шаблон».
         * @private
         */
        _initSaveTemplateButton: function () {
            const S = this.SELECTORS;
            const $wrapper = this.$el.find(S.WRAPPER_BTN_SAVE_TEMPLATE);

            // если контейнер не найден — выходим тихо
            if (!$wrapper || !$wrapper.length) {
                return;
            }

            // разрешение на сохранение шаблонов
            const allowSave = Boolean(
                this.menu &&
                this.menu.api &&
                this.menu.api.serverTemplatesAllowUserSave
            );

            if (this.btnSaveTemplate && this.btnSaveTemplate.destroy) {
                this.btnSaveTemplate.destroy();
            }
            this.btnSaveTemplate = null;

            if (!allowSave) {
                // скрыть/очистить место под кнопку
                $wrapper.empty().hide();
                return;
            }

            this.btnSaveTemplate = new Common.UI.Button({
                id: 'save-template-btn',
                cls: 'save-template-btn',
                caption: this.txtBtnSaveAsTemplate
            });

            $wrapper.show();
            Common.Utils.injectComponent($wrapper, this.btnSaveTemplate);
        },

        /**
         * Построение системы поиска: индекс → рендер → кэш DOM → скроллер → поле → бинд.
         * @private
         * @param {Template[]} thumbnails
         */
        _buildSearchSystem: function (thumbnails) {
            this._buildSearchIndex(thumbnails);
            this._renderSearchRows(thumbnails);
            this._cacheSearchDomRefs();
            this._initSearchScroller();
            this._initSearchInput();
            this._bindSearchInput();
        },

        /**
         * Построение индекса поиска на основе данных (без чтения DOM).
         * UID устойчив: id || url || индекс.
         * Добавляем titleLC и descriptionLC.
         * @private
         * @param {Template[]} thumbnails
         */
        _buildSearchIndex: function (thumbnails) {
            this._searchIndex = [];

            for (let i = 0; i < thumbnails.length; i += 1) {
                const t = thumbnails[i] || {};
                const url = String(t.url || '');
                const parts = url.split('/');
                const folder = parts[this.isDesktopApp ? 1 : 0] || '';
                const file = parts.length ? parts[parts.length - 1] : '';

                const uid = String(t.id || url || i);
                const titleLC = String(t.title || '').toLowerCase();
                const descriptionLC = (folder + '\\' + file).toLowerCase();

                this._searchIndex.push({
                    uid: uid,
                    titleLC: titleLC,
                    descriptionLC: descriptionLC
                });
            }
        },

        /**
         * Рендерит список поиска (DocumentFragment, безопасный DOM-API).
         * @private
         * @param {Template[]} thumbnails
         */
        _renderSearchRows: function (thumbnails) {
            const list = this.$(this.SELECTORS.SEARCH_LIST);
            const ul = list && list[0] ? list[0] : null;

            if (!ul) {
                return;
            }

            // Очистка и batch-вставка
            ul.textContent = '';

            const fragment = document.createDocumentFragment();
            const iconCls = this.iconClassFor();

            for (let i = 0; i < thumbnails.length; i += 1) {
                const data = thumbnails[i] || {};
                const url = String(data.url || '');
                const title = String(data.title || '');
                const parts = url.split('/');
                const folder = parts[this.isDesktopApp ? 1 : 0] || '';
                const file = parts.length ? parts[parts.length - 1] : '';
                const desc = folder + '\\' + file;
                const uid = String(data.id || url || i);

                const li = document.createElement('li');
                li.className = 'search-item';
                li.setAttribute('template', url);        // атрибут — сырое значение
                li.setAttribute('template-id', uid);
                li.setAttribute('data-id', uid);

                const iconWrap = document.createElement('div');
                iconWrap.className = 'search-icon';
                const iconI = document.createElement('i');
                iconI.className = 'icon ' + iconCls;
                iconWrap.appendChild(iconI);

                const info = document.createElement('div');
                info.className = 'search-info';
                const pTitle = document.createElement('p');
                pTitle.className = 'title';
                pTitle.textContent = title;              // текст — через textContent
                const pDesc = document.createElement('p');
                pDesc.className = 'desc';
                pDesc.textContent = desc;

                info.appendChild(pTitle);
                info.appendChild(pDesc);

                li.appendChild(iconWrap);
                li.appendChild(info);

                fragment.appendChild(li);
            }

            ul.appendChild(fragment);
        },

        /**
         * Кэширует ссылки на DOM-элементы списка поиска (uid → el).
         * @private
         */
        _cacheSearchDomRefs: function () {
            this._searchDom.clear();

            const list = this.$(this.SELECTORS.SEARCH_LIST).get(0);

            if (!list) {
                return;
            }
            /** @type {NodeListOf<HTMLElement>} */
            const items = list.querySelectorAll('.search-item');

            for (let i = 0; i < items.length; i += 1) {
                const el = items[i];
                const uid = el.getAttribute('data-id') || '';

                if (uid) {
                    this._searchDom.set(uid, el);
                }
            }
        },

        /** @private */
        _initSearchScroller: function () {
            const $searchList = this.$(this.SELECTORS.SEARCH_LIST);

            this._safeDestroyScroller(this._searchScroller);

            this._searchScroller = new Common.UI.Scroller({
                el: $searchList,
                suppressScrollX: true,
                alwaysVisibleY: true
            });
        },

        /** @private */
        _initSearchInput: function () {
            const S = this.SELECTORS;

            if (this._searchInput && this._searchInput._input && this._searchInput._input.off) {
                this._searchInput._input.off(this.EVT.SEARCH_NS);
            }

            this._searchInput = new Common.UI.InputField({
                el: this.$(S.SEARCH_INPUT),
                cls: 'search-input float-off',
                placeHolder: this.txtFind,
                allowBlank: true,
                validateOnBlur: false,
                style: 'width:100%;',
                dataHint: '1',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
        },

        /** @private */
        _bindSearchInput: function () {
            const S = this.SELECTORS;
            const $searchList = this.$(S.SEARCH_LIST);
            const $input = this._searchInput._input;

            const filter = _.debounce(() => {
                const needle = String($input.val() || '').trim().toLowerCase();

                for (let i = 0; i < this._searchIndex.length; i += 1) {
                    const item = this._searchIndex[i];
                    const el = this._searchDom.get(item.uid);

                    if (!el) {
                        continue;
                    }

                    const inTitle = item.titleLC.indexOf(needle) !== -1;
                    const inDesc = item.descriptionLC.indexOf(needle) !== -1;
                    const match = needle.length === 0 || inTitle || inDesc;

                    el.style.display = match ? '' : 'none';
                }

                this._debouncedUpdateScroller();
            }, 250);

            $input
                .on('focus' + this.EVT.SEARCH_NS, () => {
                $searchList.addClass('search-input-focus');
                })
                .on('blur' + this.EVT.SEARCH_NS, () => {
                $searchList.removeClass('search-input-focus');
                })
                .on('input' + this.EVT.SEARCH_NS, filter);
        },

        /** @private */
        _setupFilterPanel: function () {
            const S = this.SELECTORS;

            this.$(S.BTN_ALL).addClass('tpl-active');

            const hasThumbs = Boolean(this.$(S.THUMBS).length);

            if (this._searchInput && this._searchInput._input) {
                this._searchInput._input.prop('disabled', !hasThumbs);
            }

            this.$(S.FILTER_PANEL).toggle(hasThumbs);
            this.$(S.EMPTY_MESSAGE).toggle(!hasThumbs);
        },

        /**
         * Показ простого состояния ошибки загрузки (с Retry).
         * Делегирование клика и снятие в remove().
         * @private
         */
        _showErrorState: function () {
            const errTitle = this.txtLoadError;
            const errText = this._loadError && this._loadError.message ? this._loadError.message : 'Unknown error';

            const html = `
                <div class="templates-error" style="padding:16px;">
                    <div class="error-title" style="font-weight:600; margin-bottom:8px;">
                        ${_.escape(errTitle)}
                    </div>
                    <div class="error-desc" style="opacity:.8; margin-bottom:12px;">
                        ${_.escape(errText)}
                    </div>
                    <button class="btn-retry common-btn">
                        ${_.escape(this.txtRetry)}
                    </button>
                </div>
            `;

            this.$el.html(html);

            if (this.$el && this.$el.off && this.$el.on) {
                this.$el.off(this.EVT.RETRY_NS);
                this.$el.on('click' + this.EVT.RETRY_NS, '.btn-retry', () => {
                    this.reloadTemplates();
                });
            }
        },

        _applyFavoriteState: function () {
            const S = this.SELECTORS;

            this.$(S.THUMBS).each((_, el) => {
                const $thumb = $(el);
                const isFav = this._favorites.indexOf($thumb.attr('template')) !== -1;

                this._updateFavoriteIcon($thumb, isFav);
            });
        },

        _updateFavoriteIcon: function ($thumb, isFav) {
            const $btn = $thumb.find('.thumb-favorite-btn');
            $btn.css('color', isFav ? 'orange' : 'rgb(170, 170, 170)');
            $btn.attr('title', isFav ? this.txtFavoriteRemove : this.txtFavoriteAdd);
            $btn.attr('data-favorite', String(isFav));
            $thumb.attr('data-favorite', String(isFav));
        },

        _handleTemplateClick: function (event) {
            const target = event.currentTarget;

            if (!target) {
                return;
            }

            const url = target.getAttribute('template');
            const id = target.getAttribute('template-id');

            if (url) {
                this.performTemplateAction(url, id);
            }
        },

        _handleFilterClick: function (event) {
            const S = this.SELECTORS;
            const isFavBtn = Boolean(event && event.target && event.target.id === S.BTN_FAVORITES.slice(1));

            this.$(S.BTN_ALL).toggleClass('tpl-active', !isFavBtn);
            this.$(S.BTN_FAVORITES).toggleClass('tpl-active', isFavBtn);

            this.$(S.THUMBS).each((_, el) => {
                const $thumb = $(el);
                const isFav = this._favorites.indexOf($thumb.attr('template')) !== -1;

                $thumb.toggle(!isFavBtn || isFav);
            });
            // важно: после изменения layout обновить скроллер
            this._debouncedUpdateScroller();
        },

        _handleToggleFavorite: function (event) {
            event.preventDefault();
            event.stopPropagation();

            const $thumb = $(event.currentTarget).closest(this.SELECTORS.THUMB_ITEM);
            const url = $thumb && $thumb.attr ? $thumb.attr('template') : '';

            if (!url || !this._favoritesMgr) {
                return;
            }

            // Менеджер возвращает новое состояние (true — теперь в избранном)
            const newFavState = this._favoritesMgr.toggle(url);
            this._favorites = this._favoritesMgr.load();

            this._updateFavoriteIcon($thumb, newFavState);

            const S = this.SELECTORS;

            if (this.$(S.BTN_FAVORITES).hasClass('tpl-active') && !newFavState) {
                $thumb.hide();
            }
        },

        _onExternalStorage: function (event) {
            if (event && event.key === this._storageKey) {
                this._favorites = this._favoritesMgr ? this._favoritesMgr.load() : (this.favoriteItemsStorage.load(this._storageKey) || []);
                this._applyFavoriteState();
            }
        },

        /**
         * Выбор провайдера данных (web/кастомный).
         * @private
         * @param {{load:Function}|undefined} providerOpt
         * @returns {{load:Function}}
         */
        _resolveProvider: function (providerOpt) {
            if (providerOpt && typeof providerOpt.load === 'function') {
                return providerOpt;
            }

            // дефолтный веб-провайдер
            return {
                load: function () {
                    if (this.isDesktop) {
                        // Desktop API синхронен — нормализуем в Promise
                        const data = DE.getController('Main').fetchTemplatesFromDesktopEditor();
                        return Promise.resolve(data);
                    }
                    return PE.getController('Main').getDocsTemplates();
                }
            };
        },

        /**
         * Лёгкая сигнатура текущего набора шаблонов (для детекции изменений).
         * Основана на общем количестве + «головном» элементе каждой категории.
         * @private
         * @returns {string}
         */
        _templatesSignature: function () {
            const cats = this._templatesList();
            let total = 0;
            let acc = '';

            for (let i = 0; i < cats.length; i += 1) {
                const list = cats[i] && Array.isArray(cats[i].templates) ? cats[i].templates : [];
                total += list.length;

                if (list.length > 0) {
                    const head = list[0];
                    acc += '|' + String(head.id || '') + ':' + String(head.url || '');
                }
            }

            return String(total) + acc;
        },

        // Тексты
        txtFavoriteAdd: 'Add to favorites',
        txtFavoriteRemove: 'Remove from favorites',
        txtNoFiles: 'No files to view',
        txtFind: 'Find',
        txtBlank: 'Blank document',
        txtBtnSaveAsTemplate: 'Save as template',
        txtTemplatesPathBtnTitle: 'Templates directory',
        txtFavoritesBtnTitle: 'Add to favorites',
        txtBtnFavorites: 'Favorites',
        txtBtnAll: 'All',
        txtTemplatesGallery: 'Templates gallery',
        txtCreateNew: 'Create New',
        txtLoadError: 'Failed to load templates',
        txtRetry: 'Try again'
    }, PE.Views.FileMenuPanels.BaseTemplatesPanel || {}));


    //
    // ───────────────────────────── CreateNew ─────────────────────────────
    //
    PE.Views.FileMenuPanels.CreateNew = PE.Views.FileMenuPanels.BaseTemplatesPanel.extend(_.extend({
        el: '#panel-createnew',

        optionsDefaults: _.extend({},
            PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.optionsDefaults,
            { showBlank: false }
        ),

        panelTemplate: function () {
            return _.template(templatesPanel);
        },

        initialize: function (options) {
            // без подмены провайдера — десктопный фетчер берётся в _templatesList()
            PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.initialize.call(this, options);
        },

        events: function () {
            const base = PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.events.call(this);
            const S = this.SELECTORS;

            base['click ' + S.BLANK_BTN] = this._handleBlankClick;
            base['click ' + S.TPL_PATH_BTN] = this._handleTemplatesPathClick;

            return base;
        },

        performBlankAction: function () {
            if (this.isDesktopApp) {
                if (this.menu && typeof this.menu.fireEvent === 'function') {
                    this.menu.fireEvent('create:new', [this.menu, 'blank']);
                }
                return;
            }

            PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.performBlankAction.call(this);
        },

        _handleBlankClick: function () {
            this.performBlankAction();
        },

        _handleTemplatesPathClick: function () {
            if (!this.isDesktopApp || !window.AscDesktopEditor) {
                return;
            }

            window.AscDesktopEditor.OpenDirectoryDialog((folderPath) => {
                if (!folderPath) {
                    return;
                }

                const payload = JSON.stringify({
                    method: 'set_templates_path',
                    args: { search_path: window.btoa(unescape(encodeURIComponent(folderPath))) }
                });

                // execCommand может бросить, если модуль не доступен — оставляем защиту
                try {
                    window.AscDesktopEditor.execCommand('R7ModuleLoader', 'R7DocumentTemplate', payload);
                    this.render();
                } catch (e) {
                    // noop
                }
            });
        },

        _templatesList: function () {
            if (this.isDesktopApp) {
                const data = PE.getController('Main').fetchTemplatesFromDesktopEditor();

                if (!data || !data.template_struct) {
                    return [];
                }

                return this._normalizeTemplateData(data.template_struct);
            }

            return PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype._templatesList.call(this);
        }
    }, PE.Views.FileMenuPanels.CreateNew || {}));


    //
    // ───────────────────────────── Templates (web) ─────────────────────────────
    //
    PE.Views.FileMenuPanels.Templates = PE.Views.FileMenuPanels.BaseTemplatesPanel.extend(_.extend({
        el: '#panel-templates',

        optionsDefaults: _.extend({},
            PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.optionsDefaults,
            { showBlank: false }
        ),

        panelTemplate: function () {
            return _.template(templatesPanel);
        },

        events: function () {
            const base = PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.events.call(this);
            const { BTN_SAVE_TEMPLATE } = this.SELECTORS;

            base['click ' + BTN_SAVE_TEMPLATE] = this._handleSaveTemplateClick;

            return base;
        },

        initialize: function (options) {
            PE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.initialize.call(this, options);
        },

        /**
         * Надёжное ожидание завершения сохранения шаблона.
         * Срабатывает по resolve/reject из нативки или по флагу isTemplateSaved.
         * @private
         * @param {Asc.asc_CDownloadOptions} options
         * @param {{timeoutMs?:number, intervalMs?:number}} [cfg]
         * @returns {Promise<void>}
         */
        _waitForTemplateSaved: function (options, cfg) {
            const timeoutMs = (cfg && cfg.timeoutMs) || 20000;
            const intervalMs = (cfg && cfg.intervalMs) || 300;

            return new Promise(function (resolve, reject) {
                let settled = false;
                let pollId = null;
                let timeoutId = null;

                function done(ok) {
                    if (settled) {
                        return;
                    }

                    settled = true;

                    if (pollId) {
                        clearInterval(pollId);
                        pollId = null;
                    }

                    if (timeoutId) {
                        clearTimeout(timeoutId);
                        timeoutId = null;
                    }

                    if (ok) {
                        resolve();
                    } else {
                        reject(new Error('Template save did not confirm in time'));
                    }
                }

                options.resolveTemplateSaved = function () { done(true); };
                options.rejectTemplateSaved  = function () { done(false); };

                pollId = setInterval(function () {
                if (options && options.isTemplateSaved === true) {
                    done(true);
                }
                }, intervalMs);

                timeoutId = setTimeout(function () { done(false); }, timeoutMs);
            });
        },

        /**
         * Повторно перезагружает список, пока сигнатура не изменится (или исчерпаем попытки).
         * Нужна на случай кеша/задержки на сервере.
         * @private
         * @param {string} beforeSig
         * @param {{tries?:number, delayMs?:number}} [cfg]
         * @returns {Promise<boolean>} поменялось ли
         */
        _refetchUntilChanged: async function (beforeSig, cfg) {
            const maxTries = (cfg && cfg.tries) || 8;
            const delayMs  = (cfg && cfg.delayMs) || 700;

            for (let i = 0; i < maxTries; i += 1) {
                try {
                    await this.reloadTemplates();
                } catch (e) {
                // игнорируем разовые ошибки сети
                }

                const afterSig = this._templatesSignature();

                if (afterSig !== beforeSig) {
                    return true;
                }

                await new Promise(function (r) { setTimeout(r, delayMs); });
            }

            return false;
        },

        /**
         * Запускает сохранение текущего документа как шаблона.
         * Ожидает сигнал от нативной стороны через resolveTemplateSaved/rejectTemplateSaved.
         * @private
         * @returns {Promise<void>}
         */
        _handleSaveTemplateClick: async function () {
            const options = new Asc.asc_CDownloadOptions(Asc.c_oAscFileType.POTX, false);

            options.isTemplateSaved = false;
            options.isSaveAsTemplate = true;

            // снимем «снимок» текущего состояния до старта
            const beforeSig = this._templatesSignature();

            if (this.btnSaveTemplate && typeof this.btnSaveTemplate.setDisabled === 'function') {
                this.btnSaveTemplate.setDisabled(true);
            }

            try {
                // старт нативного сохранения
                this.menu.api.asc_DownloadAs(options);

                // ждём подтверждения (колбэк/флаг/таймаут)
                await this._waitForTemplateSaved(options, { timeoutMs: 20000, intervalMs: 300 });

            } catch (error) {
                // eslint-disable-next-line no-console
                console.error('Сохранение шаблона завершилось с ошибкой/таймаутом:', error);

            } finally {
                // в любом случае: несколько попыток дотянуть изменения
                try {
                    const changed = await this._refetchUntilChanged(beforeSig, { tries: 3, delayMs: 700 });

                    // на всякий случай — если так и не поменялось, принудительно перерендерим текущее
                    // (UI останется консистентным, просто без нового файла, если сервер не отдал его)
                    if (!changed) {
                        this.render();
                    }
                } catch (e) {
                    // eslint-disable-next-line no-console
                    console.error('Не удалось обновить список шаблонов после сохранения:', e);
                }

                if (this.btnSaveTemplate && typeof this.btnSaveTemplate.setDisabled === 'function') {
                    this.btnSaveTemplate.setDisabled(false);
                }
            }
        },

        show: function () {
            Common.UI.BaseView.prototype.show.apply(this, arguments);
        },

        hide: function () {
            Common.UI.BaseView.prototype.hide.apply(this, arguments);
        }
    }, PE.Views.FileMenuPanels.Templates || {}));


    PE.Views.FileMenuPanels.DocumentInfo = Common.UI.BaseView.extend(_.extend({
        el: '#panel-info',
        menu: undefined,
        unsavedFilesCount: 0,
        unsavedFiles: [],

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);
            this.rendered = false;

            this.template = _.template([
            '<div class="flex-settings">',
                // R7 [
                '<div id="unsaved-info">',
                    '<div>',
                        '<strong id="unsaved-info__title">' + this.txtUnsavedCopies + '</strong>',
                    '</div>',
                    '<div>(' + this.txtClosedWithoutSaving + ')</div>',
                    '<div class="unsaved-info__table-container">',
                        '<table>',
                            '<tbody id="unsaved-info__list">',
                            '</tbody>',
                        '</table>',
                    '</div>',
                '</div>',
                // R7 ]
                '<div class="header">' + this.txtPresentationInfo + '</div>',
                '<table class="main">',
                    '<tr>',
                        '<td class="left"><label>' + this.txtPlacement + '</label></td>',
                        '<td class="right"><label id="id-info-placement">-</label></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtOwner + '</label></td>',
                        '<td class="right"><label id="id-info-owner">-</label></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtUploaded + '</label></td>',
                        '<td class="right"><label id="id-info-uploaded">-</label></td>',
                    '</tr>',
                    '<tr class="divider general"></tr>',
                    '<tr class="divider general"></tr>',
                    // '<tr>',
                    //     '<td class="left"><label>' + this.txtEditTime + '</label></td>',
                    //     '<td class="right"><label id="id-info-edittime"></label></td>',
                    // '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtTitle + '</label></td>',
                        '<td class="right"><div id="id-info-title"></div></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtTags + '</label></td>',
                        '<td class="right"><div id="id-info-tags"></div></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtSubject + '</label></td>',
                        '<td class="right"><div id="id-info-subject"></div></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtComment + '</label></td>',
                        '<td class="right"><div id="id-info-comment"></div></td>',
                    '</tr>',
                    '<tr class="divider"></tr>',
                    '<tr class="divider"></tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtModifyDate + '</label></td>',
                        '<td class="right"><label id="id-info-modify-date"></label></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtModifyBy + '</label></td>',
                        '<td class="right"><label id="id-info-modify-by"></label></td>',
                    '</tr>',
                    '<tr class="divider modify">',
                    '<tr class="divider modify">',
                    '<tr>',
                        '<td class="left"><label>' + this.txtCreated + '</label></td>',
                        '<td class="right"><label id="id-info-date"></label></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left"><label>' + this.txtAppName + '</label></td>',
                        '<td class="right"><label id="id-info-appname"></label></td>',
                    '</tr>',
                    '<tr>',
                        '<td class="left" style="vertical-align: top;"><label style="margin-top: 3px;">' + this.txtAuthor + '</label></td>',
                        '<td class="right" style="vertical-align: top;"><div id="id-info-author">',
                            '<table>',
                                '<tr>',
                                    '<td><div id="id-info-add-author"><input type="text" spellcheck="false" class="form-control" placeholder="' +  this.txtAddAuthor +'"></div></td>',
                                '</tr>',
                            '</table>',
                        '</div></td>',
                    '</tr>',
                    '<tr style="height: 5px;"></tr>',
                '</table>',
            '</div>',
            '<div id="fms-flex-apply">',
                '<table class="main" style="margin: 10px 0;">',
                    '<tr>',
                        '<td class="left"></td>',
                        '<td class="right"><button id="fminfo-btn-apply" class="btn normal dlg-btn primary" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium"><%= scope.okButtonText %></button></td>',
                    '</tr>',
                '</table>',
            '</div>'
            ].join(''));

            this.menu = options.menu;
            this.coreProps = null;
            this.authors = [];
            this._locked = false;
        },

        render: function(node) {
            var me = this;
            var $markup = $(me.template({scope: me}));

            // server info
            this.lblPlacement = $markup.findById('#id-info-placement');
            this.lblOwner = $markup.findById('#id-info-owner');
            this.lblUploaded = $markup.findById('#id-info-uploaded');

            // edited info
            var keyDownBefore = function(input, e){
                if (e.keyCode === Common.UI.Keys.ESC) {
                    var newVal = input._input.val(),
                        oldVal = input.getValue();
                    if (newVal !== oldVal) {
                        input.setValue(oldVal);
                        e.stopPropagation();
                    }
                }
            };

            this.inputTitle = new Common.UI.InputField({
                el          : $markup.findById('#id-info-title'),
                style       : 'width: 200px;',
                placeHolder : this.txtAddText,
                validateOnBlur: false,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('keydown:before', keyDownBefore);
            this.inputTags = new Common.UI.InputField({
                el          : $markup.findById('#id-info-tags'),
                style       : 'width: 200px;',
                placeHolder : this.txtAddText,
                validateOnBlur: false,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('keydown:before', keyDownBefore);
            this.inputSubject = new Common.UI.InputField({
                el          : $markup.findById('#id-info-subject'),
                style       : 'width: 200px;',
                placeHolder : this.txtAddText,
                validateOnBlur: false,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('keydown:before', keyDownBefore);
            this.inputComment = new Common.UI.InputField({
                el          : $markup.findById('#id-info-comment'),
                style       : 'width: 200px;',
                placeHolder : this.txtAddText,
                validateOnBlur: false,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('keydown:before', keyDownBefore);

            // modify info
            this.lblModifyDate = $markup.findById('#id-info-modify-date');
            this.lblModifyBy = $markup.findById('#id-info-modify-by');

            // creation info
            this.lblDate = $markup.findById('#id-info-date');
            this.lblApplication = $markup.findById('#id-info-appname');
            this.tblAuthor = $markup.findById('#id-info-author table');
            this.trAuthor = $markup.findById('#id-info-add-author').closest('tr');
            this.authorTpl = '<tr><td><div style="display: inline-block;width: 200px;"><input type="text" spellcheck="false" class="form-control" readonly="true" value="{0}" ></div><div class="tool close img-commonctrl img-colored" data-hint="2" data-hint-direction="right" data-hint-offset="small"></div></td></tr>';

            this.tblAuthor.on('click', function(e) {
                var btn = $markup.find(e.target);
                if (btn.hasClass('close') && !btn.hasClass('disabled')) {
                    var el = btn.closest('tr'),
                        idx = me.tblAuthor.find('tr').index(el);
                    el.remove();
                    me.authors.splice(idx, 1);
                    me.updateScroller(true);
                }
            });

            this.inputAuthor = new Common.UI.InputField({
                el          : $markup.findById('#id-info-add-author'),
                style       : 'width: 200px;',
                validateOnBlur: false,
                placeHolder: this.txtAddAuthor,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('changed:after', function(input, newValue, oldValue, e) {
                if (newValue == oldValue) return;

                var val = newValue.trim();
                if (!!val && val !== oldValue.trim()) {
                    var isFromApply = e && e.relatedTarget && (e.relatedTarget.id == 'fminfo-btn-apply');
                    val.split(/\s*[,;]\s*/).forEach(function(item){
                        var str = item.trim();
                        if (str) {
                            me.authors.push(item);
                            if (!isFromApply) {
                                var div = $(Common.Utils.String.format(me.authorTpl, Common.Utils.String.htmlEncode(str)));
                                me.trAuthor.before(div);
                                me.updateScroller();
                            }
                        }
                    });
                    !isFromApply && me.inputAuthor.setValue('');
                }
            }).on('keydown:before', keyDownBefore);

            this.btnApply = new Common.UI.Button({
                el: $markup.findById('#fminfo-btn-apply')
            });
            this.btnApply.on('click', _.bind(this.applySettings, this));

            this.pnlInfo = $markup.find('.flex-settings').addBack().filter('.flex-settings');
            this.pnlApply = $markup.findById('#fms-flex-apply');

            this.rendered = true;

            this.updateInfo(this.doc);

            this.$el = $(node).html($markup);
            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.pnlInfo,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            Common.NotificationCenter.on({
                'window:resize': function() {
                    me.isVisible() && me.updateScroller();
                }
            });

            // R7 [
            this.unsavedFilesScroller = new Common.UI.Scroller({
                el: $('.unsaved-info__table-container'),
                wheelSpeed: 3,
            });

            this.unsavedInfo = $markup.findById('#unsaved-info');
            this.unsavedInfoList = this.unsavedInfo.find('#unsaved-info__list')
            this.unsavedInfoList.on('click', this.onUnsavedInfoListClick.bind(this));
            document.addEventListener(
                'onupdaterecovers',
                this.onUpdateRecovers.bind(this)
            );
            // R7 ]

            return this;
        },

        onUnsavedInfoListClick: function(e) {
            const { target } = e;
            const fileId = parseInt(target.dataset.fileId);

            if (isNaN(fileId)) {
                return;
            }

            if (target.className.includes('remove-btn')) {
                window.AscDesktopEditor.LocalFileRemoveRecover(fileId);
                this.unsavedFiles.length = 0;
            } else if (target.className.includes('open-btn')) {
                const fileData = this.unsavedFiles.find(({ id }) => fileId === id);
                const params = {
                    id: fileId,
                    name: fileData.name,
                    path: fileData.path,
                    type: fileData.type,
                };

                window.AscDesktopEditor.LocalFileOpenRecover(fileId);
                window.AscDesktopEditor.execCommand("open:recovery", JSON.stringify(params));
            }
        },

        unsavedFileTemplate: function (fileData) {
            return '<tr>' +
                        '<td class="unsaved-info__row-title">' + this.txtChanged + ' ' + fileData.dateFormatted + '</td>' +
                        '<td>' +
                            '<button data-file-id="' + fileData.id + '" class="btn normal dlg-btn primary unsaved-info__open-btn">' + this.txtOpen + '</button>' +
                        '</td>' +
                        '<td>' +
                            '<button data-file-id="' + fileData.id + '" class="btn normal dlg-btn primary unsaved-info__remove-btn">' + this.txtDelete + '</button>' +
                        '</td>' +
                    '</tr>';
        },

        onUpdateRecovers: function (evt) {
            var newUnsavedFiles = evt.detail;

            if (newUnsavedFiles.length === this.unsavedFilesCount) {
                return;
            }

            this.unsavedFilesCount = newUnsavedFiles.length;
            this.unsavedInfoList.empty();

            this.unsavedFiles = newUnsavedFiles.filter(function (unsavedFile) {
                return unsavedFile.isRemoveRecoveryOnClose === '1' &&
                    unsavedFile.removeRecoveryOnClose.replace(/\\/g, '/') === window.AscDesktopEditor.LocalFileGetSourcePath().replace(/\\/g, '/');
            })

            if (!this.unsavedFiles.length) {
                this.unsavedInfo.hide();
                return;
            }

            for (const fileData of this.unsavedFiles) {
                var dateTimeRegex = fileData.removeRecoveryOnCloseDate.match(/^(\d{2})\/(\d{2})\/(\d{4})\s(\d{2}):(\d{2}):(\d{2}) UTC$/);
                if (dateTimeRegex) {
                    fileData.date = new Date(Date.UTC(
                        dateTimeRegex[3],
                        dateTimeRegex[2] - 1,
                        dateTimeRegex[1],
                        dateTimeRegex[4],
                        dateTimeRegex[5],
                        dateTimeRegex[6]
                    ));
                    fileData.dateFormatted = `${fileData.date.toLocaleDateString('ru-RU')} ${fileData.date.toLocaleTimeString('ru-RU')}`;
                }
            };

            this.unsavedFiles.sort((previousItem, nextItem) => nextItem.date - previousItem.date);

            for (const fileData of this.unsavedFiles) {
                this.unsavedInfoList.append(this.unsavedFileTemplate(fileData));
            };

            this.unsavedInfo.show();
            this.unsavedFilesScroller.update();
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);

            this.updateFileInfo();
            this.scroller && this.scroller.scrollTop(0);
            this.updateScroller();
            // R7 [
            if (
                window.AscDesktopEditor &&
                window.AscDesktopEditor.LocalFileRecovers !== undefined
            ) {
                window.AscDesktopEditor.LocalFileRecovers();
            }
            // R7 ]
        },

        hide: function() {
            Common.UI.BaseView.prototype.hide.call(this,arguments);
        },

        updateScroller: function(destroy) {
            if (this.scroller) {
                this.scroller.update(destroy ? {} : undefined);
                this.pnlInfo.toggleClass('bordered', this.scroller.isVisible());
            }
        },

        updateInfo: function(doc) {
            this.doc = doc;
            if (!this.rendered)
                return;

            var visible = false;
            doc = doc || {};
            if (doc.info) {
                // server info
                if (doc.info.folder )
                    this.lblPlacement.text( doc.info.folder );
                visible = this._ShowHideInfoItem(this.lblPlacement, doc.info.folder!==undefined && doc.info.folder!==null) || visible;
                var value = doc.info.owner;
                if (value)
                    this.lblOwner.text(value);
                visible = this._ShowHideInfoItem(this.lblOwner, !!value) || visible;
                value = doc.info.uploaded;
                if (value)
                    this.lblUploaded.text(value);
                visible = this._ShowHideInfoItem(this.lblUploaded, !!value) || visible;
            } else
                this._ShowHideDocInfo(false);
            $('tr.divider.general', this.el)[visible?'show':'hide']();

            var appname = (this.api) ? this.api.asc_getAppProps() : null;
            if (appname) {
                appname = (appname.asc_getApplication() || '') + (appname.asc_getAppVersion() ? ' ' : '') + (appname.asc_getAppVersion() || '');
                this.lblApplication.text(appname);
            }
            this._ShowHideInfoItem(this.lblApplication, !!appname);

            this.coreProps = (this.api) ? this.api.asc_getCoreProps() : null;
            if (this.coreProps) {
                var value = this.coreProps.asc_getCreated();
                if (value) {
                    var lang = (this.mode.lang || 'en').replace('_', '-').toLowerCase();
                    try {
                        this.lblDate.text(value.toLocaleString(lang, {year: 'numeric', month: '2-digit', day: '2-digit'}) + ' ' + value.toLocaleString(lang, {timeStyle: 'short'}));
                    } catch (e) {
                        lang = 'en';
                        this.lblDate.text(value.toLocaleString(lang, {year: 'numeric', month: '2-digit', day: '2-digit'}) + ' ' + value.toLocaleString(lang, {timeStyle: 'short'}));
                    }
                }
                this._ShowHideInfoItem(this.lblDate, !!value);
            }
        },

        updateFileInfo: function() {
            if (!this.rendered)
                return;

            var me = this,
                props = (this.api) ? this.api.asc_getCoreProps() : null,
                value;

            this.coreProps = props;
            // var app = (this.api) ? this.api.asc_getAppProps() : null;
            // if (app) {
            //     value = app.asc_getTotalTime();
            //     if (value)
            //         this.lblEditTime.text(value + ' ' + this.txtMinutes);
            // }
            // this._ShowHideInfoItem(this.lblEditTime, !!value);

            if (props) {
                var visible = false;
                value = props.asc_getModified();
                if (value) {
                    var lang = (this.mode.lang || 'en').replace('_', '-').toLowerCase();
                    try {
                        this.lblModifyDate.text(value.toLocaleString(lang, {year: 'numeric', month: '2-digit', day: '2-digit'}) + ' ' + value.toLocaleString(lang, {timeStyle: 'short'}));
                    } catch (e) {
                        lang = 'en';
                        this.lblModifyDate.text(value.toLocaleString(lang, {year: 'numeric', month: '2-digit', day: '2-digit'}) + ' ' + value.toLocaleString(lang, {timeStyle: 'short'}));
                    }
                }
                visible = this._ShowHideInfoItem(this.lblModifyDate, !!value) || visible;
                value = props.asc_getLastModifiedBy();
                if (value)
                    this.lblModifyBy.text(AscCommon.UserInfoParser.getParsedName(value));
                visible = this._ShowHideInfoItem(this.lblModifyBy, !!value) || visible;
                $('tr.divider.modify', this.el)[visible?'show':'hide']();

                value = props.asc_getTitle();
                this.inputTitle.setValue(value || '');
                value = props.asc_getKeywords();
                this.inputTags.setValue(value || '');
                value = props.asc_getSubject();
                this.inputSubject.setValue(value || '');
                value = props.asc_getDescription();
                this.inputComment.setValue(value || '');

                this.inputAuthor.setValue('');
                this.tblAuthor.find('tr:not(:last-of-type)').remove();
                this.authors = [];
                value = props.asc_getCreator();//"123\"\"\"\<\>,456";
                value && value.split(/\s*[,;]\s*/).forEach(function(item) {
                    var div = $(Common.Utils.String.format(me.authorTpl, Common.Utils.String.htmlEncode(item)));
                    me.trAuthor.before(div);
                    me.authors.push(item);
                });
                this.tblAuthor.find('.close').toggleClass('hidden', !this.mode.isEdit);
                !this.mode.isEdit && this._ShowHideInfoItem(this.tblAuthor, !!this.authors.length);
            }
            this.SetDisabled();
        },

        _ShowHideInfoItem: function(el, visible) {
            el.closest('tr')[visible?'show':'hide']();
            return visible;
        },

        _ShowHideDocInfo: function(visible) {
            this._ShowHideInfoItem(this.lblPlacement, visible);
            this._ShowHideInfoItem(this.lblOwner, visible);
            this._ShowHideInfoItem(this.lblUploaded, visible);
        },

        setMode: function(mode) {
            this.mode = mode;
            this.inputAuthor.setVisible(mode.isEdit);
            this.pnlApply.toggleClass('hidden', !mode.isEdit);
            this.tblAuthor.find('.close').toggleClass('hidden', !mode.isEdit);
            if (!mode.isEdit) {
                this.inputTitle._input.attr('placeholder', '');
                this.inputTags._input.attr('placeholder', '');
                this.inputSubject._input.attr('placeholder', '');
                this.inputComment._input.attr('placeholder', '');
                this.inputAuthor._input.attr('placeholder', '');
            }
            this.SetDisabled();
            return this;
        },

        setApi: function(o) {
            this.api = o;
            this.api.asc_registerCallback('asc_onLockCore',  _.bind(this.onLockCore, this));
            this.updateInfo(this.doc);
            return this;
        },

        onLockCore: function(lock) {
            this._locked = lock;
            this.updateFileInfo();
        },

        SetDisabled: function() {
            var disable = !this.mode.isEdit || this._locked;
            this.inputTitle.setDisabled(disable);
            this.inputTags.setDisabled(disable);
            this.inputSubject.setDisabled(disable);
            this.inputComment.setDisabled(disable);
            this.inputAuthor.setDisabled(disable);
            this.tblAuthor.find('.close').toggleClass('disabled', this._locked);
            this.tblAuthor.toggleClass('disabled', disable);
            this.btnApply.setDisabled(this._locked);
        },

        applySettings: function() {
            if (this.coreProps && this.api) {
                this.coreProps.asc_putTitle(this.inputTitle.getValue());
                this.coreProps.asc_putKeywords(this.inputTags.getValue());
                this.coreProps.asc_putSubject(this.inputSubject.getValue());
                this.coreProps.asc_putDescription(this.inputComment.getValue());
                this.coreProps.asc_putCreator(this.authors.join(';'));
                this.api.asc_setCoreProps(this.coreProps);
            }
            this.menu.hide();
        },

        txtPlacement: 'Location',
        // R7 [
        txtUnsavedCopies: 'Unsaved copies',
        txtClosedWithoutSaving: 'closed without saving',
        txtOpen: 'Open',
        txtDelete: 'Delete',
        txtChanged: 'Changed at',
        // R7 ]
        txtOwner: 'Owner',
        txtUploaded: 'Uploaded',
        txtAppName: 'Application',
        txtEditTime: 'Total Editing time',
        txtTitle: 'Title',
        txtTags: 'Tags',
        txtSubject: 'Subject',
        txtComment: 'Comment',
        txtModifyDate: 'Last Modified',
        txtModifyBy: 'Last Modified By',
        txtCreated: 'Created',
        txtAuthor: 'Author',
        txtAddAuthor: 'Add Author',
        txtAddText: 'Add Text',
        txtMinutes: 'min',
        okButtonText: 'Apply',
        txtPresentationInfo: 'Presentation Info'
    }, PE.Views.FileMenuPanels.DocumentInfo || {}));

    PE.Views.FileMenuPanels.DocumentRights = Common.UI.BaseView.extend(_.extend({
        el: '#panel-rights',
        menu: undefined,

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);
            this.rendered = false;

            this.template = _.template([
                '<div class="header">' + this.txtAccessRights + '</div>',
                '<table class="main">',
                    '<tr class="rights">',
                        '<td class="left" style="vertical-align: top;"><label>' + this.txtRights + '</label></td>',
                        '<td class="right"><div id="id-info-rights"></div></td>',
                    '</tr>',
                    '<tr class="edit-rights">',
                        '<td class="left"></td><td class="right"><button id="id-info-btn-edit" class="btn normal dlg-btn primary custom">' + this.txtBtnAccessRights + '</button></td>',
                    '</tr>',
                '</table>'
            ].join(''));

            this.templateRights = _.template([
                '<table>',
                    '<% _.each(users, function(item) { %>',
                    '<tr>',
                        '<td><span class="userLink img-commonctrl <% if (item.isLink) { %>sharedLink<% } %>"></span><span><%= Common.Utils.String.htmlEncode(item.user) %></span></td>',
                        '<td><%= Common.Utils.String.htmlEncode(item.permissions) %></td>',
                    '</tr>',
                    '<% }); %>',
                '</table>'
            ].join(''));

            this.menu = options.menu;
        },

        render: function(node) {
            var $markup = $(this.template());

            this.cntRights = $markup.findById('#id-info-rights');
            this.btnEditRights = new Common.UI.Button({
                el: $markup.findById('#id-info-btn-edit')
            });
            this.btnEditRights.on('click', _.bind(this.changeAccessRights, this));

            this.rendered = true;

            this.updateInfo(this.doc);

            this.$el = $(node).html($markup);

            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.$el,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            Common.NotificationCenter.on('collaboration:sharingupdate', this.updateSharingSettings.bind(this));
            Common.NotificationCenter.on('collaboration:sharingdeny', this.onLostEditRights.bind(this));

            return this;
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);
            this.scroller && this.scroller.update();
        },

        hide: function() {
            Common.UI.BaseView.prototype.hide.call(this,arguments);
        },

        updateInfo: function(doc) {
            this.doc = doc;
            if (!this.rendered)
                return;

            doc = doc || {};

            if (doc.info) {
                if (doc.info.sharingSettings)
                    this.cntRights.html(this.templateRights({users: doc.info.sharingSettings}));
                this._ShowHideInfoItem('rights', doc.info.sharingSettings!==undefined && doc.info.sharingSettings!==null && doc.info.sharingSettings.length>0);
                this._ShowHideInfoItem('edit-rights', (!!this.sharingSettingsUrl && this.sharingSettingsUrl.length || this.mode.canRequestSharingSettings) && this._readonlyRights!==true);
            } else
                this._ShowHideDocInfo(false);
        },

        _ShowHideInfoItem: function(cls, visible) {
            $('tr.'+cls, this.el)[visible?'show':'hide']();
        },

        _ShowHideDocInfo: function(visible) {
            this._ShowHideInfoItem('rights', visible);
            this._ShowHideInfoItem('edit-rights', visible);
        },

        setMode: function(mode) {
            this.mode = mode;
            this.sharingSettingsUrl = mode.sharingSettingsUrl;
            return this;
        },

        changeAccessRights: function(btn,event,opts) {
            Common.NotificationCenter.trigger('collaboration:sharing');
        },

        updateSharingSettings: function(rights) {
            this._ShowHideInfoItem('rights', this.doc.info.sharingSettings!==undefined && this.doc.info.sharingSettings!==null && this.doc.info.sharingSettings.length>0);
            this.cntRights.html(this.templateRights({users: this.doc.info.sharingSettings}));
        },

        onLostEditRights: function() {
            this._readonlyRights = true;
            if (!this.rendered)
                return;

            this._ShowHideInfoItem('edit-rights', false);
        },

        txtRights: 'Persons who have rights',
        txtBtnAccessRights: 'Change access rights',
        txtAccessRights: 'Access Rights'
    }, PE.Views.FileMenuPanels.DocumentRights || {}));

    PE.Views.FileMenuPanels.Help = Common.UI.BaseView.extend({
        el: '#panel-help',
        menu: undefined,

        template: _.template([
            '<div style="width:100%; height:100%; position: relative;">',
                '<div id="id-help-contents" style="position: absolute; width:220px; top: 0; bottom: 0;" class="no-padding"></div>',
                '<div id="id-help-frame" class="no-padding"></div>',
            '</div>'
        ].join('')),

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);

            this.menu = options.menu;
            this.urlPref = 'resources/help/{{DEFAULT_LANG}}/';
            this.openUrl = null;

            this.en_data = [
                {"src": "ProgramInterface/ProgramInterface.htm", "name": "Introducing Presentation Editor user interface", "headername": "Program Interface"},
                {"src": "ProgramInterface/FileTab.htm", "name": "File tab"},
                {"src": "ProgramInterface/HomeTab.htm", "name": "Home Tab"},
                {"src": "ProgramInterface/InsertTab.htm", "name": "Insert tab"},
                {"src": "ProgramInterface/PluginsTab.htm", "name": "Plugins tab"},
                {"src": "UsageInstructions/OpenCreateNew.htm", "name": "Create a new presentation or open an existing one", "headername": "Basic operations" },
                {"src": "UsageInstructions/CopyPasteUndoRedo.htm", "name": "Copy/paste data, undo/redo your actions"},
                {"src": "UsageInstructions/ManageSlides.htm", "name": "Manage slides", "headername": "Working with slides"},
                {"src": "UsageInstructions/SetSlideParameters.htm", "name": "Set slide parameters"},
                {"src": "UsageInstructions/ApplyTransitions.htm", "name": "Apply transitions" },
                {"src": "UsageInstructions/PreviewPresentation.htm", "name": "Preview your presentation" },
                {"src": "UsageInstructions/InsertText.htm", "name": "Insert and format your text", "headername": "Text formatting"},
                {"src": "UsageInstructions/AddHyperlinks.htm", "name": "Add hyperlinks"},
                {"src": "UsageInstructions/CreateLists.htm", "name": "Create lists" },
                {"src": "UsageInstructions/CopyClearFormatting.htm", "name": "Copy/clear formatting"},
                {"src": "UsageInstructions/InsertAutoshapes.htm", "name": "Insert and format autoshapes", "headername": "Operations on objects"},
                {"src": "UsageInstructions/InsertImages.htm", "name": "Insert and adjust images"},
                {"src": "UsageInstructions/InsertCharts.htm", "name": "Insert and edit charts" },
                {"src": "UsageInstructions/InsertTables.htm", "name": "Insert and format tables" },
                {"src": "UsageInstructions/FillObjectsSelectColor.htm", "name": "Fill objects and select colors"},
                {"src": "UsageInstructions/ManipulateObjects.htm", "name": "Manipulate objects on a slide"},
                {"src": "UsageInstructions/AlignArrangeObjects.htm", "name": "Align and arrange objects on a slide"},
                {"src": "UsageInstructions/InsertEquation.htm", "name": "Insert equations", "headername": "Math equations" },
                {"src": "HelpfulHints/CollaborativeEditing.htm", "name": "Collaborative presentation editing", "headername": "Presentation co-editing" },
                {"src": "UsageInstructions/ViewPresentationInfo.htm", "name": "View presentation information", "headername": "Tools and settings"},
                {"src": "UsageInstructions/SavePrintDownload.htm", "name": "Save/print/download your presentation" },
                {"src": "HelpfulHints/AdvancedSettings.htm", "name": "Advanced settings of Presentation Editor"},
                {"src": "HelpfulHints/Navigation.htm", "name": "View settings and navigation tools"},
                {"src": "HelpfulHints/Search.htm", "name": "Search function"},
                {"src": "HelpfulHints/SpellChecking.htm", "name": "Spell-checking"},
                {"src": "HelpfulHints/About.htm", "name": "About Presentation Editor", "headername": "Helpful hints"},
                {"src": "HelpfulHints/SupportedFormats.htm", "name": "Supported formats of electronic presentations"},
                {"src": "HelpfulHints/KeyboardShortcuts.htm", "name": "Keyboard shortcuts"}
            ];

            if (Common.Utils.isIE) {
                window.onhelp = function () { return false; }
            }
        },

        render: function() {
            var me = this;
            this.$el.html(this.template());

            this.viewHelpPicker = new Common.UI.DataView({
                el: $('#id-help-contents'),
                store: new Common.UI.DataViewStore([]),
                keyMoveDirection: 'vertical',
                itemTemplate: _.template([
                    '<div id="<%= id %>" class="help-item-wrap">',
                        '<div class="caption"><%= name %></div>',
                    '</div>'
                ].join(''))
            });
            this.viewHelpPicker.on('item:add', function(dataview, itemview, record) {
                if (record.has('headername')) {
                    $(itemview.el).before('<div class="header-name">' + record.get('headername') + '</div>');
                }
            });

            this.viewHelpPicker.on('item:select', function(dataview, itemview, record) {
                me.onSelectItem(record.get('src'));
            });

            this.iFrame = document.createElement('iframe');

            this.iFrame.src = "";
            this.iFrame.align = "top";
            this.iFrame.frameBorder = "0";
            this.iFrame.width = "100%";
            this.iFrame.height = "100%";
            if (Common.Utils.isChrome || Common.Utils.isOpera || Common.Utils.isGecko && Common.Utils.firefoxVersion>86)
                this.iFrame.onload = function() {
                    try {
                        me.findUrl(me.iFrame.contentWindow.location.href);
                    } catch (e) {
                    }
                };

            Common.Gateway.on('internalcommand', function(data) {
                if (data.type == 'help:hyperlink') {
                    me.findUrl(data.data);
                }
            });

            $('#id-help-frame').append(this.iFrame);

            return this;
        },

        setLangConfig: function(lang) {
            var me = this;
            var store = this.viewHelpPicker.store;
            if (lang) {
                lang = lang.split(/[\-\_]/)[0];
                var config = {
                    dataType: 'json',
                    error: function () {
                        if ( me.urlPref.indexOf('resources/help/{{DEFAULT_LANG}}/')<0 ) {
                            me.urlPref = 'resources/help/{{DEFAULT_LANG}}/';
                            store.url = 'resources/help/{{DEFAULT_LANG}}/Contents.json';
                            store.fetch(config);
                        } else {
                            me.urlPref = 'resources/help/{{DEFAULT_LANG}}/';
                            store.reset(me.en_data);
                        }
                    },
                    success: function () {
                        var rec = me.openUrl ? store.find(function(record){
                            return (me.openUrl.indexOf(record.get('src'))>=0);
                        }) : store.at(0);
                        if (rec) {
                            me.viewHelpPicker.selectRecord(rec, true);
                            me.viewHelpPicker.scrollToRecord(rec);
                        }
                        me.onSelectItem(me.openUrl ? me.openUrl : rec.get('src'));
                    }
                };

                if ( Common.Controllers.Desktop.isActive() ) {
                    if ( !Common.Controllers.Desktop.isHelpAvailable() ) {
                        me.noHelpContents = true;
                        me.iFrame.src = '../../common/main/resources/help/download.html';
                    } else {
                        me.urlPref = Common.Controllers.Desktop.helpUrl() + '/';
                        store.url = me.urlPref + 'Contents.json';
                        store.fetch(config);
                    }
                } else {
                    // пока только помощь на русском языке брендирована
                    lang = 'ru';
                    store.url = 'resources/help/' + lang + '/Contents.json';
                    store.fetch(config);
                    this.urlPref = 'resources/help/' + lang + '/';
                }
            }
        },

        show: function (url) {
            Common.UI.BaseView.prototype.show.call(this);
            if (!this._scrollerInited) {
                this.viewHelpPicker.scroller.update();
                this._scrollerInited = true;
            }
            if (url) {
                if (this.viewHelpPicker.store.length>0) {
                    this.findUrl(url);
                    this.onSelectItem(url);
                } else
                    this.openUrl = url;
            }
        },

        onSelectItem: function(src) {
            this.iFrame.src = this.urlPref + src;
        },

        findUrl: function(src) {
            var rec = this.viewHelpPicker.store.find(function(record){
                return (src.indexOf(record.get('src'))>=0);
            });
            if (rec) {
                this.viewHelpPicker.selectRecord(rec, true);
                this.viewHelpPicker.scrollToRecord(rec);
            }
        }
    });

    PE.Views.FileMenuPanels.ProtectDoc = Common.UI.BaseView.extend(_.extend({
        el: '#panel-protect',
        menu: undefined,

        template: _.template([
            '<label id="id-fms-lbl-protect-header"><%= scope.strProtect %></label>',
            '<div id="id-fms-password">',
                '<label class="header"><%= scope.strEncrypt %></label>',
                '<div class="encrypt-block">',
                    '<div class="description"><%= scope.txtProtectPresentation %></div>',
                    '<div id="fms-btn-add-pwd"></div>',
                '</div>',
                '<div class="encrypted-block">',
                    '<div class="description"><%= scope.txtEncrypted %></div>',
                    '<div class="buttons">',
                        '<div id="fms-btn-change-pwd"></div>',
                        '<div id="fms-btn-delete-pwd"></div>',
                    '</div>',
                '</div>',
            '</div>',
            '<div id="id-fms-signature">',
                '<label class="header"><%= scope.strSignature %></label>',
                '<div class="add-signature-block">',
                    '<div class="description"><%= scope.txtAddSignature %></div>',
                    '<div id="fms-btn-invisible-sign"></div>',
                '</div>',
                '<div class="added-signature-block">',
                    '<div class="description"><%= scope.txtAddedSignature %></div>',
                '</div>',
                '<div id="id-fms-signature-view"></div>',
            '</div>'
        ].join('')),

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);

            this.menu = options.menu;

            var me = this;
            this.templateSignature = _.template([
                '<div class="<% if (!hasSigned) { %>hidden<% } %>"">',
                    '<div class="signature-tip"><%= tipText %></div>',
                    '<div class="buttons">',
                        '<label class="link signature-view-link" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium">' + me.txtView + '</label>',
                        '<label class="link signature-edit-link <% if (!hasSigned) { %>hidden<% } %>" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium">' + me.txtEdit + '</label>',
                    '</div>',
                '</div>'
            ].join(''));
        },

        render: function() {
            this.$el.html(this.template({scope: this}));

            var protection = PE.getController('Common.Controllers.Protection').getView();

            this.btnAddPwd = protection.getButton('add-password');
            this.btnAddPwd.render(this.$el.find('#fms-btn-add-pwd'));
            this.btnAddPwd.on('click', _.bind(this.closeMenu, this));

            this.btnChangePwd = protection.getButton('change-password');
            this.btnChangePwd.render(this.$el.find('#fms-btn-change-pwd'));
            this.btnChangePwd.on('click', _.bind(this.closeMenu, this));

            this.btnDeletePwd = protection.getButton('del-password');
            this.btnDeletePwd.render(this.$el.find('#fms-btn-delete-pwd'));
            this.btnDeletePwd.on('click', _.bind(this.closeMenu, this));

            this.cntPassword = $('#id-fms-password');
            this.cntEncryptBlock = this.$el.find('.encrypt-block');
            this.cntEncryptedBlock = this.$el.find('.encrypted-block');

            this.btnAddInvisibleSign = protection.getButton('signature');
            this.btnAddInvisibleSign.render(this.$el.find('#fms-btn-invisible-sign'));
            this.btnAddInvisibleSign.on('click', _.bind(this.closeMenu, this));

            this.cntSignature = $('#id-fms-signature');
            this.cntSignatureView = $('#id-fms-signature-view');

            this.cntAddSignature = this.$el.find('.add-signature-block');
            this.cntAddedSignature = this.$el.find('.added-signature-block');

            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.$el,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            this.$el.on('click', '.signature-edit-link', _.bind(this.onEdit, this));
            this.$el.on('click', '.signature-view-link', _.bind(this.onView, this));

            return this;
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);
            this.updateSignatures();
            this.updateEncrypt();
            this.scroller && this.scroller.update();
        },

        setMode: function(mode) {
            this.mode = mode;
            this.cntSignature.toggleClass('hidden', !this.mode.isSignatureSupport);
            this.cntPassword.toggleClass('hidden', !this.mode.isPasswordSupport);
        },

        setApi: function(o) {
            this.api = o;
            return this;
        },

        closeMenu: function() {
            this.menu && this.menu.hide();
        },

        onEdit: function() {
            this.menu && this.menu.hide();

            var me = this;
            Common.UI.warning({
                title: this.notcriticalErrorTitle,
                msg: this.txtEditWarning,
                buttons: ['ok', 'cancel'],
                primary: 'ok',
                callback: function(btn) {
                    if (btn == 'ok') {
                        me.api.asc_RemoveAllSignatures();
                    }
                }
            });

        },

        onView: function() {
            this.menu && this.menu.hide();
            PE.getController('RightMenu').rightmenu.SetActivePane(Common.Utils.documentSettingsType.Signature, true);
        },

        updateSignatures: function(){
            var valid = this.api.asc_getSignatures(),
                hasValid = false,
                hasInvalid = false;

            _.each(valid, function(item, index){
                if (item.asc_getValid()==0)
                    hasValid = true;
                else
                    hasInvalid = true;
            });

            // hasValid = true;
            // hasInvalid = true;

            var tipText = (hasInvalid) ? this.txtSignedInvalid : (hasValid ? this.txtSigned : "");
            this.cntSignatureView.html(this.templateSignature({tipText: tipText, hasSigned: (hasValid || hasInvalid)}));

            var isAddedSignature = this.btnAddInvisibleSign.$el.find('button').hasClass('hidden');
            this.cntAddSignature.toggleClass('hidden', isAddedSignature);
            this.cntAddedSignature.toggleClass('hidden', !isAddedSignature);
        },

        updateEncrypt: function() {
            var isProtected = this.btnAddPwd.$el.find('button').hasClass('hidden');
            this.cntEncryptBlock.toggleClass('hidden', isProtected);
            this.cntEncryptedBlock.toggleClass('hidden', !isProtected);
        },

        strProtect: 'Protect Presentation',
        strSignature: 'With Signature',
        txtView: 'View signatures',
        txtEdit: 'Edit presentation',
        txtSigned: 'Valid signatures has been added to the presentation. The presentation is protected from editing.',
        txtSignedInvalid: 'Some of the digital signatures in presentation are invalid or could not be verified. The presentation is protected from editing.',
        notcriticalErrorTitle: 'Warning',
        txtEditWarning: 'Editing will remove the signatures from the presentation.<br>Are you sure you want to continue?',
        strEncrypt: 'With Password',
        txtProtectPresentation: 'Encrypt this presentation with a password',
        txtEncrypted: 'A password is required to open this presentation',
        txtAddSignature: 'Ensure the integrity of the presentation by adding an<br>invisible digital signature',
        txtAddedSignature: 'Valid signatures have been added to the presentation.<br>The presentation is protected from editing.'

    }, PE.Views.FileMenuPanels.ProtectDoc || {}));

    PE.Views.PrintWithPreview = Common.UI.BaseView.extend(_.extend({
        el: '#panel-print',
        menu: undefined,

        template: _.template([
            '<div style="width:100%; height:100%; position: relative;">',
                '<div id="id-print-settings" class="no-padding">',
                    '<div class="print-settings">',
                        '<div class="flex-settings ps-container oo settings-container">',
                            '<% if (window["AscDesktopEditor"] && window["AscDesktopEditor"]["GetAvailablePrinterNames"]) { %>',
                                '<div id="print-spinner" style="width: 248px;"></div>' +
                            '<% } %>',
                            '<div class="main-header"><%= scope.txtPrint %></div>',
                            '<table style="width: 100%;">',
                                '<tbody>',
                                    // R7 [
                                    '<% if (window["AscDesktopEditor"] && window["AscDesktopEditor"]["GetAvailablePrinterNames"]) { %>',
                                        '<tr><td><label class="header"><%= scope.txtPrinter %></label></td></tr>',
                                        '<tr><td class="padding-large"><div id="print-combo-printer" style="width: 248px;"></div></td></tr>',
                                        '<% if (this.getOperatingSystem() === "Windows") { %>',
                                            '<tr><td class="padding-large" style="padding: 0px 0px 30px 118px">',
                                                '<button id="print-btn-print-properties" class="btn normal dlg-btn" result="properties" style="width: 130px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtPrinterProp %></button>',
                                            '</td></tr>',
                                        '<% } else { %>',
                                            '<tr><td class="padding-large">',
                                                '<div id="checkbox-force-open-dialog"></div>',
                                            '</td></tr>',
                                        '<% } %>',
                                    '<% } %>',
                                    // R7 ]
                                    '<tr><td><label class="header"><%= scope.txtPrintRange %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-range" style="width: 248px;"></div></td></tr>',
                                    '<tr><td class="padding-large">',
                                        '<table style="width: 100%;"><tbody>',
                                        '<tr><td class="padding-large"><%= scope.txtPages %>:</td><td class="padding-large" style="width: 100%;"><div id="print-txt-pages" style="width: 100%;"></div></td></tr>',
                                        '<tr><td><%= scope.txtCopies %>:</td><td style="width: 100%;"><div id="print-txt-copies" style="width: 60px;"></div></td></tr>',
                                        '</tr></tbody></table>',
                                    '</td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPrintSides %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-sides" style="width: 248px;"></div></td></tr>',
                                    // R7 [
                                    '<tr><td><label class="header"><%= scope.txtDisassembleCopies %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-disassembleCopies" style="width: 248px;"></div></td></tr>',
                                    // R7 ]
                                    '<tr><td><label class="header"><%= scope.txtPaperSize %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-pages" style="width: 248px;"></div></td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPagesPerSheet %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-pages-per-sheet" style="width: 248px;"></div></td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPrintLayoutDirection %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-layout-direction" style="width: 248px;"></div></td></tr>',
                                    '<tr class="fms-btn-apply"><td>',
                                        '<div class="footer justify">',
                                            '<button id="print-btn-print" class="btn normal dlg-btn primary" result="print" style="width: 96px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtPrint %></button>',
                                            '<button id="print-btn-print-pdf" class="btn normal dlg-btn" result="pdf" style="min-width: 96px;width: auto;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtPrintPdf %></button>',
                                        '</div>',
                                    '</td></tr>',
                                '</tbody>',
                            '</table>',
                        '</div>',
                    '</div>',
                '</div>',
                '<div id="print-preview-box" class="no-padding">',
                    '<div id="print-preview"></div>',
                    '<div id="print-navigation">',
                        '<% if (!isRTL) { %>',
                            '<div id="print-prev-page"></div>',
                            '<div id="print-next-page"></div>',
                        '<% } else { %>',
                            '<div id="print-next-page"></div>',
                            '<div id="print-prev-page"></div>',
                        '<% } %>',
                        '<div class="page-number">',
                            '<label><%= scope.txtPage %></label>',
                            '<div id="print-number-page"></div>',
                            '<label id="print-count-page"><%= scope.txtOf %></label>',
                        '</div>',
                    '</div>',
                '</div>',
                '<div id="print-preview-empty" class="hidden">',
                    '<div><%= scope.txtEmptyTable %></div>',
                '</div>',
            '</div>'
        ].join('')),

        initialize: function(options) {
            Common.UI.BaseView.prototype.initialize.call(this,arguments);

            this.menu = options.menu;

            this._initSettings = true;
            this._didLoadPrinters = false;
            this._isLoadingPrinters = false;
        },

        render: function(node) {
            var me = this;

            var $markup = $(this.template({scope: this, isRTL: Common.UI.isRTL()}));

            this.cmbPrinter = new Common.UI.ComboBox({
                el: $markup.findById('#print-combo-printer'),
                menuStyle: 'min-width: 248px;max-height: 280px;',
                editable: false,
                takeFocusOnClose: true,
                cls: 'input-group-nr',
                data: [],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big',
                disabled: true,
            }).on('selected', (combo) => this.updatePrinterParams(combo.lastValue));

            this.printSpinner = new Common.UI.LoadMask({
                owner: $markup.findById('#print-spinner'),
                title: this.txtPrinterLoading,
                style: 'width: 248px;'
            });

            this.cmbDisassembleCopies = new Common.UI.ComboBox({
                el: $markup.findById('#print-combo-disassembleCopies'),
                menuStyle: 'min-width: 248px;max-height: 280px;',
                editable: false,
                takeFocusOnClose: true,
                cls: 'input-group-nr',
                data: [
                    { value: 'collated', displayValue: '1,2,3  1,2,3  1,2,3' },
                    { value: 'uncollated', displayValue: '1,1,1  2,2,2  3,3,3' },
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbDisassembleCopies.setValue('collated');

            me.openForceDialog = false;
            this.chForceOpenDialog = new Common.UI.CheckBox({
                el: $markup.findById('#checkbox-force-open-dialog'),
                labelText: this.txtOpenSysDialog,
            }).on('change', function (event) {
                me.openForceDialog = event.checked;
            });

            this.btnPrintProp = new Common.UI.Button({
                el: $markup.findById('#print-btn-print-properties')
            });
            // R7 ]

            this.cmbRange = new Common.UI.ComboBox({
                el: $markup.findById('#print-combo-range'),
                menuStyle: 'min-width: 248px;max-height: 280px;',
                editable: false,
                takeFocusOnClose: true,
                cls: 'input-group-nr',
                data: [
                    { value: Asc.PrintPagesRange.All, displayValue: this.txtAllPages },
                    { value: Asc.PrintPagesRange.Current, displayValue: this.txtCurrentPage },
                    { value: -1, displayValue: this.txtCustomPages }
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbRange.setValue(Asc.PrintPagesRange.All);

            this.inputPages = new Common.UI.InputField({
                el: $markup.findById('#print-txt-pages'),
                allowBlank: true,
                validateOnChange: true,
                validateOnBlur: false,
                maskExp: /[0-9,\-]/,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.spnCopies = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-txt-copies'),
                step: 1,
                width: 60,
                defaultUnit : '',
                value: 1,
                maxValue: 32767,
                minValue: 1,
                allowDecimal: false,
                maskExp: /[0-9]/,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.cmbSides = new Common.UI.ComboBox({
                el          : $markup.findById('#print-combo-sides'),
                menuStyle   : 'width:100%;',
                editable: false,
                takeFocusOnClose: true,
                cls         : 'input-group-nr',
                data        : [
                    { value: Asc.c_DuplexPrintSides.One, displayValue: this.txtOneSide, descValue: this.txtOneSideDesc },
                    { value: Asc.c_DuplexPrintSides.BothLong, displayValue: this.txtBothSides, descValue: this.txtBothSidesLongDesc },
                    { value: Asc.c_DuplexPrintSides.BothShort, displayValue: this.txtBothSides, descValue: this.txtBothSidesShortDesc }
                ],
                itemsTemplate: _.template([
                    '<% _.each(items, function(item) { %>',
                    '<li id="<%= item.id %>" data-value="<%- item.value %>"><a tabindex="-1" type="menuitem" style ="display: flex; flex-direction: column;">',
                    '<label><%= scope.getDisplayValue(item) %></label><label class="comment-text"><%= item.descValue %></label></a></li>',
                    '<% }); %>'
                ].join('')),
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbSides.setValue(Asc.c_DuplexPrintSides.One);

            const options = (Asc.c_systemPageSizes || []).map((pageItem, pageItemIndex) => ({
                value: pageItemIndex,
                displayValue: pageItem.description,
                caption: pageItem.key,
                size: pageItem.size,
            }));

            this.cmbPaperSize = new Common.UI.ComboBox({
                el: $markup.findById('#print-combo-pages'),
                menuStyle: 'max-height: 280px; min-width: 248px;',
                editable: false,
                takeFocusOnClose: true,
                cls: 'input-group-nr',
                data: options,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            const paperSizeOptionA4 = options.find((option) => option.caption === "A4")
            const initialPaperSize = paperSizeOptionA4?.value ?? 0;
            this.cmbPaperSize.setValue(initialPaperSize);

            this.pnlSettings = $markup.find('.flex-settings').addBack().filter('.flex-settings');
            this.pnlTable = $(this.pnlSettings.find('table')[0]);
            this.trApply = $markup.find('.fms-btn-apply');

            this.btnPrint = new Common.UI.Button({
                el: $markup.findById('#print-btn-print')
            });
            this.btnPrintPdf = new Common.UI.Button({
                el: $markup.findById('#print-btn-print-pdf')
            });

            this.btnPrevPage = new Common.UI.Button({
                parentEl: $markup.findById('#print-prev-page'),
                cls: 'btn-prev-page',
                iconCls: 'arrow',
                scaling: false,
                dataHint: '2',
                dataHintDirection: 'top'
            });

            this.btnNextPage = new Common.UI.Button({
                parentEl: $markup.findById('#print-next-page'),
                cls: 'btn-next-page',
                iconCls: 'arrow',
                scaling: false,
                dataHint: '2',
                dataHintDirection: 'top'
            });

            this.countOfPages = $markup.findById('#print-count-page');

            this.txtNumberPage = new Common.UI.InputField({
                el: $markup.findById('#print-number-page'),
                allowBlank: true,
                validateOnChange: true,
                style: 'width: 50px;',
                maskExp: /[0-9]/,
                validation: function(value) {
                    if (/(^[0-9]+$)/.test(value)) {
                        value = parseInt(value);
                        if (undefined !== value && value > 0 && value <= me.pageCount)
                            return true;
                    }

                    return me.txtPageNumInvalid;
                },
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            const pagesPerSheet = AscCommon.AscBrowser.isMacOs
                ? Common.define.pagesPerSheetMacos
                : Common.define.pagesPerSheet;
            const perSheetItems = pagesPerSheet.map((count) => ({
                value: count,
                displayValue: this.txtPagesPerSheetCount.replace(
                  '%1',
                  Common.Utils.String.plural(
                    count,
                    {'ru': ['страница', 'страницы', 'страниц'], 'en': ['page', 'pages', 'pages']}
                  )),
            }));

            this.cmbPagesPerSheet = new Common.UI.ComboBox({
                el: $markup.findById('#print-pages-per-sheet'),
                menuStyle: 'max-height: 280px; min-width: 248px;',
                editable: false,
                takeFocusOnClose: true,
                cls: 'input-group-nr',
                data: perSheetItems,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbPagesPerSheet.setValue(1);

            this.cmbPrintLayoutDirection = new Common.UI.ComboBox({
                el: $markup.findById('#print-layout-direction'),
                menuStyle: 'max-height: 280px; min-width: 248px;',
                editable: false,
                takeFocusOnClose: true,
                cls: 'input-group-nr',
                data: [
                    { value: Asc.c_PrintLayoutDirection.Horizontal, displayValue: this.txtPrintLayoutDirectionH},
                    { value: Asc.c_PrintLayoutDirection.Vertical, displayValue: this.txtPrintLayoutDirectionV},
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbPrintLayoutDirection.setValue(Asc.c_PrintLayoutDirection.Horizontal);

            this.$el = $(node).html($markup);
            this.$previewBox = $('#print-preview-box');
            this.$previewEmpty = $('#print-preview-empty');

            if (_.isUndefined(this.scroller)) {
                this.scroller = new Common.UI.Scroller({
                    el: this.pnlSettings,
                    suppressScrollX: true,
                    alwaysVisibleY: true
                });
            }

            Common.NotificationCenter.on({
                'window:resize': function() {
                    me.isVisible() && me.updateScroller();
                }
            });

            // R7 [
            $('#id-print-settings', this.el).on('keydown', this.onKeyDown.bind(this));
            // R7 ]

            this.updateMetricUnit();

            this.fireEvent('render:after', this);

            return this;
        },
        
        loadPrinters() {
            const getPrinterNames = window.AscDesktopEditor?.GetAvailablePrinterNames;

            if (!getPrinterNames) {
                return;
            }

            this._isLoadingPrinters = true;

            window["AscDesktopEditor"] && window["AscDesktopEditor"]["GetAvailablePrinterNames"] && window["AscDesktopEditor"]["GetAvailablePrinterNames"]();
            window["SetAvailablePrinterNames"] = (value) => {
                const newData = value.map(printerName => ({ value: printerName, displayValue: printerName }));
                let savedPrinter = this.getSavedPrinter();
                if (savedPrinter && !value.includes(savedPrinter)) {
                    this.removeSavedPrinter();
                    savedPrinter = null;
                }
                const hasPrinters = newData.length > 0;
                this.updatePrinterParams(savedPrinter || `${hasPrinters ? newData[0].value : ''}`);
                const defaultValue = savedPrinter || `${hasPrinters ? newData[0].value : ''}`;
                this.cmbPrinter.setData(newData);
                this.cmbPrinter.setValue(defaultValue);
                this.cmbPrinter.setDisabled(newData.length === 0);

                this._didLoadPrinters = true;
                this._isLoadingPrinters = false;

                this.printSpinner.hide();
            };
        },

        show: function() {
            Common.UI.BaseView.prototype.show.call(this,arguments);

            if (!this._didLoadPrinters && !this._isLoadingPrinters) {
                this.loadPrinters();
            }
            if (this._isLoadingPrinters) {
                this.printSpinner.show();
            }
            if (this._initSettings) {
                this.updateMetricUnit();
                this._initSettings = false;
            }
            this.updateScroller();
            this.focusFirstFormControl();
            this.fireEvent('show', this);
        },

        updateScroller: function() {
            if (this.scroller) {
                Common.UI.Menu.Manager.hideAll();
                var scrolled = this.$el.height()< this.pnlTable.height() + 25 + this.$el.find('.main-header').outerHeight(true);
                this.pnlSettings.css('overflow', scrolled ? 'hidden' : 'visible');
                this.scroller.update();
            }
        },

        setMode: function(mode) {
            this.mode = mode;
        },

        setApi: function(api) {

        },

        isVisible: function() {
            return (this.$el || $(this.el)).is(":visible");
        },

        setRange: function(value) {
            this.cmbRange.setValue(value);
        },

        getRange: function() {
            return this.cmbRange.getValue();
        },

        getCopies: function () {
            return this.spnCopies.getValue();
        },

        setCopies: function (value) {
            this.spnCopies.setValue(value);
        },

        getPaperSize: function() {
            return this.cmbPaperSize.getValue();
        },

        setPaperSize: function(width, height) {
            const item = this.findPagePreset(width, height);

            if (item) {
                this.cmbPaperSize.setValue(item);
            }
        },

        updateCountOfPages: function (count) {
            this.countOfPages.text(
                Common.Utils.String.format(this.txtOf, count)
            );
            this.pageCount = count;
        },

        updateCurrentPage: function (index) {
            this.txtNumberPage.setValue(index + 1);
        },

        // R7 [
        getSavedPrinter:function () {
            return Common.localStorage.getItem('selectedPrinter');
        },

        removeSavedPrinter: function () {
            Common.localStorage.removeItem('selectedPrinter');
        },

        getOperatingSystem: function () {
            const platform = navigator.platform.toLowerCase();

            if (platform.includes("win")) {
                return "Windows";
            } else if (platform.includes("mac")) {
                return "MacOS";
            } else if (platform.includes("linux")) {
                return "Linux";
            } else {
                return "Other";
            }
        },

        updatePrinterParams: function(Printer) {
            window["AscDesktopEditor"]["GetPrinterParams"] && window["AscDesktopEditor"]["GetPrinterParams"](Printer);

            window["SetPrinterParams"] = (value) => {
                if (this.getOperatingSystem() === "Windows" && value.dmFields) {
                    const dmPaperSize = (value.dmFields & 0x0002) !== 0;
                    const dmDuplex = (value.dmFields & 0x1000) !== 0;

                    this.cmbPaperSize.setDisabled(dmPaperSize ? false : true);
                    this.cmbSides.setDisabled(dmDuplex ? false : true);

                    if (dmDuplex) {
                        this.cmbSides.setValue(Asc.c_SystemDuplexSidesValue[value.dmDuplex]);
                    }
                }

                this.spnCopies.setDisabled(value.supportsMultipleCopies ? false : true);
                var spnCopiesTip = this.spnCopies.$el.data('bs.tooltip');
                if (value.supportsMultipleCopies) {
                    this.spnCopies.$el.removeAttr('data-toggle');
                    spnCopiesTip && spnCopiesTip.destroy();
                } else if (!spnCopiesTip) {
                    this.spnCopies.$el.attr('data-toggle', 'tooltip');
                    this.spnCopies.$el.tooltip({
                        title: this.txtCopiesDisabled,
                        placement: 'cursor',
                    });
                }
                this.cmbDisassembleCopies.setDisabled(value.supportsCollateCopies ? false : true);
            };
        },
        // R7 ]

        updateMetricUnit: function() {
            if (!this.cmbPaperSize) return;
            var store = this.cmbPaperSize.store;
            for (var i=0; i<store.length; i++) {
                var item = store.at(i),
                    size = item.get('size'),
                    pagewidth = size[0],
                    pageheight = size[1];

                item.set('displayValue', item.get('caption') + ' (' + parseFloat(Common.Utils.Metric.fnRecalcFromMM(pagewidth).toFixed(2)) + ' ' + Common.Utils.Metric.getCurrentMetricName() + ' x ' +
                    parseFloat(Common.Utils.Metric.fnRecalcFromMM(pageheight).toFixed(2)) + ' ' + Common.Utils.Metric.getCurrentMetricName() + ')');
            }
            var value = this.cmbPaperSize.getValue();
            this.cmbPaperSize.onResetItems();
            this.cmbPaperSize.setValue(value);
        },

        // R7 [
        openShortcuts: function() {
            const shortcuts = new Common.UI.Shortcuts({
                model: new Common.Models.Shortcuts(),
            });
            shortcuts.show();
        },
        // R7 ]

        // R7 [
        focusFirstFormControl: function () {
            this.cmbRange.focus();
        },

        onKeyDown: function (e) {
            if (
                e.keyCode === Common.UI.Keys.RETURN &&
                e.target.classList.contains('form-control')
            ) {
                this.trigger('print', true);
            }
        },

        findPagePreset: function (w, h) {
            const width = (w < h) ? w : h;
            const height = (w < h) ? h : w;
            const store = this.cmbPaperSize.store;
            let item = null;

            for (let i = 0; i < store.length - 1; i++) {
                const rec = store.at(i);
                const size = rec.get('size');
                const pageWidth = size[0];
                const pageHeight = size[1];

                if (Math.abs(pageWidth - width) < 0.1 && Math.abs(pageHeight - height) < 0.1) {
                    item = rec;
                    break;
                }
            }

            return item ? item.get('value') : undefined;
        },
        // R7 ]

        // R7 [
        txtShortcuts: 'Shortcuts',
        strShortcuts: 'Shortcuts',
        txtPrinter: 'Printer',
        txtPrinterLoading: 'Loading printers...',
        txtDisassembleCopies: "Disassemble into copies",
        txtOpenSysDialog: 'Open system dialog',
        txtCopiesDisabled: 'The driver of the selected device does not support printing multiple copies',
        // R7 ]
        txtPrint: 'Print',
        txtPrintPdf: 'Print to PDF',
        txtPrintRange: 'Print range',
        txtCurrentPage: 'Current slide',
        txtAllPages: 'All slides',
        txtCustomPages: 'Custom print',
        txtPage: 'Slide',
        txtOf: 'of {0}',
        txtPageNumInvalid: 'Slide number invalid',
        txtEmptyTable: 'There is nothing to print because the presentation is empty',
        txtPages: 'Slides',
        txtPaperSize: 'Paper size',
        txtCopies: 'Copies',
        txtPrintSides: 'Print sides',
        txtOneSide: 'Print one sided',
        txtOneSideDesc: 'Only print on one side of the page',
        txtBothSides: 'Print on both sides',
        txtBothSidesLongDesc: 'Flip pages on long edge',
        txtBothSidesShortDesc: 'Flip pages on short edge',
        txtPagesPerSheet: 'Pages per sheet',
        txtPagesPerSheetCount: '%1 per sheet',
        txtPrintLayoutDirection: 'Layout Direction',
        txtPrintLayoutDirectionH: 'Horizontal',
        txtPrintLayoutDirectionV: 'Vertical',

    }, PE.Views.PrintWithPreview || {}));
});
