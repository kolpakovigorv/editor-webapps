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
 *  Created by Julia Radzhabova on 4/19/14
 *  Copyright (c) 2018 Ascensio System SIA. All rights reserved.
 *
 */


if (window.Common === undefined) {
    window.Common = {};
}

define([
    'common/OpenFileFilters',
    'common/main/lib/util/utils',
    'common/main/lib/component/InputField',
    'common/main/lib/component/Window',
    'common/main/lib/component/TreeView'
], function (openFileFilters) { 'use strict';

    /**
     * Тип ссылки
     * @enum {0|1|2}
     */
    const HyperlinkType = Object.freeze({
        /** Внутреняя */
        InternalLink: 0,
        /** Гиперссылка */
        WebLink: 1,
        /** Почта */
        Email: 2
    });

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

    PE.Views.HyperlinkSettingsDialog = Common.UI.Window.extend(_.extend({
        options: {
            width: 350,
            style: 'min-width: 230px;',
            cls: 'modal-dlg',
            id: 'window-hyperlink-settings',
            buttons: [
                Common.UI.WindowDefaultButtons.OK,
                Common.UI.WindowDefaultButtons.CANCEL,
            ],
        },

        initialize : function(options) {
            _.extend(this.options, {
                title: this.textTitle,
                modelType: Asc.CanAddHyperlinkType.Hyperlink,
            }, options || {});

            const isHlinkClick =
                this.options.modelType === Asc.CanAddHyperlinkType.HlinkClick;

            this.template = [
                '<div class="box" style="height: 319px;">',
                    // Переключатель вкладок
                    '<div class="input-row" style="margin-bottom: 10px;">',
                        '<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-external">', this.textExternalLink,'</button>',
                        (isHlinkClick ? '' : `<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-internal">${this.textInternalLink}</button>`),

                        '<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-email">', this.textEmail,'</button>',
                    '</div>',
                    // Вкладка External
                    '<div id="id-external-link">',
                        '<div class="input-row">',
                            '<label for="id-dlg-hyperlink-url-input">' + this.strLinkTo + '</label>',
                        '</div>',
                        // '<div id="id-dlg-hyperlink-url" class="input-row" style="margin-bottom: 5px;"></div>',
                        // R7 [
                        '<div style="display: flex; flex-direction: row; gap: 10px; justify-content: space-between;">',
                            '<div id="id-dlg-hyperlink-url" class="input-row" style="margin-bottom: 5px; flex-grow: 1;"></div>',
                            '<button type="button" class="btn btn-text-default auto hidden" id="id-dlg-hyperlink-internal-select">', this.textSelect,'</button>',
                        '</div>',
                         // R7 ]
                    '</div>',
                    // Вкладка Internal
                    isHlinkClick ? '' : [
                    '<div id="id-internal-link">',
                        '<div class="input-row">',
                            '<label>' + this.strLinkTo + '</label>',
                        '</div>',
                        '<div id="id-dlg-hyperlink-list" style="width:100%; height: 171px;"></div>',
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
                    '<div id="id-dlg-hyperlink-display" class="input-row" style="margin-bottom: 5px;"></div>',
                    ].join(''),
                    // Поле Текст подсказки
                    '<div class="input-row">',
                        '<label for="id-dlg-hyperlink-tip-input">' + this.textTipText + '</label>',
                    '</div>',
                    '<div id="id-dlg-hyperlink-tip" class="input-row" style="margin-bottom: 5px;"></div>',
                '</div>'
            ].join('');

            this.options.tpl = _.template(this.template)(this.options);
            this.api = this.options.api;
            this.urlType = AscCommon.c_oAscUrlType.Invalid;
            this._originalProps = null;

            Common.UI.Window.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.UI.Window.prototype.render.call(this);

            const me = this
            const $window = this.getChild();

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
            me.btnInternal.on('click', _.bind(me.onLinkTypeClick, me, HyperlinkType.InternalLink));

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
                me.isInputFirstChange && me.inputUrl.showError();
                me.isInputFirstChange = false;
                var val = $(e.target).val();
                if (me.isAutoUpdate) {
                    me.inputDisplay.setValue(val);
                    me.isTextChanged = true;
                }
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
                me.isInputFirstChange && me.inputEmail.showError();
                me.isInputFirstChange = false;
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
                me.isInputFirstChange && me.inputEmail.showError();
                me.isInputFirstChange = false;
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

            // Добавление поля Отображать
            me.inputDisplay = new Common.UI.InputField({
                el          : $('#id-dlg-hyperlink-display'),
                allowBlank  : true,
                validateOnBlur: false,
                style       : 'width: 100%;'
            }).on('changed:after', function() {
                me.isTextChanged = true;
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

            me.btnOk = new Common.UI.Button({
                el: $window.find('.primary')
            });

            $window.find('.dlg-btn').on('click', _.bind(this.onBtnClick, this));
            me.internalList.on('entervalue', _.bind(me.onPrimary, me));
            me.externalPanel = $window.find('#id-external-link');
            me.internalPanel = $window.find('#id-internal-link');
            me.emailPanel = $window.find('#id-email-link');

            // R7 [
            if (me && me.options && me.options.appConfig && me.options.appConfig.isDesktopApp) {
                // Показываем кнопку выбора локального файла, чтобы не писать путь к файлу вручную
                var btnSelectFile = $window.find('#id-dlg-hyperlink-internal-select');
                btnSelectFile.removeClass('hidden');
            }
            // R7 ]

            this.ShowHideElem(HyperlinkType.WebLink);
        },

        getFocusedComponents: function() {
            return [this.inputUrl, this.internalList, this.inputDisplay, this.inputTip];
        },

        /**
         * Скрыть/показать элементы по типу ссылки
         * @param {HyperlinkType} type
         * @param {string} url
         */
        ShowHideElem: function(type, url) {
            this.externalPanel.toggleClass('hidden', type !== HyperlinkType.WebLink);
            this.internalPanel.toggleClass('hidden', type !== HyperlinkType.InternalLink);
            this.emailPanel.toggleClass('hidden', type !== HyperlinkType.Email);

            switch (type) {
                case HyperlinkType.Email:
                    this.btnOk.setDisabled($.trim(this.inputEmail.getValue()) == '');
                    var me = this;
                    _.delay(function(){
                        me.inputEmail.focus();
                    }, 50);
                    break;

                case HyperlinkType.WebLink:
                    this.btnOk.setDisabled($.trim(this.inputUrl.getValue()) == '');
                    var me = this;
                    _.delay(function(){
                        me.inputUrl.focus();
                    }, 50);
                    break;

                case HyperlinkType.InternalLink:
                    if (url===null || url===undefined || url=='' ) {
                        url = "ppaction://hlinkshowjump?jump=firstslide";
                    }

                    const store = this.internalList.store;
                    if (store.length < 1) {
                        const arr = [];
                        let i = 0;
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.txtFirst,
                            level: 0,
                            index: i++,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: true,
                            hasSubItems: false,
                            type: "showjump?jump=firstslide",
                            tiptext: this.txtFirst,
                            selected: url == "ppaction://hlinkshowjump?jump=firstslide"
                        }));
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.txtLast,
                            level: 0,
                            index: i++,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: true,
                            hasSubItems: false,
                            type: "showjump?jump=lastslide",
                            tiptext: this.txtLast,
                            selected: url == "ppaction://hlinkshowjump?jump=lastslide"
                        }));
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.txtNext,
                            level: 0,
                            index: i++,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: true,
                            hasSubItems: false,
                            type: "showjump?jump=nextslide",
                            tiptext: this.txtNext,
                            selected: url == "ppaction://hlinkshowjump?jump=nextslide"
                        }));
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.txtPrev,
                            level: 0,
                            index: i++,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: true,
                            hasSubItems: false,
                            type: "showjump?jump=previousslide",
                            tiptext: this.txtPrev,
                            selected: url == "ppaction://hlinkshowjump?jump=previousslide"
                        }));
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.textSlides,
                            level: 0,
                            index: i++,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: true,
                            hasSubItems: this.api.getCountPages()>0
                        }));

                        let mask = "ppaction://hlinksldjumpslide";
                        let indSlide = url.indexOf(mask);
                        let slideNum = (0 == indSlide) ? parseInt(url.substring(mask.length)) : -1;

                        for (let pageNum=0; pageNum<this.api.getCountPages(); pageNum++) {
                            arr.push(new Common.UI.TreeViewModel({
                                name : this.txtSlide + ' ' + (pageNum+1),
                                level: 1,
                                index: arr.length,
                                hasParent: false,
                                isEmptyItem: false,
                                isNotHeader: true,
                                hasSubItems: false,
                                type: 'sldjumpslide' + pageNum,
                                tiptext: this.txtSlide + ' ' + (pageNum+1),
                                selected: pageNum==slideNum
                            }));
                        }
                        store.reset(arr);
                    const rec = this.internalList.getSelectedRec();
                    rec && this.internalList.scrollToRecord(rec);
                    this.btnOk.setDisabled(!rec || rec.get('index')==4);
                    var me = this;
                    _.delay(function(){
                        me.inputDisplay.focus();
                    },50);
                    break;
                }
            }
        },

        onLinkTypeClick: function(type, btn, event) {
            this.ShowHideElem(type);
            if (this.isAutoUpdate) {
                switch (type) {
                    case HyperlinkType.Email:
                        if (this.inputEmail.getValue()) {
                            this.inputDisplay.setValue(
                                createEmailLink(this.inputEmail.getValue(), this.inputEmailSubject.getValue())
                            );
                        }
                        break;
                    case HyperlinkType.WebLink:
                        this.inputDisplay.setValue(this.inputUrl.getValue());
                        break;
                    case HyperlinkType.InternalLink:
                        var rec = this.internalList.getSelectedRec();
                        this.inputDisplay.setValue(rec && (rec.get('level') || rec.get('index')<4) ? rec.get('name') : '');
                        break;
                }
                this.isTextChanged = true;
            }
        },

        onSelectItem: function(picker, item, record, e){
            if (!record) return;
            this.btnOk.setDisabled(record.get('index')==4);
            if (this.isAutoUpdate) {
                this.inputDisplay.setValue((record.get('level') || record.get('index')<4) ? record.get('name') : '');
                this.isTextChanged = true;
            }
        },

        /**
         * Открытие диалога
         * @param {Asc.CHyperlinkProperty} props
         */
        setSettings: function (props) {
            if (props) {
                const me = this;

                const type = me.parseUrl(props.get_Value());

                switch (type) {
                    case HyperlinkType.WebLink:
                        me.btnExternal.toggle(true);

                        if (props.get_Value()) {
                            me.inputUrl.setValue(props.get_Value().replace(new RegExp(" ",'g'), "%20"));
                        } else {
                            me.inputUrl.setValue('');
                        }
                        this.btnOk.setDisabled($.trim(this.inputUrl.getValue())=='');
                        break;

                    case HyperlinkType.Email:
                        me.btnEmail.toggle(true);
                        const [email, subject] = props.get_Value()
                            .replace(new RegExp("mailto:",'g'), "")
                            .split('?subject=');
                        me.inputEmail.setValue(email);
                        me.inputEmailSubject.setValue(subject);
                        this.btnOk.setDisabled($.trim(this.inputEmail.getValue())=='');
                        break;

                    case HyperlinkType.InternalLink:
                        me.btnInternal.toggle(true);
                        break;
                }

                if (props.get_Text() !== null) {
                    const displayValue = props.get_Text();
                    me.inputDisplay.setValue(displayValue);
                    me.inputDisplay.setDisabled(false);
                    me.isAutoUpdate = displayValue == '';
                    if (type == HyperlinkType.WebLink) {
                        me.isAutoUpdate = me.inputUrl.getValue() == displayValue
                    } else if (type == HyperlinkType.Email) {
                        me.isAutoUpdate = displayValue == createEmailLink(me.inputEmail.getValue(), me.inputEmailSubject.getValue());
                    }
                } else {
                    me.inputDisplay.setValue(this.textDefault);
                    me.inputDisplay.setDisabled(true);
                }

                this.isTextChanged = false;

                me.inputTip.setValue(props.get_ToolTip());
                me._originalProps = props;
                this.ShowHideElem(type, props.get_Value());
            }
        },

        /**
         * Возращает результат редактирования ссылки после закрытия диалога
         * @returns {Asc.CHyperlinkProperty}
         */
        getSettings: function () {
            const me = this;
            const LinkDto = this.options.modelType === Asc.CanAddHyperlinkType.HlinkClick
                ? Asc.HlinkClickDto
                : Asc.CHyperlinkProperty;
            const props = new LinkDto();
            let display = '';
            const type = this.btnExternal.isActive()
                                ? HyperlinkType.WebLink
                                : this.btnInternal.isActive()
                                    ? HyperlinkType.InternalLink
                                    : HyperlinkType.Email;

            switch (type) {
                case HyperlinkType.WebLink: {
                    let url = $.trim(me.inputUrl.getValue());

                    if (me.urlType !== AscCommon.c_oAscUrlType.Unsafe && ! /(((^https?)|(^ftp)):\/\/)|(^mailto:)/i.test(url) )
                        url = ( (me.urlType==AscCommon.c_oAscUrlType.Email) ? 'mailto:' : 'http://' ) + url;

                    url = url.replace(new RegExp("%20",'g')," ");
                    props.put_Value(url);

                    display = url;
                    break;
                }
                case HyperlinkType.Email: {
                    let email = this.inputEmail.getValue();
                    if (email.startsWith('mailto:')) {
                        email = email.replace('mailto:', '');
                    }
                    const subject = this.inputEmailSubject.getValue();
                    const value = createEmailLink(email, subject);
                    props.put_Value(value);
                    display = value;
                    props.put_Bookmark(null);
                    break;
                }
                case HyperlinkType.InternalLink: {
                    let url = "ppaction://hlink";
                    let tip = '';
                    const txttip = me.inputTip.getValue();
                    const rec = this.internalList.getSelectedRec();
                    if (rec) {
                        url = url + rec.get('type');
                        tip = rec.get('tiptext');
                    }
                    props.put_Value(url);
                    props.put_ToolTip(_.isEmpty(txttip) ? tip : txttip);
                    display = tip;
                    break;
                }
            }

            if (!me.inputDisplay.isDisabled() && ( me.isTextChanged || _.isEmpty(me.inputDisplay.getValue()))) {
                if (
                    _.isEmpty(me.inputDisplay.getValue())
                    || (type==HyperlinkType.WebLink || type==HyperlinkType.Email)
                    && me.isAutoUpdate
                ) {
                    me.inputDisplay.setValue(display);
                }
                props.put_Text(me.inputDisplay.getValue());
            } else {
                props.put_Text(null);
            }

            props.put_ToolTip(me.inputTip.getValue());

            if (this._originalProps !== null) {
                props.put_InternalHyperlink(me._originalProps.get_InternalHyperlink());
            }

            return props;
        },

        onBtnClick: function(event) {
            if (event.currentTarget && event.currentTarget.attributes['result'])
                this._handleInput(event.currentTarget.attributes['result'].value);
        },

        onPrimary: function(event) {
            this._handleInput('ok');
            return false;
        },

        _handleInput: function(state) {
            if (this.options.handler) {
                if (state == 'ok') {
                    if (this.btnExternal.isActive()) {// WebLink
                        if (this.inputUrl.checkValidate() !== true)  {
                            this.isInputFirstChange = true;
                            this.inputUrl.focus();
                            return;
                        }
                    } else if (this.btnInternal.isActive()) {// InternalLink
                        var rec = this.internalList.getSelectedRec();
                        if (!rec || rec.get('level')==0 && rec.get('index')>0)
                            return;
                    } else if (this.btnEmail.isActive()) {// EMail
                        if (this.inputEmail.checkValidate() !== true)  {
                            this.isInputFirstChange = true;
                            this.inputEmail.focus();
                            return;
                        }
                    }
                    if (this.inputDisplay.checkValidate() !== true) {
                        this.inputDisplay.focus();
                        return;
                    }

                    if (this._originalProps != null && !this._originalProps.get_Value()) {
                        Common.Utils.InternalSettings.set("pe-settings-link-type", this.btnInternal.isActive());
                    }
                }

                this.options.handler.call(this, this, state);
            }

            this.close();
        },



        parseUrl: function(url) {
            if (url===null || url===undefined || url=='' )
                return Common.Utils.InternalSettings.get("pe-settings-link-type") ? HyperlinkType.InternalLink : HyperlinkType.WebLink;

            var indAction = url.indexOf("ppaction://hlink");
            if (0 == indAction)
            {
                return HyperlinkType.InternalLink;
            } else  {
                this.inputUrl.setValue(url ? url.replace(new RegExp(" ",'g'), "%20") : '');
                if (url.startsWith("mailto:")) {
                    return HyperlinkType.Email;
                }
                return HyperlinkType.WebLink;
            }
        },

        textTitle:          'Hyperlink Settings',
        textInternalLink:   'Place in Document',
        textExternalLink:   'External Link',
        textEmail:          'E-mail',
        textEmailSubject:   'Subject',
        textEmptyLink:      'Enter link here',
        textEmptyDesc:      'Enter caption here',
        textEmptyTooltip:   'Enter tooltip here',
        txtSlide:           'Slide',
        strDisplay:         'Display',
        textTipText:        'Screen Tip Text',
        strLinkTo:          'Link To',
        txtEmpty:           'This field is required',
        txtNotUrl:          'This field should be a URL in the format \"http://www.example.com\"',
        txtNext:            'Next Slide',
        txtPrev:            'Previous Slide',
        txtFirst:           'First Slide',
        txtLast:            'Last Slide',
        textDefault:        'Selected text',
        textSlides: 'Slides',
        txtSizeLimit: 'This field is limited to 2083 characters'
    }, PE.Views.HyperlinkSettingsDialog || {}))
});
