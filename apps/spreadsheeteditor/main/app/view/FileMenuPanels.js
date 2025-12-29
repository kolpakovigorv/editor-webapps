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
define([
    'text!spreadsheeteditor/main/app/template/TemplatesPanel.template',
    'common/main/lib/view/CustomListsDialog',
    'common/main/lib/view/DocumentAccessDialog',
    'common/main/lib/view/AutoCorrectDialog',
    'common/main/lib/component/CustomIcon'
], function (templatesPanel, CustomListsDialog) {
    'use strict';

    !SSE.Views.FileMenuPanels && (SSE.Views.FileMenuPanels = {});

    SSE.Views.FileMenuPanels.ViewSaveAs = Common.UI.BaseView.extend({
        el: '#panel-saveas',
        menu: undefined,

        formats: [[
            {name: 'XLSX', imgCls: 'xlsx', type: Asc.c_oAscFileType.XLSX},
            {name: 'ODS',  imgCls: 'ods',  type: Asc.c_oAscFileType.ODS},
            {name: 'CSV',  imgCls: 'csv',  type: Asc.c_oAscFileType.CSV},
            {name: 'PDF',  imgCls: 'pdf',  type: Asc.c_oAscFileType.PDF}
        ],[
            {name: 'XLTX', imgCls: 'xltx', type: Asc.c_oAscFileType.XLTX},
            {name: 'OTS',  imgCls: 'ots',  type: Asc.c_oAscFileType.OTS},
            {name: 'XLSM', imgCls: 'xlsm',  type: Asc.c_oAscFileType.XLSM},
            {name: 'PDFA', imgCls: 'pdfa', type: Asc.c_oAscFileType.PDFA}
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
                            '<% if (item.type!==Asc.c_oAscFileType.XLSM || fileType=="xlsm") { %>',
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
                fileType: (this.fileType || 'xlsx').toLowerCase(),
                header: /*this.textDownloadAs*/ Common.Locale.get('btnDownloadCaption', {name:'SSE.Views.FileMenu', default:this.textDownloadAs})}));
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

    SSE.Views.FileMenuPanels.ViewSaveCopy = Common.UI.BaseView.extend({
        el: '#panel-savecopy',
        menu: undefined,

        formats: [[
            {name: 'XLSX', imgCls: 'xlsx', type: Asc.c_oAscFileType.XLSX, ext: '.xlsx'},
            {name: 'ODS',  imgCls: 'ods',  type: Asc.c_oAscFileType.ODS, ext: '.ods'},
            {name: 'CSV',  imgCls: 'csv',  type: Asc.c_oAscFileType.CSV, ext: '.csv'},
            {name: 'PDF',  imgCls: 'pdf',  type: Asc.c_oAscFileType.PDF, ext: '.pdf'}
        ],[
            {name: 'XLTX', imgCls: 'xltx', type: Asc.c_oAscFileType.XLTX, ext: '.xltx'},
            {name: 'OTS',  imgCls: 'ots',  type: Asc.c_oAscFileType.OTS, ext: '.ots'},
            {name: 'XLSM', imgCls: 'xlsm',  type: Asc.c_oAscFileType.XLSM, ext: '.xlsm'},
            {name: 'PDFA', imgCls: 'pdfa', type: Asc.c_oAscFileType.PDFA, ext: '.pdf'}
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
                            '<% if (item.type!==Asc.c_oAscFileType.XLSM || fileType=="xlsm") { %>',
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
                fileType: (this.fileType || 'xlsx').toLowerCase(),
                header: /*this.textSaveCopyAs*/ Common.Locale.get('btnSaveCopyAsCaption', {name:'SSE.Views.FileMenu', default:this.textSaveCopyAs})}));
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

    SSE.Views.FileMenuPanels.MainSettingsGeneral = Common.UI.BaseView.extend(_.extend({
        el: '#panel-settings',
        menu: undefined,
        autoCloseDuration: 5000,

        template: _.template([
        '<div class="flex-settings">',
            '<div class="header"><%= scope.txtAdvancedSettings %></div>',
            '<table class="main"><tbody>',
                '<tr class="editsave">',
                    '<td class="group-name top" colspan="2"><label><%= scope.txtEditingSaving %></label></td>',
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
                    '<td colspan = "2"><span id="fms-chb-autosave"></span></td>',
                '</tr>',
                '<tr class="forcesave">',
                    '<td colspan="2"><span id="fms-chb-forcesave"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan = "2"><div id="fms-chb-paste-settings"></div></td>',
                '</tr>',
                '<tr class ="editsave divider-group"></tr>',
                '<tr class="collaboration" >',
                    '<td class="group-name" colspan="2"><label><%= scope.txtCollaboration %></label></td>',
                '</tr>',
                '<tr class="coauth changes">',
                    '<td class="subgroup-name" colspan="2"><label><%= scope.strCoAuthMode %></label></td>',
                '</tr>',
                '<tr class="coauth changes">',
                    '<td colspan="2"><div style="display: flex;">',
                        '<div id="fms-rb-coauth-mode-fast"></div>',
                        '<span style ="display: flex; flex-direction: column;"><label><%= scope.strFast %></label>',
                        '<label class="comment-text"><%= scope.txtFastTip %></label></span>',
                    '</div></td>',
                '</tr>',
                '<tr class="coauth changes">',
                    '<td colspan="2"><div style="display: flex; ">',
                        '<div id="fms-rb-coauth-mode-strict"></div>',
                        '<span style ="display: flex; flex-direction: column;"><label><%= scope.strStrict %></label>',
                        '<label class="comment-text"><%= scope.txtStrictTip %></label></span>',
                    '</div></td>',
                '</div></tr>',
                '<tr class ="divider coauth changes"></tr>',
                '<tr class="live-viewer">',
                    '<td colspan="2"><div id="fms-chb-live-viewer"></div></td>',
                '</tr>',
                '<tr class="divider live-viewer"></tr>',
                '<tr class="comments">',
                    '<td colspan="2"><div id="fms-chb-live-comment"></div></td>',
                '</tr>',
                '<tr class="comments">',
                    '<td colspan="2"><div id="fms-chb-resolved-comment"></div></td>',
                '</tr>',
                '<tr class ="collaboration divider-group"></tr>',
                '<tr >',
                    '<td class="group-name" colspan="2"><label><%= scope.txtWorkspace %></label></td>',
                '</tr>',
                '<tr>',
                    //'<td class="left"><label><%= scope.textRefStyle %></label></td>',
                    '<td colspan="2"><div id="fms-chb-r1c1-style"></div></td>',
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
                '<tr>',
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
                    '<td>',
                        '<div><div id="fms-cmb-macros"></div>',
                    '</td>',
                '</tr>',
                '<tr class ="divider-group"></tr>',
                '<tr>',
                    '<td class="group-name" colspan="2"><label><%= scope.strRegSettings %></label></td>',
                '</tr>',
                '<tr class="">',
                    '<td><label><%= scope.strFuncLocale %></label></td>',
                    '<td>',
                        '<div><div id="fms-cmb-func-locale"></div>',
                        '<label id="fms-lbl-func-locale"><%= scope.strFuncLocaleEx %></label></div></td>',
                '</tr>',
                '<tr>',
                    '<td><label><%= scope.txtRegion %></label></td>',
                    '<td>',
                        '<div><div id="fms-cmb-reg-settings"></div>',
                        '<label id="fms-lbl-reg-settings"></label></div></td>',
                '</tr>',
                '<tr>',
                    '<td colspan="2"><div id="fms-chb-separator-settings"></div></td>',
                '</tr>',
                '<tr>',
                    '<td><label class = "label-separator"><%= scope.strDecimalSeparator %></label></td>',
                    '<td><div id="fms-decimal-separator"></div></td>',
                '</tr>',
                '<tr>',
                    '<td><label class = "label-separator"><%= scope.strThousandsSeparator %></label></td>',
                    '<td><div id="fms-thousands-separator"></div></td>',
                '</tr>',
                '<tr class ="divider-group"></tr>',
                '<tr class="edit">',
                    '<td colspan="2" class="group-name"><label><%= scope.txtProofing %></label></td>',
                '</tr>',
                '<tr class="spellcheck">',
                    '<td><label><%= scope.strDictionaryLanguage %></label></td>',
                    '<td><span id="fms-cmb-dictionary-language"></span></td>',
                '</tr>',
                '<tr class="spellcheck">',
                    '<td colspan="2"><span id="fms-chb-ignore-uppercase-words"></span></td>',
                '</tr>',
                '<tr class="spellcheck">',
                    '<td colspan="2"><span id="fms-chb-ignore-numbers-words"></span></td>',
                '</tr>',
                '<tr  class="edit">',
                    '<td colspan="2"><button type="button" class="btn btn-text-default" id="fms-btn-auto-correct" style="width:auto; display: inline-block;padding-right: 10px;padding-left: 10px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtAutoCorrect %></button></div></td>',
                '</tr>',
                '<tr class ="edit divider-group"></tr>',
                '<tr class="edit">',
                    '<td colspan="2" class="group-name"><label><%= scope.txtBookCalculating %></label></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><span id="fms-chb-calc-mode-auto"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><span id="fms-chb-calc-mode-auto-no-table"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><span id="fms-chb-calc-mode-manual""></span></td>',
                '</tr>',
                '<tr class ="edit divider-group"></tr>',
                '<tr class="edit">',
                    '<td colspan="2" class="group-name"><label><%= scope.txtCalculating %></label></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><span id="fms-chb-date-1904"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td colspan="2"><span id="fms-chb-iterative-calc"></span></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td><label><%= scope.strMaxIterations %></label></td>',
                    '<td><div id="fms-max-iterations"></div></td>',
                '</tr>',
                '<tr class="edit">',
                    '<td><label><%= scope.strMaxChange %></label></td>',
                    '<td><div id="fms-max-change"></div></td>',
                '</tr>',
                '<tr class ="edit divider-group"></tr>',
                // R7 [
                '<tr class="r7-shortcuts-fms">',
                    '<td colspan="2" class="group-name top"><label><%= scope.txtShortcuts %></label></td>',
                '</tr>',
                '<tr class="r7-shortcuts-fms">',
                    '<td colspan="2"><button type="button" class="btn btn-text-default" id="fms-btn-r7-shortcuts" style="width:auto; display: inline-block;padding-right: 10px;padding-left: 10px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium"><%= scope.strShortcuts %></button></div></td>',
                '</tr>',
                '<tr class="r7-shortcuts-fms">',
                    '<td colspan="2" class="group-name top"><label>',
                        Common.Locale.translate('Custom Lists'),
                    '</label></td>',
                '</tr>',
                '<tr class="r7-shortcuts-fms">',
                    '<td colspan="2"><button type="button" class="btn btn-text-default btn-fit" id="fms-custom-lists">',
                        Common.Locale.translate('Custom lists'),
                    '</button></td>',
                '</tr>',
                '<tr class="r7-shortcuts-fms divider-group"></tr>',
                // R7 ]
                 '<tr class="fms-btn-apply">',
                    '<td style="padding-top:15px; padding-bottom: 15px;"><button class="btn normal dlg-btn primary" data-hint="3" data-hint-direction="bottom" data-hint-offset="big"><%= scope.okButtonText %></button></td>',
                    '<td></td>',
                '</tr>',
            '</tbody></table>',
        '</div>',
        '<div class="fms-flex-apply hidden">',
            '<table class="main" style="margin: 10px 18px; width: 100%"><tbody>',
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


            this.chLiveComment = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-live-comment'),
                labelText: this.strShowComments,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('change', function(field, newValue, oldValue, eOpts){
                me.chResolvedComment.setDisabled(field.getValue()!=='checked');
            });

            this.chResolvedComment = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-resolved-comment'),
                labelText: this.strShowResolvedComments,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.chR1C1Style = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-r1c1-style'),
                labelText: this.strReferenceStyle,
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
            /** coauthoring end **/

            this.chLiveViewer = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-live-viewer'),
                labelText: this.strShowOthersChanges,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.cmbZoom = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-zoom'),
                style       : 'width: 160px;',
                editable    : false,
                menuCls     : 'menu-aligned',
                cls         : 'input-group-nr',
                menuStyle   : 'min-width:100%; max-height: 157px;',
                data        : [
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
                dataHint    : '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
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
                cls         : 'input-group-nr',
                menuStyle   : 'min-width:100%;',
                itemsTemplate: itemsTemplate,
                data        : [
                    { value: Asc.c_oAscFontRenderingModeType.hintingAndSubpixeling, displayValue: this.txtWin },
                    { value: Asc.c_oAscFontRenderingModeType.noHinting, displayValue: this.txtMac },
                    { value: Asc.c_oAscFontRenderingModeType.hinting, displayValue: this.txtNative },
                    { value: 'custom', displayValue: this.txtCacheMode }
                ],
                dataHint    : '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbFontRender.on('selected', _.bind(this.onFontRenderSelected, this));

            this.chAutosave = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-autosave'),
                labelText: this.textAutoSave,
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('change', function(field, newValue, oldValue, eOpts){
                if (field.getValue()!=='checked' && me.rbCoAuthModeFast.getValue()) {
                    me.rbCoAuthModeStrict.setValue(true);
                }
            });

            this.chForcesave = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-forcesave'),
                labelText: this.textForceSave,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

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
                dataHint    : '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            var formula_arr = [];
            SSE.Collections.formulasLangs.forEach(function(item){
                var str = item.replace(/[\-_]/, '');
                str = str.charAt(0).toUpperCase() + str.substring(1, str.length);
                formula_arr.push({value: item, displayValue: me['txt' + str + 'lang'] || me['txt' + str], exampleValue: me['txtExample' + str] || me.txtExampleEn});
            });
            formula_arr.sort(function(a, b){
                if (a.displayValue < b.displayValue) return -1;
                if (a.displayValue > b.displayValue) return 1;
                return 0;
            });

            this.cmbFuncLocale = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-func-locale'),
                style       : 'width: 200px;',
                menuStyle   : 'min-width:100%; max-height: 185px;',
                editable    : false,
                menuCls     : 'menu-aligned',
                cls         : 'input-group-nr',
                data        : formula_arr,
                dataHint    : '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            }).on('selected', function(combo, record) {
                me.updateFuncExample(record.exampleValue);
            });

            var regdata = [{ value: 0x042C }, { value: 0x0402 }, { value: 0x0405 }, { value: 0x0406 }, { value: 0x0C07 }, { value: 0x0407 },  {value: 0x0807}, { value: 0x0408 }, { value: 0x0C09 }, { value: 0x0809 }, { value: 0x0409 }, { value: 0x0C0A }, { value: 0x080A },
                            { value: 0x040B }, { value: 0x040C }, { value: 0x100C }, { value: 0x0410 }, { value: 0x0810 }, { value: 0x0411 }, { value: 0x0412 }, { value: 0x0426 }, { value: 0x040E }, { value: 0x0413 }, { value: 0x0415 }, { value: 0x0416 },
                            { value: 0x0816 }, { value: 0x0419 }, { value: 0x041B }, { value: 0x0424 }, { value: 0x081D }, { value: 0x041D }, { value: 0x041F }, { value: 0x0422 }, { value: 0x042A }, { value: 0x0804 }, { value: 0x0404 }];
            regdata.forEach(function(item) {
                var langinfo = Common.util.LanguageInfo.getLocalLanguageName(item.value);
                item.displayValue = langinfo[1];
                item.langName = langinfo[0];
            });

            this.cmbRegSettings = new Common.UI.ComboBox({
                el          : $markup.findById('#fms-cmb-reg-settings'),
                style       : 'width: 200px;',
                menuStyle   : 'min-width:100%; max-height: 185px;',
                menuCls     : 'menu-aligned',
                editable    : false,
                cls         : 'input-group-nr',
                data        : regdata,
                template: _.template([
                    '<span class="input-group combobox <%= cls %> combo-langs" id="<%= id %>" style="<%= style %>">',
                    '<input type="text" class="form-control" style="padding-left: 25px !important;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big">',
                    '<span class="icon input-icon lang-flag"></span>',
                        '<button type="button" class="btn btn-default dropdown-toggle" data-toggle="dropdown">',
                            '<span class="caret" />',
                        '</button>',
                        '<ul class="dropdown-menu <%= menuCls %>" style="<%= menuStyle %>" role="menu">',
                            '<% _.each(items, function(item) { %>',
                                '<li id="<%= item.id %>" data-value="<%= item.value %>">',
                                    '<a tabindex="-1" type="menuitem" style="padding-left: 26px !important;">',
                                        '<i class="icon lang-flag <%= item.langName %>" style="position: absolute;margin-left:-21px;"></i>',
                                        '<%= scope.getDisplayValue(item) %>',
                                    '</a>',
                                '</li>',
                            '<% }); %>',
                        '</ul>',
                    '</span>'].join(''))
            }).on('selected', function(combo, record) {
                me.updateRegionalExample(record.value);
                var isBaseSettings = me.chSeparator.getValue();
                if (isBaseSettings === 'checked') {
                    me.inputDecimalSeparator.setValue(me.api.asc_getDecimalSeparator(record.value), true);
                    me.inputThousandsSeparator.setValue(me.api.asc_getGroupSeparator(record.value), true);
                }
            });
            if (this.cmbRegSettings.scroller) this.cmbRegSettings.scroller.update({alwaysVisibleY: true});

            this.chSeparator = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-separator-settings'),
                labelText: this.strUseSeparatorsBasedOnRegionalSettings,
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            }).on('change', _.bind(function(field, newValue, oldValue, eOpts){
                var checked = field.getValue() === 'checked';
                if (checked) {
                    var lang = this.cmbRegSettings.getValue(),
                        decimal = this.api.asc_getDecimalSeparator(_.isNumber(lang) ? lang : undefined),
                        group = this.api.asc_getGroupSeparator(_.isNumber(lang) ? lang : undefined);
                    this.inputDecimalSeparator.setValue(decimal);
                    this.inputThousandsSeparator.setValue(group);
                }
                this.inputDecimalSeparator.setDisabled(checked);
                this.inputThousandsSeparator.setDisabled(checked);
                if (checked) {
                    this.$el.find('.label-separator').addClass('disabled');
                } else {
                    this.$el.find('.label-separator').removeClass('disabled');
                }
            }, this));

            var keyDown = function(event){
                var key = event.key,
                    value = event.target.value;
                if (key !== 'ArrowLeft' && key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'ArrowRight' &&
                    key !== 'Home' && key !== 'End' && key !== 'Backspace' && key !== 'Delete' && value.length > 0 &&
                    event.target.selectionEnd - event.target.selectionStart === 0) {
                    event.preventDefault();
                }
            };

            this.inputDecimalSeparator = new Common.UI.InputField({
                el: $markup.findById('#fms-decimal-separator'),
                style: 'width: 35px;',
                validateOnBlur: false,
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            var $decimalSeparatorInput = this.inputDecimalSeparator.$el.find('input');
            $decimalSeparatorInput.on('keydown', keyDown);

            this.inputThousandsSeparator = new Common.UI.InputField({
                el: $markup.findById('#fms-thousands-separator'),
                style: 'width: 35px;',
                validateOnBlur: false,
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            var $thousandsSeparatorInput = this.inputThousandsSeparator.$el.find('input');
            $thousandsSeparatorInput.on('keydown', keyDown);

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

                dataHint    : '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.chPaste = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-paste-settings'),
                labelText: this.strPasteButton,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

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

            this.cmbDictionaryLanguage = new Common.UI.ComboBox({
                el:  $markup.findById('#fms-cmb-dictionary-language'),
                cls: 'input-group-nr',
                style: 'width: 200px;',
                editable: false,
                menuCls     : 'menu-aligned',
                menuStyle: 'min-width: 100%; max-height: 209px;',
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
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

            this.radioAutoCalcMode = new Common.UI.RadioBox({
                el: $markup.findById('#fms-chb-calc-mode-auto'),
                labelText: this.strAutoCalcMode,
                name: 'asc-radio-calc-mode'
            });

            this.radioAutoNoTableCalcMode = new Common.UI.RadioBox({
                el: $markup.findById('#fms-chb-calc-mode-auto-no-table'),
                labelText: this.strAutoNoTableCalcMode,
                name: 'asc-radio-calc-mode'
            });

            this.radioManualCalcMode = new Common.UI.RadioBox({
                el: $markup.findById('#fms-chb-calc-mode-manual'),
                labelText: this.strManualCalcMode,
                name: 'asc-radio-calc-mode'
            });

            this.chDateSystem = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-date-1904'),
                labelText: this.strDateFormat1904,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.btnAutoCorrect = new Common.UI.Button({
                el: $markup.findById('#fms-btn-auto-correct')
            });
            this.btnAutoCorrect.on('click', _.bind(this.autoCorrect, this));

            this.spinnerMaxIterations = new Common.UI.MetricSpinner({
                el: $markup.findById('#fms-max-iterations'),
                step: 1,
                width: 60,
                defaultUnit : '',
                value: 100,
                maxValue: 32767,
                minValue: 1,
                allowDecimal: false,
                maskExp: /[0-9]/,
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });
            
            this.checkboxIterative = new Common.UI.CheckBox({
                el: $markup.findById('#fms-chb-iterative-calc'),
                labelText: this.strEnableIterative,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.inputMaxChange = new Common.UI.InputField({
                el: $markup.findById('#fms-max-change'),
                style: 'width: 60px;',
                validateOnBlur: false,
                maskExp:  /[0-9,\.]/,
                dataHint    : '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small',
                validation: function(value) {
                    return !_.isEmpty(value) && (!/^(\d*(\.|,)?\d+)$|^(\d+(\.|,)?\d*)$/.test(value) || isNaN(Common.Utils.String.parseFloat(value))) ? me.txtErrorNumber : true;
                }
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

            this.btnCustomLists = new Common.UI.Button({ el: $markup.findById('#fms-custom-lists') });
            this.btnCustomLists.on('click', this.onCustomListsClick.bind(this));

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

        isVisible: function() {
            return (this.$el || $(this.el)).is(":visible");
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

             var fast_coauth = Common.Utils.InternalSettings.get("sse-settings-coauthmode");

            $('tr.editsave', this.el)[mode.isEdit || mode.canForcesave ? 'show' : 'hide']();
            $('tr.collaboration', this.el)[mode.canCoAuthoring ? 'show' : 'hide']();
            $('tr.edit', this.el)[mode.isEdit ? 'show' : 'hide']();
            $('tr.autosave', this.el)[mode.isEdit && (mode.canChangeCoAuthoring || !fast_coauth) ? 'show' : 'hide']();
            if (this.mode.isDesktopApp && this.mode.isOffline) {
                this.chAutosave.setCaption(this.textAutoRecover);
            }
            $('tr.forcesave', this.el)[mode.canForcesave ? 'show' : 'hide']();
            $('tr.comments', this.el)[mode.canCoAuthoring ? 'show' : 'hide']();
            $('tr.coauth.changes', this.el)[mode.isEdit && !mode.isOffline && mode.canCoAuthoring && mode.canChangeCoAuthoring ? 'show' : 'hide']();
            $('tr.live-viewer', this.el)[mode.canLiveView && !mode.isOffline && mode.canChangeCoAuthoring ? 'show' : 'hide']();
            $('tr.macros', this.el)[(mode.customization && mode.customization.macros===false) ? 'hide' : 'show']();
            $('tr.quick-print', this.el)[mode.canQuickPrint && !(mode.customization && mode.customization.compactHeader && mode.isEdit) ? 'show' : 'hide']();

            if ( !Common.UI.Themes.available() ) {
                $('tr.themes, tr.themes + tr.divider', this.el).hide();
            }
            $('tr.spellcheck', this.el)[Common.UI.FeaturesManager.canChange('spellcheck') && mode.isEdit ? 'show' : 'hide']();
            $('tr.ui-rtl', this.el)[mode.uiRtl ? 'show' : 'hide']();
            // R7 [
            $('tr.r7-shortcuts-fms', this.el)[mode.isEdit && this.mode.isDesktopApp && mode.isOffline ? 'show' : 'hide']()
            // R7 ]
        },

        setApi: function(api) {
            this.api = api;
        },

        updateSettings: function() {
            var value = Common.Utils.InternalSettings.get("sse-settings-zoom");
            value = (value!==null) ? parseInt(value) : (this.mode.customization && this.mode.customization.zoom ? parseInt(this.mode.customization.zoom) : 100);
            var item = this.cmbZoom.store.findWhere({value: value});
            this.cmbZoom.setValue(item ? parseInt(item.get('value')) : (value>0 ? value+'%' : 100));
            this.chUseAltKey.setValue(Common.Utils.InternalSettings.get("sse-settings-show-alt-hints"));

            /** coauthoring begin **/
            this.chLiveComment.setValue(Common.Utils.InternalSettings.get("sse-settings-livecomment"));
            this.chResolvedComment.setValue(Common.Utils.InternalSettings.get("sse-settings-resolvedcomment"));
            this.chR1C1Style.setValue(Common.Utils.InternalSettings.get("sse-settings-r1c1"));

            var fast_coauth = Common.Utils.InternalSettings.get("sse-settings-coauthmode");
            this.rbCoAuthModeFast.setValue(fast_coauth);
            this.rbCoAuthModeStrict.setValue(!fast_coauth);
            /** coauthoring end **/
            this.chLiveViewer.setValue(Common.Utils.InternalSettings.get("sse-settings-coauthmode"));

            value = Common.Utils.InternalSettings.get("sse-settings-fontrender");
            item = this.cmbFontRender.store.findWhere({value: parseInt(value)});
            this.cmbFontRender.setValue(item ? item.get('value') : Asc.c_oAscFontRenderingModeType.hintingAndSubpixeling);
            this._fontRender = this.cmbFontRender.getValue();

            value = Common.Utils.InternalSettings.get("sse-settings-cachemode");
            item = this.cmbFontRender.store.findWhere({value: 'custom'});
            item && value && item.set('checked', !!value);
            item && value && this.cmbFontRender.cmpEl.find('#' + item.get('id') + ' a').addClass('checked');

            value = Common.Utils.InternalSettings.get("sse-settings-unit");
            item = this.cmbUnit.store.findWhere({value: value});
            this.cmbUnit.setValue(item ? parseInt(item.get('value')) : Common.Utils.Metric.getDefaultMetric());
            this._oldUnits = this.cmbUnit.getValue();

            value = Common.Utils.InternalSettings.get("sse-settings-autosave");
            this.chAutosave.setValue(value == 1);

            if (this.mode.canForcesave) {
                this.chForcesave.setValue(Common.Utils.InternalSettings.get("sse-settings-forcesave"));
            }

            value = Common.Utils.InternalSettings.get("sse-settings-func-locale");
            item = this.cmbFuncLocale.store.findWhere({value: value});
            if (!item && value)
                item = this.cmbFuncLocale.store.findWhere({value: value.split(/[\-\_]/)[0]});
            this.cmbFuncLocale.setValue(item ? item.get('value') : 'en');
            this.updateFuncExample(item ? item.get('exampleValue') : this.txtExampleEn);

            value = this.api.asc_getLocale();
            if (value) {
                item = this.cmbRegSettings.store.findWhere({value: value});
                this.cmbRegSettings.setValue(item ? item.get('value') : Common.util.LanguageInfo.getLocalLanguageName(value)[1]);
                item && (value = this.cmbRegSettings.getValue());
            } else {
                value = this.mode.lang ? parseInt(Common.util.LanguageInfo.getLocalLanguageCode(this.mode.lang)) : 0x0409;
                this.cmbRegSettings.setValue(Common.util.LanguageInfo.getLocalLanguageName(value)[1]);
            }
            this.updateRegionalExample(value);

            var isBaseSettings = Common.Utils.InternalSettings.get("sse-settings-use-base-separator");
            this.chSeparator.setValue(isBaseSettings, true);
            var decimal,
                group;
            if (!isBaseSettings) {
                decimal = Common.Utils.InternalSettings.get("sse-settings-decimal-separator") || this.api.asc_getDecimalSeparator();
                group = Common.Utils.InternalSettings.get("sse-settings-group-separator") || this.api.asc_getGroupSeparator();
            } else {
                var lang = this.cmbRegSettings.getValue();
                decimal = this.api.asc_getDecimalSeparator(_.isNumber(lang) ? lang : undefined);
                group = this.api.asc_getGroupSeparator(_.isNumber(lang) ? lang : undefined);
            }
            this.inputDecimalSeparator.setValue(decimal);
            this.inputThousandsSeparator.setValue(group);
            this.inputDecimalSeparator.setDisabled(isBaseSettings);
            this.inputThousandsSeparator.setDisabled(isBaseSettings);
            if (isBaseSettings) {
                this.$el.find('.label-separator').addClass('disabled');
            } else {
                this.$el.find('.label-separator').removeClass('disabled');
            }

            item = this.cmbMacros.store.findWhere({value: Common.Utils.InternalSettings.get("sse-macros-mode")});
            this.cmbMacros.setValue(item ? item.get('value') : 0);

            this.chPaste.setValue(Common.Utils.InternalSettings.get("sse-settings-paste-button"));
            this.chRTL.setValue(Common.localStorage.getBool("ui-rtl"));
            this.chQuickPrint.setValue(Common.Utils.InternalSettings.get("sse-settings-quick-print-button"));
            // R7 [
            value = this.api.asc_GetCalcSettings();
            if (value) {
                this.checkboxIterative.setValue(!!value.asc_getIterativeCalc());
                this.spinnerMaxIterations.setValue(value.asc_getMaxIterations());
                this.inputMaxChange.setValue(value.asc_getMaxChange());
                const nCalcMode = value.asc_getCalcMode();
                this.radioAutoCalcMode.setValue(nCalcMode === Asc.c_oAscCalcMode.auto);
                this.radioAutoNoTableCalcMode.setValue(nCalcMode === Asc.c_oAscCalcMode.autoNoTable);
                this.radioManualCalcMode.setValue(nCalcMode === Asc.c_oAscCalcMode.manual);
            }
            this.chPeriodicSave && this.chPeriodicSave.setValue(this.api['asc_R7GetIsPeriodicAutosave']());
            this.inputPeriodicSave && this.inputPeriodicSave.setValue(this.api.asc_R7GetPeriodicAutosaveMinutes());
            this.chPrint.setValue(Common.Utils.InternalSettings.get("sse-settings-print-button"));
            this.chSave.setValue(Common.Utils.InternalSettings.get("sse-settings-save-button"));
            this.chUndo.setValue(Common.Utils.InternalSettings.get("sse-settings-undo-button"));
            this.chRedo.setValue(Common.Utils.InternalSettings.get("sse-settings-redo-button"));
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

            if (Common.UI.FeaturesManager.canChange('spellcheck') && this.mode.isEdit) {

                var arrLang = SSE.getController('Spellcheck').loadLanguages(),
                    defaultShortName = "en-US",
                    allLangs = arrLang[0],
                    langs = arrLang[1],
                    change = arrLang[2];
                var sessionValue = Common.Utils.InternalSettings.get("sse-spellcheck-locale"),
                    value;
                if (sessionValue)
                    value = parseInt(sessionValue);
                else
                    value = this.mode.lang ? parseInt(Common.util.LanguageInfo.getLocalLanguageCode(this.mode.lang)) : 0x0409;
                if (langs && langs.length > 0) {
                    if (this.cmbDictionaryLanguage.store.length === 0 || change) {
                        this.cmbDictionaryLanguage.setData(langs);
                    }
                    var item = this.cmbDictionaryLanguage.store.findWhere({value: value});
                    if (!item && allLangs[value]) {
                        value = allLangs[value][0].split(/[\-\_]/)[0];
                        item = this.cmbDictionaryLanguage.store.find(function (model) {
                            return model.get('shortName').indexOf(value) == 0;
                        });
                        if(!item)
                            item = this.cmbDictionaryLanguage.store.findWhere({shortName: defaultShortName})
                    }
                    this.cmbDictionaryLanguage.setValue(item ? item.get('value') : langs[0].value);
                    value = this.cmbDictionaryLanguage.getValue();
                    if (value !== parseInt(sessionValue)) {
                        Common.Utils.InternalSettings.set("sse-spellcheck-locale", value);
                    }
                } else {
                    this.cmbDictionaryLanguage.setValue(Common.util.LanguageInfo.getLocalLanguageName(value)[1]);
                    this.cmbDictionaryLanguage.setDisabled(true);
                }

                this.chIgnoreUppercase.setValue(Common.Utils.InternalSettings.get("sse-spellcheck-ignore-uppercase-words"));
                this.chIgnoreNumbers.setValue(Common.Utils.InternalSettings.get("sse-spellcheck-ignore-numbers-words"));
                this.chDateSystem.setValue(this.api.asc_getDate1904());
            }
        },

        showAlert: function (config, autoCloseTime) {
            const alertBox = Common.UI.alert(config);
            if (typeof autoCloseTime === 'number' && autoCloseTime > 0 && isFinite(autoCloseTime)) {
                setTimeout(() => alertBox.close(), autoCloseTime);
            }
        },

        isValid: function() {
            if (this.mode.isEdit) {
                if (this.inputMaxChange.checkValidate() !== true) {
                    this.inputMaxChange.focus();
                    return;
                }
            }
            return true;
        },


        applySettings: function() {
            try {
                if (!this.isValid()) {
                    return;
                }
                Common.UI.Themes.setTheme(this.cmbTheme.getValue());
                Common.localStorage.setItem("sse-settings-show-alt-hints", this.chUseAltKey.isChecked() ? 1 : 0);
                Common.Utils.InternalSettings.set("sse-settings-show-alt-hints", Common.localStorage.getBool("sse-settings-show-alt-hints"));
                Common.localStorage.setItem("sse-settings-zoom", this.cmbZoom.getValue());
                Common.Utils.InternalSettings.set("sse-settings-zoom", Common.localStorage.getItem("sse-settings-zoom"));
                /** coauthoring begin **/
                Common.localStorage.setItem("sse-settings-livecomment", this.chLiveComment.isChecked() ? 1 : 0);
                Common.localStorage.setItem("sse-settings-resolvedcomment", this.chResolvedComment.isChecked() ? 1 : 0);
                if (this.mode.isEdit && !this.mode.isOffline && this.mode.canCoAuthoring && this.mode.canChangeCoAuthoring)
                    Common.localStorage.setItem("sse-settings-coauthmode", this.rbCoAuthModeFast.getValue()? 1 : 0);
                else if (this.mode.canLiveView && !this.mode.isOffline && this.mode.canChangeCoAuthoring) { // viewer
                    Common.localStorage.setItem("sse-settings-view-coauthmode", this.chLiveViewer.isChecked() ? 1 : 0);
                }
                /** coauthoring end **/
                Common.localStorage.setItem("sse-settings-r1c1", this.chR1C1Style.isChecked() ? 1 : 0);
                Common.localStorage.setItem("sse-settings-fontrender", this.cmbFontRender.getValue());
                var item = this.cmbFontRender.store.findWhere({value: 'custom'});
                Common.localStorage.setItem("sse-settings-cachemode", item && !item.get('checked') ? 0 : 1);
                Common.localStorage.setItem("sse-settings-unit", this.cmbUnit.getValue());
                if (this.mode.isEdit && (this.mode.canChangeCoAuthoring || !Common.Utils.InternalSettings.get("sse-settings-coauthmode")))
                    Common.localStorage.setItem("sse-settings-autosave", this.chAutosave.isChecked() ? 1 : 0);
                if (this.mode.canForcesave)
                    Common.localStorage.setItem("sse-settings-forcesave", this.chForcesave.isChecked() ? 1 : 0);
                Common.localStorage.setItem("sse-settings-func-locale", this.cmbFuncLocale.getValue());
                if (this.cmbRegSettings.getSelectedRecord())
                    Common.localStorage.setItem("sse-settings-reg-settings", this.cmbRegSettings.getValue());

                var value,
                    isChecked = this.chSeparator.isChecked();
                if (!isChecked) {
                    value = this.inputDecimalSeparator.getValue();
                    if (value.length > 0) {
                        Common.localStorage.setItem("sse-settings-decimal-separator", value);
                        Common.Utils.InternalSettings.set("sse-settings-decimal-separator", value);
                    }
                    value = this.inputThousandsSeparator.getValue();
                    if (value.length > 0) {
                        Common.localStorage.setItem("sse-settings-group-separator", value);
                        Common.Utils.InternalSettings.set("sse-settings-group-separator", value);
                    }
                }
                Common.localStorage.setBool("sse-settings-use-base-separator", isChecked);
                Common.Utils.InternalSettings.set("sse-settings-use-base-separator", isChecked);

                Common.localStorage.setItem("sse-macros-mode", this.cmbMacros.getValue());
                Common.Utils.InternalSettings.set("sse-macros-mode", this.cmbMacros.getValue());

                Common.localStorage.setItem("sse-settings-paste-button", this.chPaste.isChecked() ? 1 : 0);
                var isRtlChanged = this.chRTL.$el.is(':visible') && Common.localStorage.getBool("ui-rtl") !== this.chRTL.isChecked();
                Common.localStorage.setBool("ui-rtl", this.chRTL.isChecked());
                Common.localStorage.setBool("sse-settings-quick-print-button", this.chQuickPrint.isChecked());
                // R7 [
                this.chPeriodicSave && this.api.asc_R7SetIsPeriodicAutosave(this.chPeriodicSave.isChecked());
                this.inputPeriodicSave && this.api.asc_R7SetPeriodicAutosaveMinutes(this.inputPeriodicSave.getValue());
                Common.localStorage.setBool("sse-settings-print-button", this.chPrint.isChecked());
                Common.localStorage.setBool("sse-settings-save-button", this.chSave.isChecked());
                Common.localStorage.setBool("sse-settings-undo-button", this.chUndo.isChecked());
                Common.localStorage.setBool("sse-settings-redo-button", this.chRedo.isChecked());
                // R7 ]

                Common.localStorage.save();
                if (this.menu) {
                    this.menu.fireEvent('settings:apply', [this.menu]);

                    if (this._oldUnits !== this.cmbUnit.getValue())
                        Common.NotificationCenter.trigger('settings:unitschanged', this);
                }

                if (Common.UI.FeaturesManager.canChange('spellcheck') && this.mode.isEdit) {

                    var value = this.chIgnoreUppercase.isChecked();
                    Common.localStorage.setBool("sse-spellcheck-ignore-uppercase-words", value);
                    Common.Utils.InternalSettings.set("sse-spellcheck-ignore-uppercase-words", value);
                    value = this.chIgnoreNumbers.isChecked();
                    Common.localStorage.setBool("sse-spellcheck-ignore-numbers-words", value);
                    Common.Utils.InternalSettings.set("sse-spellcheck-ignore-numbers-words", value);

                    if (!this.cmbDictionaryLanguage.isDisabled()) {
                        value = this.cmbDictionaryLanguage.getValue();
                        Common.localStorage.setItem("sse-spellcheck-locale", value);
                        Common.Utils.InternalSettings.set("sse-spellcheck-locale", value);
                    }

                    Common.localStorage.save();
                    if (this.menu) {
                        this.menu.fireEvent('spellcheck:apply', [this.menu]);
                    }
                }

                if (this.mode.isEdit) {
                    this.api.asc_setDate1904(this.chDateSystem.isChecked());

                    value = this.api.asc_GetCalcSettings();
                    if (value) {
                        value.asc_setIterativeCalc(this.checkboxIterative.isChecked());
                        value.asc_setMaxIterations(this.spinnerMaxIterations.getNumberValue());
                        const autoCalcMode = this.radioAutoCalcMode.getValue();
                        const autoNoTableCalcMode = this.radioAutoNoTableCalcMode.getValue();
                        const nCalcMode = autoCalcMode ? Asc.c_oAscCalcMode.auto : autoNoTableCalcMode ? Asc.c_oAscCalcMode.autoNoTable : Asc.c_oAscCalcMode.manual;
                        value.asc_setCalcMode(nCalcMode);
                        this.inputMaxChange.getValue() && value.asc_setMaxChange(Common.Utils.String.parseFloat(this.inputMaxChange.getValue()));
                        this.api.asc_UpdateCalcSettings(value);
                    }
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

        updateRegionalExample: function(landId) {
            if (this.api) {
                var text = '';
                if (landId) {
                    var info = new Asc.asc_CFormatCellsInfo();
                    info.asc_setType(Asc.c_oAscNumFormatType.None);
                    info.asc_setSymbol(landId);
                    var arr = this.api.asc_getFormatCells(info); // all formats
                    text = this.api.asc_getLocaleExample(arr[4], 1000.01, landId);
                    text = text + ' ' + this.api.asc_getLocaleExample(arr[5], Asc.cDate().getExcelDateWithTime(), landId);
                    text = text + ' ' + this.api.asc_getLocaleExample(arr[7], Asc.cDate().getExcelDateWithTime(), landId);
                }
                $('#fms-lbl-reg-settings').text(_.isEmpty(text) ? '' : this.strRegSettingsEx + text);
            }
            var icon    = this.cmbRegSettings.$el.find('.input-icon'),
                plang   = icon.attr('lang'),
                langName = Common.util.LanguageInfo.getLocalLanguageName(landId)[0];
            if (plang) icon.removeClass(plang);
            icon.addClass(langName).attr('lang',langName);
        },

        updateFuncExample: function(text) {
            $('#fms-lbl-func-locale').text(_.isEmpty(text) ? '' : this.strRegSettingsEx + ' ' + text);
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

        SetDisabled: function(disabled) {
            if ( disabled ) {
                this.$el.hide();
            } else {
                if ( this.mode.isEdit ) {
                    this.$el.show();
                }
            }
        },

        // R7 [
        openShortcuts: function() {
            const shortcuts = new Common.UI.Shortcuts({
                model: new Common.Models.Shortcuts(),
            });
            shortcuts.show();
        },
        // R7 ]

        onCustomListsClick: function() {
            new CustomListsDialog({ api: this.api, parent: this.menu }).show();
        },

        // R7 [
        txtPrint: 'Show Print button in editor header',
        txtSave: 'Show Save button in editor header',
        txtUndo: 'Show Undo button in editor header',
        txtRedo: 'Show Redo button in editor header',
        txtShortcuts: 'Shortcuts',
        strShortcuts: 'Shortcuts',
        txtAutosaveEvery: 'Periodically save the document every',
        txtMin: 'min',
        // R7 ]
        strZoom: 'Default Zoom Value',
        okButtonText: 'Apply',
        txtWin: 'as Windows',
        txtMac: 'as OS X',
        txtNative: 'Native',
        strFontRender: 'Font Hinting',
        strUnit: 'Unit of Measurement',
        txtCm: 'Centimeter',
        txtPt: 'Point',
        textAutoSave: 'Autosave',
        txtEn: 'English',
        txtDe: 'Deutsch',
        txtRu: 'Russian',
        txtPl: 'Polish',
        txtEs: 'Spanish',
        txtFr: 'French',
        txtIt: 'Italian',
        txtExampleEn: 'SUM; MIN; MAX; COUNT',
        txtExampleDe: 'SUMME; MIN; MAX; ANZAHL',
        txtExampleRu: 'СУММ; МИН; МАКС; СЧЁТ',
        txtExamplePl: 'SUMA; MIN; MAX; ILE.LICZB',
        txtExampleEs: 'SUMA; MIN; MAX; CALCULAR',
        txtExampleFr: 'SOMME; MIN; MAX; NB',
        txtExampleIt: 'SOMMA; MIN; MAX; CONTA.NUMERI',
        strFuncLocale: 'Formula Language',
        strFuncLocaleEx: 'Example: SUM; MIN; MAX; COUNT',
        strRegSettings: 'Regional Settings',
        strRegSettingsEx: 'Example: ',
        strCoAuthMode: 'Co-editing mode',
        strFast: 'Fast',
        strStrict: 'Strict',
        textAutoRecover: 'Autorecover',
        txtInch: 'Inch',
        textForceSave: 'Save to Server',
        textRefStyle: 'Reference Style',
        strUseSeparatorsBasedOnRegionalSettings: 'Use separators based on regional settings',
        strDecimalSeparator: 'Decimal separator',
        strThousandsSeparator: 'Thousands separator',
        txtCacheMode: 'Default cache mode',
        strRTLSupport: 'RTL interface',
        strMacrosSettings: 'Macros Settings',
        txtWarnMacros: 'Show Notification',
        txtRunMacros: 'Enable All',
        txtStopMacros: 'Disable All',
        txtWarnMacrosDesc: 'Disable all macros with notification',
        txtRunMacrosDesc: 'Enable all macros without notification',
        txtStopMacrosDesc: 'Disable all macros without notification',
        strTheme: 'Theme',
        txtThemeLight: 'Light',
        txtThemeDark: 'Dark',
        strPasteButton: 'Show Paste Options button when content is pasted',
        txtBe: 'Belarusian',
        txtBg: 'Bulgarian',
        txtCa: 'Catalan',
        txtZh: 'Chinese',
        txtCs: 'Czech',
        txtDa: 'Danish',
        txtNl: 'Dutch',
        txtFi: 'Finnish',
        txtEl: 'Greek',
        txtHu: 'Hungarian',
        txtId: 'Indonesian',
        txtJa: 'Japanese',
        txtKo: 'Korean',
        txtLv: 'Latvian',
        txtLo: 'Lao',
        txtNb: 'Norwegian',
        txtPtlang: 'Portuguese (Portugal)',
        txtPtbr: 'Portuguese (Brazil)',
        txtRo: 'Romanian',
        txtSk: 'Slovak',
        txtSl: 'Slovenian',
        txtSv: 'Swedish',
        txtTr: 'Turkish',
        txtUk: 'Ukrainian',
        txtVi: 'Vietnamese',
        txtExampleBe: 'СУММ; МИН; МАКС; СЧЁТ',
        txtExampleCa: 'SUMA; MIN; MAX; COMPT',
        txtExampleCs: 'SUMA; MIN; MAX; POČET',
        txtExampleDa: 'SUM; MIN; MAKS; TÆL',
        txtExampleNl: 'SOM; MIN; MAX; AANTAL',
        txtExampleFi: 'SUMMA; MIN; MAKS; LASKE',
        txtExampleHu: 'SZUM; MIN; MAX; DARAB',
        txtExampleNb: 'SUMMER; MIN; STØRST; ANTALL',
        txtExamplePt: 'SOMA; MÍNIMO; MÁXIMO; CONTAR',
        txtExamplePtbr: 'SOMA; MÍNIMO; MÁXIMO; CONT.NÚM',
        txtExampleSv: 'SUMMA; MIN; MAX; ANTAL',
        txtExampleTr: 'TOPLA; MİN; MAK; BAĞ_DEĞ_SAY',
        txtEditingSaving: 'Editing and saving',
        txtCollaboration: 'Collaboration',
        strShowComments: 'Show comments in sheet',
        strShowResolvedComments: 'Show resolved comments',
        txtWorkspace: 'Workspace',
        strReferenceStyle: 'R1C1 reference style',
        txtUseAltKey: 'Use Alt key to navigate the user interface using the keyboard',
        txtUseOptionKey: 'Use ⌘F6 to navigate the user interface using the keyboard',
        txtRegion: 'Region',
        txtProofing: 'Proofing',
        strDictionaryLanguage: 'Dictionary language',
        strIgnoreWordsInUPPERCASE: 'Ignore words in UPPERCASE',
        strIgnoreWordsWithNumbers: 'Ignore words with numbers',
        txtAutoCorrect: 'AutoCorrect options...',
        txtFastTip: 'Real-time co-editing. All changes are saved automatically',
        txtStrictTip: 'Use the \'Save\' button to sync the changes you and others make',
        strShowOthersChanges: 'Show changes from other users',
        txtCalculating: 'Calculating',
        txtBookCalculating: 'Calculations in the book',
        txtScreenReader: 'Turn on screen reader support',
        strMaxIterations: 'Maximum iterations',
        strMaxChange: 'Maximum change',
        strEnableIterative: 'Enable iterative calculation',
        strAutoCalcMode: 'Automatic',
        strAutoNoTableCalcMode: 'Automatic except for data tables',
        strManualCalcMode: 'Manual',
        txtErrorNumber: 'Your entry cannot be used. An integer or decimal number may be required.',
        strDateFormat1904: 'Use 1904 date system',
        txtAdvancedSettings: 'Advanced Settings',
        txtQuickPrint: 'Show the Quick Print button in the editor header',
        txtQuickPrintTip: 'The document will be printed on the last selected or default printer',
        txtWorkspaceSettingChange: 'Workspace setting (RTL interface) change',
        txtRestartEditor: 'Please restart spreadsheet editor so that your workspace settings can take effect',
        txtHy: 'Armenian'

    }, SSE.Views.FileMenuPanels.MainSettingsGeneral || {}));

    SSE.Views.FileMenuPanels.RecentFiles = Common.UI.BaseView.extend({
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

    /**
     * Базовый панельный компонент галереи шаблонов: рендер списков, поиск, избранное.
     * @class
     * @extends Common.UI.BaseView
     */
    SSE.Views.FileMenuPanels.BaseTemplatesPanel = Common.UI.BaseView.extend(_.extend({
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
            allowedExtRe: /^(?:xls|xlsx|ods|csv|xlst|xlsy|gsheet|xlsm|xlt|xltm|xltx|fods|ots|xlsb)$/i,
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

            this.reloadTemplates();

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
            return 'img-format xlsx';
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
                caption: 'Сохранить как шаблон'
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
                    return SSE.getController('Main').getDocsTemplates();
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
        txtTemplatesPathBtnTitle: 'Templates directory',
        txtFavoritesBtnTitle: 'Add to favorites',
        txtBtnFavorites: 'Favorites',
        txtBtnAll: 'All',
        txtTemplatesGallery: 'Templates gallery',
        txtCreateNew: 'Create New',
        txtLoadError: 'Failed to load templates',
        txtRetry: 'Try again'
    }, SSE.Views.FileMenuPanels.BaseTemplatesPanel || {}));


    //
    // ───────────────────────────── CreateNew ─────────────────────────────
    //
    SSE.Views.FileMenuPanels.CreateNew = SSE.Views.FileMenuPanels.BaseTemplatesPanel.extend(_.extend({
        el: '#panel-createnew',

        optionsDefaults: _.extend({},
            SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.optionsDefaults,
            { showBlank: false }
        ),

        panelTemplate: function () {
            return _.template(templatesPanel);
        },

        initialize: function (options) {
            // без подмены провайдера — десктопный фетчер берётся в _templatesList()
            SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.initialize.call(this, options);
        },

        events: function () {
            const base = SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.events.call(this);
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

            SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.performBlankAction.call(this);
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
                const data = SSE.getController('Main').fetchTemplatesFromDesktopEditor();

                if (!data || !data.template_struct) {
                    return [];
                }

                return this._normalizeTemplateData(data.template_struct);
            }

            return SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype._templatesList.call(this);
        }
    }, SSE.Views.FileMenuPanels.CreateNew || {}));


    //
    // ───────────────────────────── Templates (web) ─────────────────────────────
    //
    SSE.Views.FileMenuPanels.Templates = SSE.Views.FileMenuPanels.BaseTemplatesPanel.extend(_.extend({
        el: '#panel-templates',

        optionsDefaults: _.extend({},
            SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.optionsDefaults,
            { showBlank: false }
        ),

        panelTemplate: function () {
            return _.template(templatesPanel);
        },

        events: function () {
            const base = SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.events.call(this);
            const { BTN_SAVE_TEMPLATE } = this.SELECTORS;

            base['click ' + BTN_SAVE_TEMPLATE] = this._handleSaveTemplateClick;

            return base;
        },

        initialize: function (options) {
            SSE.Views.FileMenuPanels.BaseTemplatesPanel.prototype.initialize.call(this, options);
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
            const options = new Asc.asc_CDownloadOptions(Asc.c_oAscFileType.XLTX, false);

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
    }, SSE.Views.FileMenuPanels.Templates || {}));

    SSE.Views.FileMenuPanels.DocumentInfo = Common.UI.BaseView.extend(_.extend({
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
                '<div class="header">' + this.txtSpreadsheetInfo + '</div>',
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
        txtSpreadsheetInfo: 'Spreadsheet Info'
    }, SSE.Views.FileMenuPanels.DocumentInfo || {}));

    SSE.Views.FileMenuPanels.DocumentRights = Common.UI.BaseView.extend(_.extend({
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
    }, SSE.Views.FileMenuPanels.DocumentRights || {}));

    SSE.Views.FileMenuPanels.Help = Common.UI.BaseView.extend({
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
                {"src": "ProgramInterface/ProgramInterface.htm", "name": "Introducing Spreadsheet Editor user interface", "headername": "Program Interface"},
                {"src": "ProgramInterface/FileTab.htm", "name": "File tab"},
                {"src": "ProgramInterface/HomeTab.htm", "name": "Home Tab"},
                {"src": "ProgramInterface/InsertTab.htm", "name": "Insert tab"},
                {"src": "ProgramInterface/PluginsTab.htm", "name": "Plugins tab"},
                {"src": "UsageInstructions/OpenCreateNew.htm", "name": "Create a new spreadsheet or open an existing one", "headername": "Basic operations" },
                {"src": "UsageInstructions/CopyPasteData.htm", "name": "Cut/copy/paste data" },
                {"src": "UsageInstructions/UndoRedo.htm", "name": "Undo/redo your actions"},
                {"src": "UsageInstructions/ManageSheets.htm", "name": "Manage sheets", "headername": "Operations with sheets"},
                {"src": "UsageInstructions/FontTypeSizeStyle.htm", "name": "Set font type, size, style, and colors", "headername": "Cell text formatting" },
                {"src": "UsageInstructions/AddHyperlinks.htm", "name": "Add hyperlinks" },
                {"src": "UsageInstructions/ClearFormatting.htm", "name": "Clear text, format in a cell, copy cell format"},
                {"src": "UsageInstructions/AddBorders.htm", "name": "Add borders", "headername": "Editing cell properties"},
                {"src": "UsageInstructions/AlignText.htm", "name": "Align data in cells"},
                {"src": "UsageInstructions/MergeCells.htm", "name": "Merge cells" },
                {"src": "UsageInstructions/ChangeNumberFormat.htm", "name": "Change number format" },
                {"src": "UsageInstructions/InsertDeleteCells.htm", "name": "Manage cells, rows, and columns", "headername": "Editing rows/columns" },
                {"src": "UsageInstructions/SortData.htm", "name": "Sort and filter data" },
                {"src": "UsageInstructions/InsertFunction.htm", "name": "Insert function", "headername": "Work with functions"},
                {"src": "UsageInstructions/UseNamedRanges.htm", "name": "Use named ranges"},
                {"src": "UsageInstructions/InsertImages.htm", "name": "Insert images", "headername": "Operations on objects"},
                {"src": "UsageInstructions/InsertChart.htm", "name": "Insert chart"},
                {"src": "UsageInstructions/InsertAutoshapes.htm", "name": "Insert and format autoshapes" },
                {"src": "UsageInstructions/InsertTextObjects.htm", "name": "Insert text objects" },
                {"src": "UsageInstructions/ManipulateObjects.htm", "name": "Manipulate objects" },
                {"src": "UsageInstructions/InsertEquation.htm", "name": "Insert equations", "headername": "Math equations"},
                {"src": "HelpfulHints/CollaborativeEditing.htm", "name": "Collaborative spreadsheet editing", "headername": "Spreadsheet co-editing"},
                {"src": "UsageInstructions/ViewDocInfo.htm", "name": "View file information", "headername": "Tools and settings"},
                {"src": "UsageInstructions/SavePrintDownload.htm", "name": "Save/print/download your spreadsheet"},
                {"src": "HelpfulHints/AdvancedSettings.htm", "name": "Advanced settings of Spreadsheet Editor"},
                {"src": "HelpfulHints/Navigation.htm", "name": "View settings and navigation tools"},
                {"src": "HelpfulHints/Search.htm", "name": "Search and replace functions"},
                {"src": "HelpfulHints/About.htm", "name": "About Spreadsheet Editor", "headername": "Helpful hints"},
                {"src": "HelpfulHints/SupportedFormats.htm", "name": "Supported formats of spreadsheets"},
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

    SSE.Views.FileMenuPanels.ProtectDoc = Common.UI.BaseView.extend(_.extend({
        el: '#panel-protect',
        menu: undefined,

        template: _.template([
            '<label id="id-fms-lbl-protect-header"><%= scope.strProtect %></label>',
            '<div id="id-fms-password">',
                '<label class="header"><%= scope.strEncrypt %></label>',
                '<div class="encrypt-block">',
                    '<div class="description"><%= scope.txtProtectSpreadsheet %></div>',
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
                '<div class="<% if (!hasRequested && !hasSigned) { %>hidden<% } %>"">',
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

            var protection = SSE.getController('Common.Controllers.Protection').getView();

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
            SSE.getController('RightMenu').rightmenu.SetActivePane(Common.Utils.documentSettingsType.Signature, true);
        },

        updateSignatures: function(){
            var requested = this.api.asc_getRequestSignatures(),
                valid = this.api.asc_getSignatures(),
                hasRequested = requested && requested.length>0,
                hasValid = false,
                hasInvalid = false;

            _.each(valid, function(item, index){
                if (item.asc_getValid()==0)
                    hasValid = true;
                else
                    hasInvalid = true;
            });

            // hasRequested = true;
            // hasValid = true;
            // hasInvalid = true;

            var tipText = (hasInvalid) ? this.txtSignedInvalid : (hasValid ? this.txtSigned : "");
            if (hasRequested)
                tipText = this.txtRequestedSignatures + (tipText!="" ? "<br><br>" : "")+ tipText;

            this.cntSignatureView.html(this.templateSignature({tipText: tipText, hasSigned: (hasValid || hasInvalid), hasRequested: hasRequested}));

            var isAddedSignature = this.btnAddInvisibleSign.$el.find('button').hasClass('hidden');
            this.cntAddSignature.toggleClass('hidden', isAddedSignature);
            this.cntAddedSignature.toggleClass('hidden', !isAddedSignature);
        },

        updateEncrypt: function() {
            var isProtected = this.btnAddPwd.$el.find('button').hasClass('hidden');
            this.cntEncryptBlock.toggleClass('hidden', isProtected);
            this.cntEncryptedBlock.toggleClass('hidden', !isProtected);
        },

        strProtect: 'Protect Workbook',
        strSignature: 'With Signature',
        txtView: 'View signatures',
        txtEdit: 'Edit workbook',
        txtSigned: 'Valid signatures has been added to the workbook. The workbook is protected from editing.',
        txtSignedInvalid: 'Some of the digital signatures in workbook are invalid or could not be verified. The workbook is protected from editing.',
        txtRequestedSignatures: 'This workbook needs to be signed.',
        notcriticalErrorTitle: 'Warning',
        txtEditWarning: 'Editing will remove the signatures from the workbook.<br>Are you sure you want to continue?',
        strEncrypt: 'With Password',
        txtProtectSpreadsheet: 'Encrypt this spreadsheet with a password',
        txtEncrypted: 'A password is required to open this spreadsheet',
        txtAddSignature: 'Ensure the integrity of the spreadsheet by adding an<br>invisible digital signature',
        txtAddedSignature: 'Valid signatures have been added to the spreadsheet.<br>The spreadsheet is protected from editing.'

    }, SSE.Views.FileMenuPanels.ProtectDoc || {}));

    SSE.Views.PrintWithPreview = Common.UI.BaseView.extend(_.extend({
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
                                        '<% } else if (this.getOperatingSystem() !== "MacOS") { %>',
                                            '<tr><td class="padding-large">',
                                                '<div id="checkbox-force-open-dialog"></div>',
                                            '</td></tr>',
                                        '<% } %>',
                                    '<% } %>',
                                    // R7 ]
                                    '<tr><td><label class="header"><%= scope.txtPrintRange %></label></td></tr>',
                                    '<tr><td class="padding-small"><div id="print-combo-range" style="width: 248px;"></div></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-chb-ignore" style="width: 248px;"></div></td></tr>',
                                    '<tr><td class="padding-large">',
                                        '<div class="pages">',
                                            '<label><%= scope.txtPages %></label>',
                                            '<div id="print-spin-pages-from"></div>',
                                            '<label><%= scope.txtTo %></label>',
                                            '<div id="print-spin-pages-to"></div>',
                                        '</div>',
                                    '</td></tr>',
                                    '<tr><td class="padding-large">',
                                        '<div class="pages">',
                                            '<label><%= scope.txtCopies %>:</label>',
                                            '<div id="print-txt-copies"></div>',
                                        '</div>',
                                    '</td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPrintSides %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-sides" style="width: 248px;"></div></td></tr>',
                                    // R7 [
                                    '<tr><td><label class="header"><%= scope.txtDisassembleCopies %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-disassembleCopies" style="width: 248px;"></div></td></tr>',
                                    // R7 ]
                                    '<tr><td class="padding-large"><div class="separator horizontal" style="width: 248px;"></div></td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtSettingsOfSheet %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-sheets" style="width: 248px;"></div></td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPageSize %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-pages" style="width: 248px;"></div></td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPageOrientation %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-orient" style="width: 134px;"></div></td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtScaling %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-combo-layout" style="width: 248px;"></div></td></tr>',
                                    '<tr><td class="padding-small"><label class="header"><%= scope.txtPrintTitles %></label></td></tr>',
                                    '<tr><td><label><%= scope.txtRepeatRowsAtTop %></label></td></tr>',
                                    '<tr><td class="padding-small">',
                                        '<table><tbody><tr>',
                                            '<td><div id="print-txt-top" style="width: 163px;"></div></td>',
                                            '<td><div id="print-presets-top" style="width: 77px;"></div></td>',
                                        '</tr></tbody></table>',
                                    '</td></tr>',
                                    '<tr><td><label><%= scope.txtRepeatColumnsAtLeft %></label></td></tr>',
                                    '<tr><td class="padding-large">',
                                        '<table><tbody><tr>',
                                            '<td><div id="print-txt-left" style="width: 163px;"></div></td>',
                                            '<td><div id="print-presets-left" style="width: 77px;"></div></td>',
                                        '</tr></tbody></table>',
                                    '</td></tr>',
                                    '<tr><td class="padding-small"><label class="header"><%= scope.txtMargins %></label></td></tr>',
                                    '<tr><td>',
                                        '<table>',
                                            '<tbody>',
                                                '<tr>',
                                                    '<td><label><%= scope.txtTop %></label></td>',
                                                    '<td><label><%= scope.txtBottom %></label></td>',
                                                '</tr>',
                                                '<tr>',
                                                    '<td class="padding-small"><div id="print-spin-margin-top"></div></td>',
                                                    '<td class="padding-small"><div id="print-spin-margin-bottom"></div></td>',
                                                '</tr>',
                                                '<tr>',
                                                    '<td><label><%= scope.txtLeft %></label></td>',
                                                    '<td><label><%= scope.txtRight %></label></td>',
                                                '</tr>',
                                                '<tr>',
                                                    '<td class="padding-large"><div id="print-spin-margin-left"></div></td>',
                                                    '<td class="padding-large"><div id="print-spin-margin-right"></div></td>',
                                                '</tr>',
                                            '</tbody>',
                                        '</table>',
                                    '</td></tr>',
                                    '<tr><td class="padding-small"><label class="header"><%= scope.txtGridlinesAndHeadings %></label></td></tr>',
                                    '<tr><td class="padding-small"><div id="print-chb-grid" style="width: 248px;"></div></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-chb-rows" style="width: 248px;"></div></td></tr>',
                                    '<tr class="header-settings"><td class="padding-large"><label class="link" id="print-header-footer-settings" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium"><%= scope.txtHeaderFooterSettings %></label></td></tr>',
                                    '<tr><td class="padding-large first-page">',
                                        '<label><%= scope.txtFirstPageNumber %></label>',
                                        '<div id="print-spin-first-page"></div>',
                                    '</td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPagesPerSheet %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-pages-per-sheet" style="width: 248px;"></div></td></tr>',
                                    '<tr><td><label class="header"><%= scope.txtPrintLayoutDirection %></label></td></tr>',
                                    '<tr><td class="padding-large"><div id="print-layout-direction" style="width: 248px;"></div></td></tr>',
                                    //'<tr><td class="padding-large"><button type="button" class="btn btn-text-default" id="print-apply-all" style="width: 118px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="medium"><%= scope.txtApplyToAllSheets %></button></td></tr>',
                                    '<tr class="fms-btn-apply"><td>',
                                        '<div class="footer justify">',
                                            '<button id="print-btn-print-0" class="btn normal dlg-btn primary" result="print" style="width: 96px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtPrint %></button>',
                                            '<button id="print-btn-save-0" class="btn normal dlg-btn" result="save" style="width: 96px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtSave %></button>',
                                        '</div>',
                                    '</td></tr>',
                                '</tbody>',
                            '</table>',
                        '</div>',
                        '<div class="fms-flex-apply hidden">',
                            '<div class="footer justify">',
                                '<button id="print-btn-print-1" class="btn normal dlg-btn primary" result="print" style="width: 96px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtPrint %></button>',
                                '<button id="print-btn-save-1" class="btn normal dlg-btn" result="save" style="width: 96px;" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtSave %></button>',
                            '</div>',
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
                        '<label id="print-active-sheet"><%= scope.txtSheet %></label>',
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

            this.spinners = [];
            this._initSettings = true;
            this._didLoadPrinters = false;
        },

        render: function(node) {
            var me = this;

            var $markup = $(this.template({scope: this, isRTL: Common.UI.isRTL()}));

            this.printSpinner = new Common.UI.LoadMask({
                owner: $markup.findById('#print-spinner'),
                title: this.txtPrinterLoading,
                style: 'width: 248px;'
            });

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
                    { value: Asc.c_oAscPrintType.ActiveSheets, displayValue: this.txtActiveSheets },
                    { value: Asc.c_oAscPrintType.EntireWorkbook, displayValue: this.txtAllSheets },
                    { value: Asc.c_oAscPrintType.Selection, displayValue: this.txtSelection }
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.cmbRange.on('selected', _.bind(this.comboRangeChange, this));

            this.chIgnorePrintArea = new Common.UI.CheckBox({
                el: $markup.findById('#print-chb-ignore'),
                labelText: this.txtIgnore,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.spnPagesFrom = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-spin-pages-from'),
                step: 1,
                width: 60,
                defaultUnit : '',
                value: '',
                maxValue: 1000000,
                minValue: 1,
                allowDecimal: false,
                maskExp: /[0-9]/,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.spnPagesTo = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-spin-pages-to'),
                step: 1,
                width: 60,
                defaultUnit : '',
                value: '',
                maxValue: 1000000,
                minValue: 1,
                allowDecimal: false,
                maskExp: /[0-9]/,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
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

            this.cmbSheet = new Common.UI.ComboBox({
                el: $markup.findById('#print-combo-sheets'),
                menuStyle: 'min-width: 248px;max-height: 280px;',
                editable: false,
                cls: 'input-group-nr',
                data: [],
                takeFocusOnClose: true,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            const options = (Asc.c_systemPageSizes || []).map((pageItem, pageItemIndex) => ({
                value: pageItem.size.join('|'),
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

            this.cmbPaperOrientation = new Common.UI.ComboBox({
                el          : $markup.findById('#print-combo-orient'),
                menuStyle   : 'min-width: 134px;',
                editable    : false,
                takeFocusOnClose: true,
                cls         : 'input-group-nr',
                data        : [
                    { value: Asc.c_oAscPageOrientation.PagePortrait, displayValue: this.txtPortrait },
                    { value: Asc.c_oAscPageOrientation.PageLandscape, displayValue: this.txtLandscape }
                ],
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            var itemsTemplate =
                _.template([
                    '<% _.each(items, function(item) { %>',
                    '<li id="<%= item.id %>" data-value="<%= item.value %>" <% if (item.value === "customoptions") { %> class="border-top" style="margin-top: 5px;padding-top: 5px;" <% } %> ><a tabindex="-1" type="menuitem">',
                    '<%= scope.getDisplayValue(item) %>',
                    '</a></li>',
                    '<% }); %>'
                ].join(''));
            this.cmbLayout = new Common.UI.ComboBox({
                el          : $markup.findById('#print-combo-layout'),
                menuStyle   : 'min-width: 248px;',
                editable    : false,
                takeFocusOnClose: true,
                cls         : 'input-group-nr',
                data        : [
                    { value: 0, displayValue: this.txtActualSize },
                    { value: 1, displayValue: this.txtFitPage },
                    { value: 2, displayValue: this.txtFitCols },
                    { value: 3, displayValue: this.txtFitRows },
                    { value: 'customoptions', displayValue: this.txtCustomOptions }
                ],
                itemsTemplate: itemsTemplate,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.txtRangeTop = new Common.UI.InputField({
                el: $markup.findById('#print-txt-top'),
                allowBlank: true,
                validateOnChange: true,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.btnPresetsTop = new Common.UI.Button({
                parentEl: $markup.findById('#print-presets-top'),
                cls: 'btn-text-menu-default',
                caption: this.txtRepeat,
                style: 'width: 77px;',
                menu: true,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.txtRangeLeft = new Common.UI.InputField({
                el: $markup.findById('#print-txt-left'),
                allowBlank: true,
                validateOnChange: true,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.btnPresetsLeft = new Common.UI.Button({
                parentEl: $markup.findById('#print-presets-left'),
                cls: 'btn-text-menu-default',
                caption: this.txtRepeat,
                style: 'width: 77px;',
                menu: true,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });

            this.spnMarginTop = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-spin-margin-top'),
                step: .1,
                width: 120,
                defaultUnit : "cm",
                value: '0 cm',
                maxValue: 48.25,
                minValue: 0,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.spinners.push(this.spnMarginTop);

            this.spnMarginBottom = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-spin-margin-bottom'),
                step: .1,
                width: 120,
                defaultUnit : "cm",
                value: '0 cm',
                maxValue: 48.25,
                minValue: 0,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.spinners.push(this.spnMarginBottom);

            this.spnMarginLeft = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-spin-margin-left'),
                step: .1,
                width: 120,
                defaultUnit : "cm",
                value: '0.19 cm',
                maxValue: 48.25,
                minValue: 0,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.spinners.push(this.spnMarginLeft);

            this.spnMarginRight = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-spin-margin-right'),
                step: .1,
                width: 120,
                defaultUnit : "cm",
                value: '0.19 cm',
                maxValue: 48.25,
                minValue: 0,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
            });
            this.spinners.push(this.spnMarginRight);

            this.chPrintGrid = new Common.UI.CheckBox({
                el: $markup.findById('#print-chb-grid'),
                labelText: this.txtPrintGrid,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.chPrintRows = new Common.UI.CheckBox({
                el: $markup.findById('#print-chb-rows'),
                labelText: this.txtPrintHeadings,
                dataHint: '2',
                dataHintDirection: 'left',
                dataHintOffset: 'small'
            });

            this.spnFirstPage = new Common.UI.MetricSpinner({
                el: $markup.findById('#print-spin-first-page'),
                step: 1,
                width: 60,
                defaultUnit : "",
                value: '1',
                maxValue: 32767,
                minValue: -32767,
                allowDecimal: false,
                maskExp: /[0-9,\-]/,
                dataHint: '2',
                dataHintDirection: 'bottom',
                dataHintOffset: 'big'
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


            /*this.btnApplyAll = new Common.UI.Button({
                el: $markup.findById('#print-apply-all')
            });*/

            this.pnlSettings = $markup.find('.flex-settings').addBack().filter('.flex-settings');
            this.pnlApply = $markup.find('.fms-flex-apply').addBack().filter('.fms-flex-apply');
            this.pnlTable = $(this.pnlSettings.find('table')[0]);
            this.trApply = $markup.find('.fms-btn-apply');

            this.btnsSave = [];
            this.btnsPrint = [];
            if (this.mode.isDesktopApp) {
                this.btnsPrintPDF = [];
                for (var i=0; i<2; i++) {
                    var table =
                        ['<table>',
                            '<tr>',
                                '<td><button id="print-btn-print-<%= index %>" class="btn normal dlg-btn primary auto" result="print" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtPrint %></button></td>',
                                '<td><button id="print-btn-print-pdf-<%= index %>" class="btn normal dlg-btn auto" result="save-pdf" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtPrintToPDF %></button></td>',
                                '<td><button id="print-btn-save-<%= index %>" class="btn normal dlg-btn auto" result="save" data-hint="2" data-hint-direction="bottom" data-hint-offset="big"><%= scope.txtSave %></button></td>',
                            '</tr>', '</table>',
                        ].join('');
                    var tableTemplate = _.template(table)({scope: this, index: i});
                    $($markup.find('.footer')[i]).html(tableTemplate);
                    this.btnsPrintPDF.push(new Common.UI.Button({
                        el: $markup.findById('#print-btn-print-pdf-'+i)
                    }));
                }
                $markup.find('.footer').addClass('footer-with-pdf');
            }

            for (var i=0; i<2; i++) {
                this.btnsSave.push(new Common.UI.Button({
                    el: $markup.findById('#print-btn-save-'+i)
                }));
                this.btnsPrint.push(new Common.UI.Button({
                    el: $markup.findById('#print-btn-print-'+i)
                }));
            }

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

            this.txtActiveSheet = $markup.findById('#print-active-sheet');

            this.$el = $(node).html($markup);

            if (!this.mode.isEdit) {
                $markup.find('.header-settings').hide();
            } else {
                this.$el.on('click', '#print-header-footer-settings', _.bind(this.openHeaderSettings, this));
            }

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

            window.SetAvailablePrinterNames = (value) => {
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

            getPrinterNames();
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
                var scrolled = this.$el.height()< this.pnlTable.height() + 25 + this.pnlApply.height() + this.$el.find('.main-header').outerHeight(true);
                this.pnlApply.toggleClass('hidden', !scrolled);
                this.trApply.toggleClass('hidden', scrolled);
                this.pnlSettings.css('overflow', scrolled ? 'hidden' : 'visible');
                this.scroller.update();
                this.pnlSettings.toggleClass('bordered', this.scroller.isVisible());
            }
        },

        setMode: function(mode) {
            this.mode = mode;
        },

        setApi: function(api) {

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
                    const dmOrientation = (value.dmFields & 0x0001) !== 0;
                    const dmPaperSize = (value.dmFields & 0x0002) !== 0;
                    const dmDuplex = (value.dmFields & 0x1000) !== 0;

                    this.cmbPaperOrientation.setDisabled(dmOrientation ? false : true);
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
            if (this.spinners) {
                for (var i=0; i<this.spinners.length; i++) {
                    var spinner = this.spinners[i];
                    spinner.setDefaultUnit(Common.Utils.Metric.getCurrentMetricName());
                    spinner.setStep(Common.Utils.Metric.getCurrentMetric()==Common.Utils.Metric.c_MetricUnits.pt ? 1 : 0.1);
                }
            }
            var store = this.cmbPaperSize.store;
            for (var i=0; i<store.length; i++) {
                var item = store.at(i),
                    value = item.get('value'),
                    pagewidth = /^\d{3}\.?\d*/.exec(value),
                    pageheight = /\d{3}\.?\d*$/.exec(value);

                item.set('displayValue', item.get('caption') + ' (' + parseFloat(Common.Utils.Metric.fnRecalcFromMM(pagewidth).toFixed(2)) + ' ' + Common.Utils.Metric.getCurrentMetricName() + ' x ' +
                    parseFloat(Common.Utils.Metric.fnRecalcFromMM(pageheight).toFixed(2)) + ' ' + Common.Utils.Metric.getCurrentMetricName() + ')');
            }
            this.cmbPaperSize.onResetItems();
        },

        addCustomScale: function (add) {
            if (add) {
                this.cmbLayout.setData([
                    { value: 0, displayValue: this.txtActualSize },
                    { value: 1, displayValue: this.txtFitPage },
                    { value: 2, displayValue: this.txtFitCols },
                    { value: 3, displayValue: this.txtFitRows },
                    { value: 4, displayValue: this.txtCustom },
                    { value: 'customoptions', displayValue: this.txtCustomOptions }
                ]);
            } else {
                this.cmbLayout.setData([
                    { value: 0, displayValue: this.txtActualSize },
                    { value: 1, displayValue: this.txtFitPage },
                    { value: 2, displayValue: this.txtFitCols },
                    { value: 3, displayValue: this.txtFitRows },
                    { value: 'customoptions', displayValue: this.txtCustomOptions }
                ]);
            }
        },

        applySettings: function() {
            if (this.menu) {
                this.menu.hide();
                // this.menu.fireEvent('settings:apply', [this.menu]);
            }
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

        getPaperOrientation: function () {
            return this.cmbPaperOrientation.getValue();
        },

        setPaperOrientation: function (value) {
            this.cmbPaperOrientation.setValue(value);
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

        setPaperSize: function(value) {
            this.cmbPaperSize.setValue(value);
        },

        setIgnorePrintArea: function(value) {
            this.chIgnorePrintArea.setValue(value);
        },

        getIgnorePrintArea: function() {
            return (this.chIgnorePrintArea.getValue()=='checked');
        },

        getPagesFrom: function () {
            return this.spnPagesFrom.getNumberValue();
        },

        getPagesTo: function () {
            return this.spnPagesTo.getNumberValue();
        },

        comboRangeChange: function(combo, record) {
            this.fireEvent('changerange', this);
        },

        openHeaderSettings: function() {
            this.fireEvent('openheader', this);
        },

        updateCountOfPages: function (count) {
            this.countOfPages.text(
                Common.Utils.String.format(this.txtOf, count)
            );
            this.pageCount = count;
        },

        updateActiveSheet: function (name) {
            this.txtActiveSheet.text(
                Common.Utils.String.format(this.txtSheet, name)
            );
        },

        updateCurrentPage: function (index) {
            this.txtNumberPage.setValue(index + 1);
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
        txtSave: 'Save',
        txtPrintToPDF: 'Print to PDF',
        txtPrintRange: 'Print range',
        txtCurrentSheet: 'Current sheet',
        txtActiveSheets: 'Active sheets',
        txtPages: 'Pages:',
        txtTo: 'to',
        txtAllSheets: 'All sheets',
        txtSelection: 'Selection',
        txtSettingsOfSheet: 'Settings of sheet',
        txtPageSize: 'Page size',
        txtPageOrientation: 'Page orientation',
        txtPortrait: 'Portrait',
        txtLandscape: 'Landscape',
        txtScaling: 'Scaling',
        txtActualSize: 'Actual Size',
        txtFitPage: 'Fit Sheet on One Page',
        txtFitCols: 'Fit All Columns on One Page',
        txtFitRows: 'Fit All Rows on One Pag',
        txtCustom: 'Custom',
        txtCustomOptions: 'Custom Options',
        txtPrintTitles: 'Print titles',
        txtRepeatRowsAtTop: 'Repeat rows at top',
        txtRepeatColumnsAtLeft: 'Repeat columns at left',
        txtRepeat: 'Repeat...',
        txtMargins: 'Margins',
        txtTop: 'Top',
        txtBottom: 'Bottom',
        txtLeft: 'Left',
        txtRight: 'Right',
        txtGridlinesAndHeadings: 'Gridlines and headings',
        txtPrintGrid: 'Print gridlines',
        txtPrintHeadings: 'Print row and columns headings',
        txtHeaderFooterSettings: 'Header/footer settings',
        txtApplyToAllSheets: 'Apply to all sheets',
        txtIgnore: 'Ignore print area',
        txtPage: 'Page',
        txtOf: 'of {0}',
        txtSheet: 'Sheet: {0}',
        txtPageNumInvalid: 'Page number invalid',
        txtEmptyTable: 'There is nothing to print because the table is empty',
        txtFirstPageNumber: 'First page number:',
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

    }, SSE.Views.PrintWithPreview || {}));

});
