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
 *  HyperlinkSettingsDialog.js
 *
 *  Created by Alexander Yuzhin on 4/9/14
 *  Copyright (c) 2018 Ascensio System SIA. All rights reserved.
 *
 */


if (window.Common === undefined) {
    window.Common = {};
}

define([
    'common/OpenFileFilters',
    'common/main/lib/util/utils',
    'common/main/lib/component/ComboBox',
    'common/main/lib/component/InputField',
    'common/main/lib/component/Window',
    'common/main/lib/component/TreeView'
], function (openFileFilters) {
    'use strict';

    const HyperlinkType = Asc.c_oAscHyperlinkType;
    const MaxHyperlinkLength = window['Asc']['c_nMaxHyperlinkLength'] || 2083;

    /**
     * Создает ссылку на email из email и subject
     * @param {string} email
     * @param {string} subject
     * @returns {string}
     */
    const createEmailLink = function(email, subject) {
        return `mailto:${email}${subject ? `?subject=${subject}` : ''}`
    };

    /**
     * Парсит ссылку на email, начинающуюся с mailto:, возвращает массив с email и subject
     * @param {string} link
     * @returns {[string, string]} [email, subject]
     */
    const parseEmailLink = function(link) {
        if (!link.startsWith('mailto:')) {
            return ['', ''];
        }
        return link
            .replace(new RegExp("mailto:",'g'), "")
            .split('?subject=');
    }


    SSE.Views.HyperlinkSettingsDialog = Common.UI.Window.extend(_.extend({
        options: {
            width   : 366,
            style   : 'min-width: 230px;',
            cls     : 'modal-dlg',
            id      : 'window-hyperlink',
            buttons: [
                Common.UI.WindowDefaultButtons.OK,
                Common.UI.WindowDefaultButtons.CANCEL,
            ],
        },

        initialize : function(options) {
            _.extend(this.options, {
                title: this.textTitle,
                linkModelType: Asc.CanAddHyperlinkType.Hyperlink,
            }, options || {});

            const isHlinkClick =
                this.options.linkModelType === Asc.CanAddHyperlinkType.HlinkClick;

            this.template = [
                '<div class="box" style="height: 313px;">',
                    // Переключатель вкладок
                    '<div class="input-row margin-bottom-big">',
                        '<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-external">', this.textExternalLink,'</button>',
                        (isHlinkClick ? '' : `<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-internal">${this.textInternalLink}</button>`),
                        '<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-email">', this.textEmail,'</button>',
                    '</div>',
                    '<div id="id-external-link">',
                        '<div class="input-row">',
                            '<label for="id-dlg-hyperlink-url-input">' + this.strLinkTo + '</label>',
                        '</div>',
                        // '<div id="id-dlg-hyperlink-url" class="input-row margin-bottom"></div>',
                        // R7 [
                        '<div style="display: flex; flex-direction: row; gap: 10px; justify-content: space-between;">',
                            '<div id="id-dlg-hyperlink-url" class="input-row margin-bottom" style="flex-grow: 1;"></div>',
                            '<button type="button" class="btn btn-text-default auto hidden" id="id-dlg-hyperlink-internal-select">', this.textSelect,'</button>',
                        '</div>',
                        // R7 ]
                    '</div>',
                    // Вкладка Internal
                    isHlinkClick ? '' : [
                    '<div id="id-internal-link" class="hidden">',
                        '<div class="input-row">',
                            '<label>' + this.strLinkTo + '</label>',
                            '<div class="get-link">',
                                '<label class="link dropdown-toggle" data-toggle="dropdown" id="id-dlg-hyperlink-get-link">' + this.textGetLink + '</label>',
                                '<div id="id-clip-copy-box" class="dropdown-menu">',
                                    '<div id="id-dlg-clip-copy"></div>',
                                    '<button id="id-dlg-copy-btn" class="btn btn-text-default">' + this.textCopy + '</button>',
                                '</div>',
                            '</div>',
                        '</div>',
                        '<div id="id-dlg-hyperlink-list"></div>',
                        '<div class="input-row">',
                            '<label for="id-dlg-hyperlink-range-input">' + this.strRange + '</label>',
                        '</div>',
                        '<div id="id-dlg-hyperlink-range" class="input-row margin-bottom"></div>',
                    '</div>',
                    ].join(''),
                    // Вкладка Email
                    '<div id="id-email-link">',
                        '<div class="input-row">',
                            '<label for="id-dlg-email-url-input">' + this.textEmail + '</label>',
                        '</div>',
                        '<div id="id-dlg-email-url" class="input-row" style="margin-bottom: 5px; flex-grow: 1;"></div>',

                        '<div class="input-row">',
                            '<label for="id-dlg-email-subject-input">' + this.textEmailSubject + '</label>',
                        '</div>',
                        '<div id="id-dlg-email-subject" class="input-row" style="margin-bottom: 5px; flex-grow: 1;"></div>',
                    '</div>',
                    // Поле Отображать
                    isHlinkClick ? '' : [
                    '<div class="input-row">',
                        '<label for="id-dlg-hyperlink-display-input">' + this.strDisplay + '</label>',
                    '</div>',
                    '<div id="id-dlg-hyperlink-display" class="input-row margin-bottom"></div>',
                    ].join(''),
                    // Поле Текст подсказки
                    '<div class="input-row">',
                        '<label for="id-dlg-hyperlink-tip-input">' + this.textTipText + '</label>',
                    '</div>',
                    '<div id="id-dlg-hyperlink-tip" class="input-row margin-bottom"></div>',
                '</div>'
            ].join('');

            this.options.tpl = _.template(this.template)(this.options);
            this.api = this.options.api;
            this.appOptions = options.appOptions;
            this.dataRangeValid = '';
            this.urlType = AscCommon.c_oAscUrlType.Invalid;

            Common.UI.Window.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.UI.Window.prototype.render.call(this);

            var $window = this.getChild(),
                me = this;

            // Переключатель вкладки External
            me.btnExternal = new Common.UI.Button({
                el: $('#id-dlg-hyperlink-external'),
                enableToggle: true,
                toggleGroup: 'hyperlink-type',
                allowDepress: false,
                pressed: true
            });
            me.btnExternal.on('click', _.bind(me.onLinkTypeClick, me, HyperlinkType.WebLink));

            // Переключатель вкладки Email
            me.btnEmail = new Common.UI.Button({
                el: $('#id-dlg-hyperlink-email'),
                enableToggle: true,
                toggleGroup: 'hyperlink-type',
                allowDepress: false,
            });
            me.btnEmail.on('click', _.bind(me.onLinkTypeClick, me, HyperlinkType.Email));

            // Переключатель вкладки Internal
            me.btnInternal = new Common.UI.Button({
                el: $('#id-dlg-hyperlink-internal'),
                enableToggle: true,
                toggleGroup: 'hyperlink-type',
                allowDepress: false
            });
            me.btnInternal.on('click', _.bind(me.onLinkTypeClick, me, HyperlinkType.RangeLink));

            // Добавление поля для ввода URL
            me.inputUrl = new Common.UI.InputField({
                el          : $('#id-dlg-hyperlink-url'),
                allowBlank  : false,
                blankError  : me.txtEmpty,
                style       : 'width: 100%;',
                validateOnBlur: false,
                validation  : function(value) {
                    const trimmed = $.trim(value);
                    if (trimmed.length > MaxHyperlinkLength) return me.txtSizeLimit;

                    me.urlType = me.api.asc_getUrlType(trimmed);
                    return (me.urlType !== AscCommon.c_oAscUrlType.Invalid) ? true : me.txtNotUrl;
                }
            });
            me.inputUrl._input.attr('id', 'id-dlg-hyperlink-url-input');
            me.inputUrl._input.on('input', function (e) {
                me.isInputFirstChange_url && me.inputUrl.showError();
                me.isInputFirstChange_url = false;
                var val = $(e.target).val();
                me.isAutoUpdate && me.inputDisplay.setValue(val);
                me.btnOk.setDisabled($.trim(val)=='');
            });

            // Добавление поля для ввода Email
            me.inputEmail = new Common.UI.InputField({
                el              : $('#id-dlg-email-url'),
                allowBlank      : false,
                blankError      : me.txtEmpty,
                style           : 'width: 100%;',
                validateOnBlur  : false,
                validation      : function(value) {
                    const trimmed = $.trim(value);
                    const subjectLength = (me.inputEmailSubject.getValue() || '').length;
                    if (trimmed.length > MaxHyperlinkLength - subjectLength) return me.txtSizeLimit;

                    return Common.Utils.emailRe.test(trimmed) ? true : me.txtNotEmail;
                }
            });
            me.inputEmail._input.attr('id', 'id-dlg-email-url-input');
            me.inputEmail._input.on('input', function (e) {
                me.isInputFirstChange_email && me.inputEmail.showError();
                me.isInputFirstChange_email = false;
                let email = $(e.target).val();
                const subject = me.inputEmailSubject.getValue();

                if (me.isAutoUpdate) {
                    if (email) {
                        me.inputDisplay.setValue(createEmailLink(email, subject));
                    } else {
                        me.inputDisplay.setValue('');
                    }
                    me.isTextChanged = true;
                }
                me.btnOk.setDisabled($.trim(email)=='');
            });

            // Добавление поля для ввода темы письма
            me.inputEmailSubject = new Common.UI.InputField({
                el          : $('#id-dlg-email-subject'),
                style       : 'width: 100%;',
                validateOnBlur: false,
                validation  : function(value) {
                    const trimmed = $.trim(value);
                    const emailLength = me.inputEmail.getValue().length;
                    if (trimmed.length > MaxHyperlinkLength - emailLength) return me.txtSizeLimit;

                    return true;
                }
            });
            me.inputEmailSubject._input.attr('id', 'id-dlg-email-subject-input');
            me.inputEmailSubject._input.on('input', function (e) {
                me.isInputFirstChange_emailSubject && me.inputEmail.showError();
                me.isInputFirstChange_emailSubject = false;
                const subject = $(e.target).val();
                const display = me.inputDisplay.getValue();
                const email = me.inputEmail.getValue();

                if (me.isAutoUpdate && display && email) {
                    const indexOfSubject = display.indexOf('?subject=');
                    const displayValueBeforeSubject = indexOfSubject === -1
                        ? display
                        : display.substring(0, indexOfSubject);

                    if (subject) {
                        me.inputDisplay.setValue(`${displayValueBeforeSubject}?subject=${subject}`);
                    } else {
                        me.inputDisplay.setValue(displayValueBeforeSubject);
                    }
                    me.isTextChanged = true;
                }
            });

            // R7 [
            me.btnSelect = new Common.UI.Button({
                el: '#id-dlg-hyperlink-internal-select'
            });
            me.btnSelect.on('click', _.bind(function() {
                window.AscDesktopEditor.OpenFilenameDialog(openFileFilters.allFiles, false, (val) => {
                    if (val === undefined || val.length === 0) {
                        return;
                    }

                    me.inputUrl.setValue(`file://${Array.isArray(val) ? val[0] : val}`);
                    me.inputUrl._input.trigger('input');
                });
            }, this));
            // R7 ]

            // Добавление поля Диапазон
            me.inputRange = new Common.UI.InputFieldBtn({
                el          : $('#id-dlg-hyperlink-range'),
                allowBlank  : false,
                blankError  : me.txtEmpty,
                style       : 'width: 100%;',
                btnHint     : me.textSelectData,
                validateOnChange: true,
                validateOnBlur: false,
                value: Common.Utils.InternalSettings.get("sse-settings-r1c1") ? 'R1C1' : 'A1',
                validation  : function(value) {
                    if (me.inputRange.isDisabled()) // named range
                        return true;
                    var isvalid = me.api.asc_checkDataRange(Asc.c_oAscSelectionDialogType.Chart, value, false);
                    if (isvalid == Asc.c_oAscError.ID.No) {
                        return true;
                    } else {
                        return me.textInvalidRange;
                    }
                }
            });
            me.inputRange._input.attr('id', 'id-dlg-hyperlink-range-input');
            me.inputRange._input.on('input', function (e) {
                me.isInputFirstChange_range && me.inputRange.showError();
                me.isInputFirstChange_range = false;
                var val = $(e.target).val();
                me.isAutoUpdate && me.inputDisplay.setValue(me.internalList.getSelectedRec().get('name') + (val!=='' ? '!' + val : ''));
                me.btnOk.setDisabled($.trim(val)=='');
            });
            me.inputRange.on('button:click', _.bind(me.onSelectData, me));

            // Добавление поля Отображать
            me.inputDisplay = new Common.UI.InputField({
                el          : $('#id-dlg-hyperlink-display'),
                allowBlank  : true,
                validateOnBlur: false,
                style       : 'width: 100%;'
            });
            me.inputDisplay._input.attr('id', 'id-dlg-hyperlink-display-input');
            me.inputDisplay._input.on('input', function (e) {
                me.isAutoUpdate = ($(e.target).val()=='');
            });

            // Добавление поля Текст подсказки
            me.inputTip = new Common.UI.InputField({
                el          : $('#id-dlg-hyperlink-tip'),
                style       : 'width: 100%;',
                maxLength   : Asc.c_oAscMaxTooltipLength
            });
            me.inputTip._input.attr('id', 'id-dlg-hyperlink-tip-input');

            me.internalList = new Common.UI.TreeView({
                el: $('#id-dlg-hyperlink-list'),
                store: new Common.UI.TreeViewStore(),
                enableKeyEvents: true,
                tabindex: 1
            });
            me.internalList.on('item:select', _.bind(this.onSelectItem, this));

            if (me.appOptions && me.appOptions.canMakeActionLink) {
                var inputCopy = new Common.UI.InputField({
                    el          : $('#id-dlg-clip-copy'),
                    editable    : false,
                    style       : 'width: 176px;'
                });

                var copyBox = $window.find('#id-clip-copy-box');
                copyBox.on('click', _.bind(function() {
                    return false;
                }, this));
                copyBox.parent().on({
                    'shown.bs.dropdown': function () {
                        _.delay(function(){
                            inputCopy._input.select().focus();
                        },100);
                    }
                });
                copyBox.find('button').on('click', function() {
                    inputCopy._input.select();
                    document.execCommand("copy");
                });

                Common.Gateway.on('setactionlink', function (url) {
                    inputCopy.setValue(url);
                });
            }

            me.linkGetLink = $('#id-dlg-hyperlink-get-link');
            me.linkGetLink.toggleClass('hidden', !(me.appOptions && me.appOptions.canMakeActionLink));

            me.btnOk = new Common.UI.Button({
                el: $window.find('.primary'),
                disabled: true
            });

            $window.find('.dlg-btn').on('click', _.bind(this.onBtnClick, this));
            me.internalList.on('entervalue', _.bind(me.onPrimary, me));
            $window.on('click', '#id-dlg-hyperlink-get-link', _.bind(me.getLink, me));

            me.externalPanel = $window.find('#id-external-link');
            me.internalPanel = $window.find('#id-internal-link');
            me.emailPanel = $window.find('#id-email-link');

            // R7 [
            if (me && me.options && (me.options.isDesktopApp || (me.options.appOptions && me.options.appOptions.isDesktopApp))) {
                // Показываем кнопку выбора локального файла, чтобы не писать путь к файлу вручную
                var btnSelectFile = $window.find('#id-dlg-hyperlink-internal-select');
                btnSelectFile.removeClass('hidden');
            }
            // R7 ]
        },

        getFocusedComponents: function() {
            return [
                this.inputUrl,
                this.internalList,
                this.inputRange,
                this.inputDisplay,
                this.inputTip,
                this.inputEmail,
                this.inputEmailSubject
            ];
        },

        show: function() {
            Common.UI.Window.prototype.show.apply(this, arguments);
            Common.Utils.InternalSettings.set("sse-dialog-link-visible", true);
        },

        /**
         * Скрыть/показать элементы по типу ссылки
         * @param {HyperlinkType} type
         * @param {string} url
         */
        ShowHideElem: function(type, props) {
            this.externalPanel.toggleClass('hidden', type !== HyperlinkType.WebLink);
            this.internalPanel.toggleClass('hidden', type !== HyperlinkType.RangeLink);
            this.emailPanel.toggleClass('hidden', type !== HyperlinkType.Email);

            var store = this.internalList.store;
            switch (type) {
                case HyperlinkType.Email: {
                    this.btnOk.setDisabled($.trim(this.inputEmail.getValue()) == '');
                    var me = this;
                    _.delay(function(){
                        me.inputEmail.focus();
                    }, 50);
                    break;
                }
                case HyperlinkType.WebLink: {
                    this.btnOk.setDisabled($.trim(this.inputUrl.getValue()) == '');
                    var me = this;
                    _.delay(function(){
                        me.inputUrl.focus();
                    }, 50);
                    break;
                }
                case HyperlinkType.RangeLink: {
                    if (store.length<1 && this.settings) {
                        var sheets = this.settings.sheets,
                            count = sheets.length,
                            arr = [];
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.textSheets,
                            level: 0,
                            index: 0,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: true,
                            isExpanded: false,
                            hasSubItems: true
                        }));
                        for (var i=0; i<count; i++) {
                            !sheets[i].hidden && arr.push(new Common.UI.TreeViewModel({
                                name : sheets[i].name,
                                level: 1,
                                index: i+1,
                                type: 0, // sheet
                                isVisible: false,
                                hasParent: true
                            }));
                        }
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.textNames,
                            level: 0,
                            index: arr.length,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: false,
                            isExpanded: false,
                            hasSubItems: false
                        }));
                        var definedNames = arr[arr.length-1];
                        var ranges = this.settings.ranges,
                            prev_level = 0;
                        count = ranges.length;
                        for (var i=0; i<count; i++) {
                            var range = ranges[i],
                                scope = range.asc_getScope();
                            if (!range.asc_getIsHidden()) {
                                if (prev_level<1)
                                    arr[arr.length-1].set('hasSubItems', true);
                                arr.push(new Common.UI.TreeViewModel({
                                    name : (range.asc_getIsXlnm() && sheets[scope] ? sheets[scope].name + '!' : '') + range.asc_getName(), // add sheet name for print area
                                    level: 1,
                                    index: arr.length,
                                    type: 1, // defined name
                                    isVisible: false,
                                    hasParent: true
                                }));
                                prev_level = 1;
                            }
                        }
                        store.reset(arr);
                        var sheet = props ? (props.asc_getSheet() || props.asc_getLocation()) : this.api.asc_getWorksheetName(this.settings.currentSheet),
                            rec = store.findWhere({name: sheet });
                        if (rec) {
                            this.internalList.expandRecord(rec.get('type') ? definedNames : store.at(0));
                            this.internalList.scrollToRecord(this.internalList.selectRecord(rec));
                        }
                    }
                    var rec = this.internalList.getSelectedRec();
                    this.btnOk.setDisabled(!rec || rec.get('level')==0 || rec.get('type')==0 && $.trim(this.inputRange.getValue())=='');
                    var me = this;
                    _.delay(function(){
                        if (me.inputRange.isDisabled())
                            me.internalList.focus();
                        else
                            me.inputRange.focus();
                    },50);
                    break;
                }
            }
        },

        close: function() {
            Common.Utils.InternalSettings.set("sse-dialog-link-visible", false);
            Common.UI.Window.prototype.close.apply(this, arguments);
        },

        setSettings: function(settings) {
            if (settings) {
                var me = this;
                me.settings = settings;

                /**
                 * Гиперссылка
                 * @type {asc_CHyperlink}
                 */
                const asc_CHyperlink = settings.props;

                const AscHyperlinkType = (asc_CHyperlink) ?
                    asc_CHyperlink.asc_getType() :
                    (Common.Utils.InternalSettings.get("sse-settings-link-type") && settings.allowInternal ?
                        Asc.c_oAscHyperlinkType.RangeLink :
                        Asc.c_oAscHyperlinkType.WebLink
                    );

                const hyperlinkUrl = (asc_CHyperlink && asc_CHyperlink.asc_getHyperlinkUrl()) || '';

                const type = AscHyperlinkType === Asc.c_oAscHyperlinkType.RangeLink ?
                    HyperlinkType.RangeLink :
                    hyperlinkUrl.startsWith("mailto:") ? HyperlinkType.Email : HyperlinkType.WebLink;

                switch (type) {
                    case HyperlinkType.WebLink: {
                        me.btnExternal.toggle(true)
                        break;
                    }
                    case HyperlinkType.Email: {
                        me.btnEmail.toggle(true);
                        const [email, subject] = parseEmailLink(hyperlinkUrl);
                        me.inputEmail.setValue(email);
                        me.inputEmailSubject.setValue(subject);
                        this.btnOk.setDisabled($.trim(this.inputEmail.getValue())=='');
                        break;
                    }
                    case HyperlinkType.RangeLink: {
                        me.btnInternal.toggle(true);
                        break;
                    }
                }


                me.ShowHideElem(type, asc_CHyperlink);
                let defrange = '';
                let autoUpdate = settings.text == '';
                if (asc_CHyperlink) { // add link
                    this.inputDisplay.setValue(settings.isLock ? this.textDefault : asc_CHyperlink.asc_getText());
                    this.inputTip.setValue(asc_CHyperlink.asc_getTooltip());

                    if (type === HyperlinkType.RangeLink) {
                        if (asc_CHyperlink.asc_getSheet()) {
                            this.inputRange.setValue(asc_CHyperlink.asc_getRange());
                            this.dataRangeValid = this.inputRange.getValue();
                            defrange = asc_CHyperlink.asc_getSheet() + '!' +  asc_CHyperlink.asc_getRange();
                        } else {// named range
                            this.inputRange.setDisabled(true);
                            defrange = asc_CHyperlink.asc_getLocation();
                        }
                        autoUpdate = defrange == me.inputDisplay.getValue();

                    } else if (type === HyperlinkType.WebLink) {
                        this.inputUrl.setValue(hyperlinkUrl.replace(new RegExp(" ",'g'), "%20"));
                        this.btnOk.setDisabled($.trim(this.inputUrl.getValue())=='');
                        autoUpdate = me.inputUrl.getValue() == me.inputDisplay.getValue();

                    } else if (type === HyperlinkType.Email) {
                        me.isAutoUpdate = me.inputDisplay.getValue() == createEmailLink(me.inputEmail.getValue(), me.inputEmailSubject.getValue());
                    }
                } else {
                    this.inputDisplay.setValue(settings.isLock ? this.textDefault : settings.text);
                }

                this.inputDisplay.setDisabled(settings.isLock);
                this.isAutoUpdate = !settings.isLock && autoUpdate;
            }
        },

        /**
         * Возращает результат редактирования ссылки после закрытия диалога
         * @returns {Asc.asc_CHyperlink}
         */
        getSettings: function() {
            const props =
                this.options.linkModelType === Asc.CanAddHyperlinkType.Hyperlink
                ? new Asc.asc_CHyperlink()
                : new Asc.HlinkClickCellDto()
            let def_display = "";
            const type = this.btnExternal.isActive()
                ? HyperlinkType.WebLink
                : this.btnInternal.isActive()
                    ? HyperlinkType.RangeLink
                    : HyperlinkType.Email;
            const AscHyperlinkType = (type === HyperlinkType.RangeLink) ?
                Asc.c_oAscHyperlinkType.RangeLink :
                Asc.c_oAscHyperlinkType.WebLink;
            props.asc_setType(AscHyperlinkType);

            switch (type) {
                case HyperlinkType.RangeLink: {
                    var rec = this.internalList.getSelectedRec();
                    if (rec && rec.get('level')>0) {
                        if (rec.get('type')) {// named range
                            props.asc_setSheet(null);
                            props.asc_setLocation(rec.get('name'));
                            def_display = rec.get('name');
                        } else {
                            props.asc_setSheet(rec.get('name'));
                            props.asc_setRange(this.inputRange.getValue());
                            def_display = rec.get('name') + '!' + this.inputRange.getValue();
                        }
                    }
                    break;
                }
                case HyperlinkType.WebLink: {
                    var url = this.inputUrl.getValue().replace(/^\s+|\s+$/g,'');
                    if (this.urlType!==AscCommon.c_oAscUrlType.Unsafe && ! /(((^https?)|(^ftp)):\/\/)|(^mailto:)/i.test(url) )
                        url = ( (this.urlType==AscCommon.c_oAscUrlType.Email) ? 'mailto:' : 'http://' ) + url;
                    url = url.replace(new RegExp("%20",'g')," ");
                    props.asc_setHyperlinkUrl(url);
                    def_display = url;
                    break;
                }
                case HyperlinkType.Email: {
                    var email = this.inputEmail.getValue();
                    if (email.startsWith('mailto:')) {
                        email = email.replace('mailto:', '');
                    }
                    const subject = this.inputEmailSubject.getValue();
                    const value = createEmailLink(email, subject);
                    props.asc_setHyperlinkUrl(value);
                    def_display = value;
                    break;
                }
            }


            if (this.inputDisplay.isDisabled())
                props.asc_setText(null);
            else {
                if (_.isEmpty(this.inputDisplay.getValue()) || AscHyperlinkType === Asc.c_oAscHyperlinkType.WebLink && this.isAutoUpdate)
                    this.inputDisplay.setValue(def_display);
                props.asc_setText(this.inputDisplay.getValue());
            }

            props.asc_setTooltip(this.inputTip.getValue());

            return props;
        },

        onBtnClick: function(event) {
            this._handleInput(event.currentTarget.attributes['result'].value);
        },

        onPrimary: function(event) {
            this._handleInput('ok');
            return false;
        },

        _handleInput: function(state) {
            if (this.options.handler) {
                if (state == 'ok') {
                    const isValidUrl = (this.btnExternal.isActive()) ? this.inputUrl.checkValidate() : true;
                    const isValidRange = (this.btnInternal.isActive()) ? this.inputRange.checkValidate() : true;
                    const isValidEmail = (this.btnEmail.isActive()) ? this.inputEmail.checkValidate() : true;
                    const isValidDisplay = this.inputDisplay.checkValidate();

                    if (isValidUrl !== true)  {
                        this.inputUrl.focus();
                        this.isInputFirstChange_url = true;
                        return;
                    }
                    if (isValidEmail !== true)  {
                        this.inputEmail.focus();
                        this.isInputFirstChange_email = true;
                        return;
                    }
                    if (isValidRange !== true)  {
                        this.inputRange.focus();
                        this.isInputFirstChange_range = true;
                        return;
                    }
                    if (isValidDisplay !== true) {
                        this.inputDisplay.focus();
                        return;
                    }
                    !this.settings.props && Common.Utils.InternalSettings.set("sse-settings-link-type", this.btnInternal.isActive()); // save last added hyperlink
                }

                this.options.handler.call(this, this, state);
            }

            this.close();
        },

        onLinkTypeClick: function(type, btn, event) {
            this.ShowHideElem(type);
            if (this.isAutoUpdate) {
                switch (type) {
                    case HyperlinkType.RangeLink: {
                        var rec = this.internalList.getSelectedRec(),
                        list = rec && rec.get('level') ? rec.get('name') : '';
                        if (rec && rec.get('type')==1) {
                            this.inputDisplay.setValue(list);
                        } else {
                            var val = this.inputRange.getValue();
                            this.inputDisplay.setValue(list + (list!=='' && val!=='' ? '!' : '') + val);
                        }
                        break;
                    }
                    case HyperlinkType.WebLink: {
                        this.inputDisplay.setValue(this.inputUrl.getValue());
                        break;
                    }
                    case HyperlinkType.Email: {
                        const email = this.inputEmail.getValue();
                        const subject = this.inputEmailSubject.getValue();
                        if (email) {
                            this.inputDisplay.setValue(createEmailLink(email, subject));
                        }
                        break;
                    }
                }
            }
        },

        onSelectItem: function(picker, item, record, e){
            this.btnOk.setDisabled(record.get('level')==0 || record.get('type')==0 && $.trim(this.inputRange.getValue())=='');
            this.inputRange.setDisabled(record.get('type')==1 || record.get('level')==0);
            if (this.isAutoUpdate) {
                var list = record.get('level') ? record.get('name') : '';
                if (record.get('type')==1) {
                    this.inputDisplay.setValue(list);
                } else {
                    var val = this.inputRange.getValue();
                    this.inputDisplay.setValue(list + ((list!=='' && val!=='') ? '!' : '') + val);
                }
            }
            this.linkGetLink.toggleClass('disabled', record.get('level')==0);
        },

        getLink: function(btn) {
            if (btn.cmpEl && btn.cmpEl.parent().hasClass('open')) return;

            var record = this.internalList.getSelectedRec();
            if (record && record.get('level')) {
                var name = record.get('name');
                if (record.get('type')==1) {
                    this.inputDisplay.setValue(name);
                } else {
                    var val = this.inputRange.getValue();
                    name = this.api.asc_getEscapeSheetName(name);
                    name = (name + ((name!=='' && val!=='') ? '!' : '') + val);
                }
                name && Common.Gateway.requestMakeActionLink({
                    action: {
                        type: "internallink", data: name
                    }
                });
            }
        },

        onSelectData: function() {
            var me = this;
            if (me.api) {
                var handlerDlg = function(dlg, result) {
                    if (result == 'ok') {
                        me.dataRangeValid = dlg.getSettings();
                        var idx = me.dataRangeValid.indexOf('!');
                        (idx>=0) && (me.dataRangeValid = me.dataRangeValid.substring(idx+1, me.dataRangeValid.length));
                        var rec = me.internalList.store.findWhere({name: me.api.asc_getWorksheetName(me.api.asc_getActiveWorksheetIndex()) });
                        if (rec) {
                            me.internalList.expandRecord(me.internalList.store.at(0));
                            me.internalList.scrollToRecord(me.internalList.selectRecord(rec));
                        }
                        me.inputRange.setValue(me.dataRangeValid);
                        me.inputRange.checkValidate();
                        me.isAutoUpdate && me.inputDisplay.setValue(me.internalList.getSelectedRec().get('name') + (me.dataRangeValid!=='' ? '!' + me.dataRangeValid : ''));
                        me.btnOk.setDisabled($.trim(me.dataRangeValid)=='');
                    }
                };

                var win = new SSE.Views.CellRangeDialog({
                    handler: handlerDlg
                }).on('close', function() {
                    me.show();
                    _.delay(function(){
                        me.inputRange.focus();
                    },1);
                    _.delay(function(){
                        me.api.asc_showWorksheet(me.settings.currentSheet);
                    },1);
                });

                me.api.asc_showWorksheet(me.internalList.getSelectedRec().get('index')-1);

                var xy = me.$window.offset();
                me.hide();
                win.show(xy.left + 160, xy.top + 125);
                win.setSettings({
                    api     : me.api,
                    range   : (!_.isEmpty(me.inputRange.getValue()) && (me.inputRange.checkValidate()==true)) ? me.inputRange.getValue() : me.dataRangeValid,
                    type    : Asc.c_oAscSelectionDialogType.Chart
                });
            }
        },

        textSelect:         'Select', // R7
        textTitle:          'Hyperlink Settings',
        textInternalLink:   'Place in Document',
        textExternalLink:   'Web Link',
        textEmail:          'E-mail',
        textEmailSubject:   'Subject',
        textEmptyLink:      'Enter link here',
        textEmptyDesc:      'Enter caption here',
        textEmptyTooltip:   'Enter tooltip here',
        strSheet:           'Sheet',
        strRange:           'Range',
        strDisplay:         'Display',
        textTipText:        'Screen Tip Text',
        strLinkTo:          'Link To',
        txtEmpty:           'This field is required',
        textInvalidRange:   'ERROR! Invalid cells range',
        txtNotUrl:          'This field should be a URL in the format \"http://www.example.com\"',
        textDefault:        'Selected range',
        textSheets:         'Sheets',
        textNames:          'Defined names',
        textGetLink: 'Get Link',
        textCopy: 'Copy',
        textSelectData: 'Select data',
        txtSizeLimit: 'This field is limited to 2083 characters'
    }, SSE.Views.HyperlinkSettingsDialog || {}))
});
