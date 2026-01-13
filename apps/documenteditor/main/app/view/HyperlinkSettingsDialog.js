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
 *  Created by Alexander Yuzhin on 2/20/14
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
    'common/main/lib/component/Window'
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

    DE.Views.HyperlinkSettingsDialog = Common.UI.Window.extend(_.extend({
        options: {
            width: 350,
            style: 'min-width: 230px;',
            cls: 'modal-dlg',
            id: 'window-hyperlink',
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
                        '<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-external">', this.textExternal,'</button>',
                (isHlinkClick ? '' : `<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-internal">${this.textInternal}</button>`),
                        '<button type="button" class="btn btn-text-default auto" id="id-dlg-hyperlink-email">', this.textEmail,'</button>',
                    '</div>',
                    // Вкладка External
                    '<div id="id-external-link">',
                        '<div class="input-row">',
                            '<label for="id-dlg-hyperlink-url-input">' + this.textUrl + '</label>',
                        '</div>',
                        // R7 '<div id="id-dlg-hyperlink-url" class="input-row" style="margin-bottom: 5px; flex-grow: 1;"></div>',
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
                            '<label>' + this.textUrl + '</label>',
                        '</div>',
                        '<div id="id-dlg-hyperlink-list" style="width:100%; height: 171px;"></div>',
                    '</div>'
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
                            '<label for="id-dlg-hyperlink-display-input">' + this.textDisplay + '</label>',
                        '</div>',
                        '<div id="id-dlg-hyperlink-display" class="input-row" style="margin-bottom: 5px;"></div>'
                    ].join(''),
                    // Поле Текст подсказки
                    '<div class="input-row">',
                        '<label for="id-dlg-hyperlink-tip-input">' + this.textTooltip + '</label>',
                    '</div>',
                    '<div id="id-dlg-hyperlink-tip" class="input-row" style="margin-bottom: 5px;"></div>',
                '</div>'
            ].join('');

            this.options.tpl = _.template(this.template)(this.options);
            this.api = this.options.api;
            this._originalProps = null;
            this.urlType = AscCommon.c_oAscUrlType.Invalid;

            Common.UI.Window.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.UI.Window.prototype.render.call(this);

            const me = this;
            const $window = this.getChild();
            const isHlinkClick =
                this.options.modelType === Asc.CanAddHyperlinkType.HlinkClick;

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

            if (!isHlinkClick) {
                // Переключатель вкладки Internal
                me.btnInternal = new Common.UI.Button({
                    el: $('#id-dlg-hyperlink-internal'),
                    enableToggle: true,
                    toggleGroup: 'hyperlink-type',
                    allowDepress: false
                });
                me.btnInternal.on('click', _.bind(me.onLinkTypeClick, me, HyperlinkType.InternalLink));
            }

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
         */
        ShowHideElem: function(type) {
            this.externalPanel.toggleClass('hidden', type !== HyperlinkType.WebLink);
            this.internalPanel.toggleClass('hidden', type !== HyperlinkType.InternalLink);
            this.emailPanel.toggleClass('hidden', type !== HyperlinkType.Email);

            var store = this.internalList.store;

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
                    if (store.length < 1) {
                        var anchors = this.api.asc_GetHyperlinkAnchors(),
                            count = anchors.length,
                            prev_level = 0,
                            header_level = 0,
                            arr = [];
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.txtBeginning,
                            level: 0,
                            index: 0,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: true,
                            hasSubItems: false
                        }));
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.txtHeadings,
                            level: 0,
                            index: 1,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: false,
                            type: Asc.c_oAscHyperlinkAnchor.Heading,
                            hasSubItems: false
                        }));

                        const currentLevels = {};
                        for (let i= 0; i < count; i++) {
                            // Ранее определяли уровень используя anchors[i].asc_GetHeadingLevel()+1
                            // проблема заключается в том, что данный уровень берется из OutlineLvl - он дефолтно
                            // задается через стили заголовка(например 3) и если нет родителей(например удалили) в иерархии выше
                            // то отступ сильно большой в табе "Место в документе"
                            // поэтому требуется пересчет уровня на основе выше стоящих элементов

                            let hasParent = true;
                            const currentAnchor = anchors[i];
                            const precedingAnchors = anchors.slice(0, i + 1);

                            const nearestParentAnchor = precedingAnchors
                                .filter(candidate => candidate.Lvl < currentAnchor.Lvl)
                                .reduce((nearest, candidate) => {
                                    if (!nearest) {
                                        return candidate;
                                    }
                                    return candidate.Lvl > nearest.Lvl ? candidate : nearest;
                                }, null);

                            const parentParagraphIndex = nearestParentAnchor?.Paragraph?.GetIndex();
                            const resolvedParentLevel = nearestParentAnchor
                                ? (currentLevels[parentParagraphIndex] ?? nearestParentAnchor.Lvl + 1)
                                : 0;
                            
                            const level = resolvedParentLevel + 1;
                            currentLevels[i] = level;
                            
                            if (currentAnchor.asc_GetType() === Asc.c_oAscHyperlinkAnchor.Heading) {
                                if (level > prev_level) {
                                    arr[arr.length-1].set('hasSubItems', true);
                                }
                                
                                if (level <= header_level) {
                                    header_level = level;
                                    hasParent = false;
                                }
                                
                                arr.push(new Common.UI.TreeViewModel({
                                    name : currentAnchor.asc_GetHeadingText(),
                                    level: level,
                                    index: i+2,
                                    hasParent: hasParent,
                                    type: Asc.c_oAscHyperlinkAnchor.Heading,
                                    headingParagraph: currentAnchor.asc_GetHeadingParagraph()
                                }));
                                prev_level = level;
                            }
                        }
                        arr.push(new Common.UI.TreeViewModel({
                            name : this.txtBookmarks,
                            level: 0,
                            index: arr.length,
                            hasParent: false,
                            isEmptyItem: false,
                            isNotHeader: false,
                            type: Asc.c_oAscHyperlinkAnchor.Bookmark,
                            hasSubItems: false
                        }));

                        prev_level = 0;
                        for (var i=0; i<count; i++) {
                            var anchor = anchors[i],
                                hasParent = true;
                            if (anchor.asc_GetType()== Asc.c_oAscHyperlinkAnchor.Bookmark){
                                if (prev_level<1)
                                    arr[arr.length-1].set('hasSubItems', true);
                                arr.push(new Common.UI.TreeViewModel({
                                    name : anchor.asc_GetBookmarkName(),
                                    level: 1,
                                    index: arr.length,
                                    hasParent: false,
                                    type: Asc.c_oAscHyperlinkAnchor.Bookmark
                                }));
                                prev_level = 1;
                            }
                        }
                        store.reset(arr);
                        this.internalList.collapseAll();
                    }
                    var rec = this.internalList.getSelectedRec();
                    this.btnOk.setDisabled(!rec || rec.get('level')==0 && rec.get('index')>0);
                    var me = this;
                    _.delay(function(){
                        me.inputDisplay.focus();
                    },50);
                    break;
            }
        },

        /**
         * Переключение вкладок
         * @param {HyperlinkType} type
         * @param {never} btn
         * @param {never} event
         */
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
                        this.inputDisplay.setValue(rec && (rec.get('level') || rec.get('index')==0) ? rec.get('name') : '');
                }

                this.isTextChanged = true;
            }
        },

        onSelectItem: function(picker, item, record, e){
            this.btnOk.setDisabled(record.get('level')==0 && record.get('index')>0);
            if (this.isAutoUpdate) {
                this.inputDisplay.setValue((record.get('level') || record.get('index')==0) ? record.get('name') : '');
                this.isTextChanged = true;
            }
        },

        show: function() {
            Common.UI.Window.prototype.show.apply(this, arguments);
        },

        /**
         * Открытие диалога
         * @param {Asc.CHyperlinkProperty} props
         */
        setSettings: function (props) {
            if (props) {
                const me = this;

                const bookmark = props.get_Bookmark();

                let type = (bookmark === null || bookmark=='') ? ((props.get_Value() || !Common.Utils.InternalSettings.get("de-settings-link-type")) ? HyperlinkType.WebLink : HyperlinkType.InternalLink) : HyperlinkType.InternalLink;

                if (type === HyperlinkType.WebLink && props.get_Value().startsWith("mailto:")) {
                    type = HyperlinkType.Email;
                }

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
                        const [email, subject] = parseEmailLink(props.get_Value());
                        me.inputEmail.setValue(email);
                        me.inputEmailSubject.setValue(subject);
                        this.btnOk.setDisabled($.trim(this.inputEmail.getValue())=='');
                        break;

                    case HyperlinkType.InternalLink:
                        me.btnInternal.toggle(true);

                        if (props.is_TopOfDocument())
                            this.internalList.selectByIndex(0);
                        else if (props.is_Heading()) {
                            var rec = this.internalList.store.findWhere({type: Asc.c_oAscHyperlinkAnchor.Heading, headingParagraph: props.get_Heading() });
                            if (rec) {
                                this.internalList.expandRecord(this.internalList.store.at(1));
                                this.internalList.scrollToRecord(this.internalList.selectRecord(rec));
                            }
                        } else {
                            var rec = this.internalList.store.findWhere({type: Asc.c_oAscHyperlinkAnchor.Bookmark, name: bookmark});
                            if (rec) {
                                this.internalList.expandRecord(this.internalList.store.findWhere({type: Asc.c_oAscHyperlinkAnchor.Bookmark, level: 0}));
                                this.internalList.scrollToRecord(this.internalList.selectRecord(rec));
                            }
                        }
                        var rec = this.internalList.getSelectedRec();
                        this.btnOk.setDisabled(!rec || rec.get('level')==0 && rec.get('index')>0);

                        break;

                    default:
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
                this.ShowHideElem(type);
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
                    : (this.btnInternal !== undefined && this.btnInternal.isActive())
                        ? HyperlinkType.InternalLink
                        : HyperlinkType.Email;

            switch (type) {
                case HyperlinkType.WebLink: {
                    let url = $.trim(me.inputUrl.getValue());

                    if (me.urlType !== AscCommon.c_oAscUrlType.Unsafe && ! /(((^https?)|(^ftp)):\/\/)|(^mailto:)/i.test(url) )
                        url = ( (me.urlType==AscCommon.c_oAscUrlType.Email) ? 'mailto:' : 'http://' ) + url;

                    url = url.replace(new RegExp("%20",'g')," ");
                    props.put_Value(url);

                    props.put_Bookmark(null);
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
                    const rec = this.internalList.getSelectedRec();
                    if (rec) {
                        props.put_Bookmark(rec.get('name'));
                        if (rec.get('index')==0)
                            props.put_TopOfDocument();
                        var para = rec.get('headingParagraph');
                        if (para)
                            props.put_Heading(para);
                        display = rec.get('name');
                    }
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
                    } else if (
                        this.btnInternal !== undefined && this.btnInternal.isActive()
                    ) { // InternalLink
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

                    if (this._originalProps !== null) {
                        (!this._originalProps.get_Bookmark() && !this._originalProps.get_Value()) && Common.Utils.InternalSettings.set("de-settings-link-type", this.btnInternal.isActive()); // save last added hyperlink
                    }
                }

                this.options.handler.call(this, this, state);
            }

            this.close();
        },
        textSelect:         'Select', // R7
        textUrl:            'Link to',
        textDisplay:        'Display',
        txtEmpty:           'This field is required',
        txtNotUrl:          'This field should be a URL in the format \"http://www.example.com\"',
        textTooltip:        'ScreenTip text',
        textDefault:        'Selected text',
        textTitle:          'Hyperlink Settings',
        textExternal:       'External Link',
        textInternal:       'Place in Document',
        textEmail:          'E-mail',
        textEmailSubject:   'Subject',
        txtBeginning: 'Beginning of document',
        txtHeadings: 'Headings',
        txtBookmarks: 'Bookmarks',
        txtSizeLimit: 'This field is limited to 2083 characters'
    }, DE.Views.HyperlinkSettingsDialog || {}))
});
