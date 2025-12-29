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
 *  ExternalOleEditor.js
 *
 *  Created by Julia Radzhabova on 3/10/22
 *  Copyright (c) 2022 Ascensio System SIA. All rights reserved.
 *
 */

if (window.Common === undefined) {
    window.Common = {};
}

Common.Controllers = Common.Controllers || {};

/**
 * Контроллер встроенного редактора таблиц Ole-объектов
 * Содержит слушатели событий и основные методы, управляющие поведением редактора
 */
define([
    'core',
    'common/main/lib/view/ExternalOleEditor'
], function () { 'use strict';
    Common.Controllers.ExternalOleEditor = Backbone.Controller.extend(_.extend((function() {
        const permissions = {
            edit: true,
            download: false,
            chat: false,
            comment: false,
            print: false,
        }
        
        let appLang          = '{{DEFAULT_LANG}}';
        let customization    = undefined;
        let targetApp        = '';
        let externalEditor   = null;
        let isAppFirstOpened = true;

        /**
         * Функция, создающая экземпляр самого редактора
         */
        const createExternalEditor = function() {
            if (customization) {
                customization = {
                    ...customization,
                    toolbarHideFileName: true,
                    uiTheme: Common.localStorage.getItem("ui-theme-id", "theme-light"),
                }
            }
            
            externalEditor = new DocsAPI.DocEditor('id-ole-editor-placeholder', {
                width       : '100%',
                height      : '100%',
                documentType: 'cell',
                document    : {
                    url         : '_chart_',
                    permissions : permissions,
                },
                editorConfig: {
                    mode            : 'editole',
                    targetApp       : targetApp,
                    lang            : appLang,
                    canCoAuthoring  : false,
                    canBackToFolder : false,
                    canCreateNew    : false,
                    customization   : customization,
                    user            : {id: ('uid-'+Date.now())}
                },
                events: {
                    'onAppReady'            : function() {},
                    'onDocumentStateChange' : function() {},
                    'onError'               : function() {},
                    'onInternalMessage'     : _.bind(this.onInternalMessage, this)
                }
            });
            Common.Gateway.on('processmouse', _.bind(this.onProcessMouse, this));
        };

        return {
            views: ['Common.Views.ExternalOleEditor'],

            /**
             * Метод инициализации добавляет слушатели событий
             */
            initialize: function() {
                this.addListeners({
                    'Common.Views.ExternalOleEditor': {
                        'setoledata': _.bind(this.setOleData, this),
                        'drag': _.bind(function(o, state){
                            externalEditor && externalEditor.serviceCommand('window:drag', state == 'start');
                        },this),
                        'resize': _.bind(function(o, state){
                            externalEditor && externalEditor.serviceCommand('window:resize', state == 'start');
                        },this),
                        'show': _.bind(function(cmp){
                            var h = this.oleEditorView.getHeight(),
                                innerHeight = Common.Utils.innerHeight() - Common.Utils.InternalSettings.get('window-inactive-area-top');
                            if (innerHeight<h) {
                                this.oleEditorView.setHeight(innerHeight);
                            }

                            if (externalEditor) {
                                externalEditor.serviceCommand('setAppDisabled',false);
                                if (isAppFirstOpened && this.oleEditorView._isExternalDocReady) {
                                    isAppFirstOpened = false;
                                    this.oleEditorView._oleData && this.setOleData();
                                }

                                if (this.needDisableEditing && this.oleEditorView._isExternalDocReady) {
                                    this.onOleEditingDisabled();
                                }
                                externalEditor.attachMouseEvents();
                            } else {
                                require(['api'], function () {
                                    createExternalEditor.apply(this);
                                }.bind(this));
                            }
                            this.isExternalEditorVisible = true;
                            this.isHandlerCalled = false;
                        }, this),
                        'hide':  _.bind(function(cmp){
                            if (externalEditor) {
                                externalEditor.detachMouseEvents();
                                this.isExternalEditorVisible = false;
                            }
                        }, this)
                    }
                });
            },

            /**
             * Метод запуска создаёт экземпляр View
             */
            onLaunch: function() {
                this.oleEditorView = this.createView('Common.Views.ExternalOleEditor', {handler: _.bind(this.handler, this)});
            },

            /**
             * Прокидывание объекта АПИ и установка системных коллбеков
             * @param api основной объект АПИ
             * @returns объект контроллера
             */
            setApi: function(api) {
                this.api = api;
                this.api.asc_registerCallback('asc_onCloseOleEditor', _.bind(this.onOleEditingDisabled, this));
                this.api.asc_registerCallback('asc_sendFromGeneralToFrameEditor', _.bind(this.onSendFromGeneralToFrameEditor, this));
                return this;
            },

            handler: function(result, value) {
                if (this.isHandlerCalled) return;
                this.isHandlerCalled = true;
                if (this.oleEditorView._isExternalDocReady)
                    externalEditor && externalEditor.serviceCommand('queryClose',{mr:result});
                else {
                    this.oleEditorView.hide();
                    this.isHandlerCalled = false;
                }
            },

            /**
             * Прокидывает данные Ole-объекта в редактор для отображения, сбрасывает их во View
             */
            setOleData: function() {
                if (!isAppFirstOpened) {
                    externalEditor && externalEditor.serviceCommand('setOleData', this.oleEditorView._oleData);
                    this.oleEditorView._oleData = null;
                }
            },

            loadConfig: function(data) {
                if (data && data.config) {
                    if (data.config.lang) appLang = data.config.lang;
                    if (data.config.customization) customization = data.config.customization;
                    if (data.config.targetApp) targetApp = data.config.targetApp;
                }
            },

            onOleEditingDisabled: function() {
                if ( !this.oleEditorView.isVisible() || !this.oleEditorView._isExternalDocReady ) {
                    this.needDisableEditing = true;
                    return;
                }

                this.oleEditorView.setControlsDisabled(true);

                Common.UI.alert({
                    title: this.warningTitle,
                    msg  : this.warningText,
                    iconCls: 'warn',
                    buttons: ['ok'],
                    callback: _.bind(function(btn){
                        this.oleEditorView.setControlsDisabled(false);
                        this.oleEditorView.hide();
                    }, this)
                });

                this.needDisableEditing = false;
            },

            /**
             * Метод, обрабатывающий основные события встроенного редактора
             * @param data данные, передаваемые как internal message
             */
            onInternalMessage: function(data) {
                var eventData  = data.data;
                
                if (this.oleEditorView) {
                    if (eventData.type === 'documentReady') {
                        this.oleEditorView._isExternalDocReady = true;
                        this.isExternalEditorVisible && (isAppFirstOpened = false);
                        this.oleEditorView._oleData && this.setOleData();
                        if (this.needDisableEditing) {
                            this.onOleEditingDisabled();
                        }
                    } else if (eventData.type === 'oleEditorReady') {
                        if (eventData.data?.oleDTO) {
                            this.api.setOleDTO(eventData.data.oleDTO);
                        }
                        if (this.needDisableEditing !== undefined) {
                            return;
                        }

                        this.oleEditorView.setControlsDisabled(false);
                        if (!permissions.edit) {
                            this.oleEditorView.disableSaveControl();
                        }
                        
                        if (this.oleEditorView.isImmediatlySaveAndCloseAfterOpening()) {
                            externalEditor.serviceCommand('queryClose', {mr: 'ok', force: true});
                        }
                    } else if (eventData.type === 'shortcut') {
                        if (eventData.data.key === 'escape') {
                            this.oleEditorView.hide();
                        }
                    } else if (eventData.type === 'canClose') {
                        if (eventData.data.answer === true) {
                            if (externalEditor) {
                                externalEditor.serviceCommand('setAppDisabled',true);
                                if (eventData.data.mr === 'ok') {
                                    externalEditor.serviceCommand('getOleData');
                                }
                            }
                            this.oleEditorView.hide();
                        }
                        this.isHandlerCalled = false;
                    } else if (eventData.type === 'processMouse') {
                        if (eventData.data.event === 'mouse:up') {
                            this.oleEditorView.binding.dragStop();
                            this.oleEditorView.binding.resizeStop?.();
                        } else
                        if (eventData.data.event === 'mouse:move') {
                            const pageX = parseInt(this.oleEditorView.$window.css('left')) + eventData.data.pagex;
                            const pageY = parseInt(this.oleEditorView.$window.css('top')) + eventData.data.pagey + 34;
                            this.oleEditorView.binding.drag({pageX, pageY});
                            this.oleEditorView.binding.resize?.({pageX, pageY});
                        }
                    }  else if (eventData.type === 'resize') {
                        const width = eventData.data.width;
                        const height = eventData.data.height;
                        if (width > 0 && height > 0) {
                            this.oleEditorView.setInnerSize(width, height);
                        }
                    } else if (eventData.type === 'frameToGeneralData') {
                        this.api?.asc_getInformationBetweenFrameAndGeneralEditor(eventData.data);
                    } else {
                        this.oleEditorView.fireEvent('internalmessage', this.oleEditorView, eventData);
                    }
                }
            } ,

            onProcessMouse: function(data) {
                if (data.type === 'mouseup' && this.isExternalEditorVisible) {
                    externalEditor && externalEditor.serviceCommand('processmouse', data);
                }
            },

            onSendFromGeneralToFrameEditor: function(data) {
                externalEditor && externalEditor.serviceCommand('generalToFrameData', data);
            },

            /**
             * После вставки встроенного документа для извлечения картинки превью, полученный в виде бинарных данных, файл сразу же открывается в невидимом
             * попапе - редакторе, автоматически сохраняется уже как встроенный ole объект и сразу же закрывается, после открытия.
             * За основу взята логика вставки пустой таблицы с последующим сохранением, с уже существующей логикой скриншота с канваса
             * правильного диапазона данных таблицы.
             */
            onAddEmbeddedDocumentHandler: function(documentFolderUrl, fileUrl, data, len, nLocalFileOpenError, fileExtension, previewAsIcon = false) {
                const oleEditorView = this.getView('Common.Views.ExternalOleEditor');
                const loadMask = new Common.UI.LoadMask({ owner: $('#viewport') });
            
                function afterEmbeddedDocumentEndLoading() {
                    loadMask.hide();
                    oleEditorView.resetImmediatlySaveAndCloseAfterOpening();
                    oleEditorView.off('internalmessage', afterEmbeddedDocumentEndLoading);
                }

                const bufferArray = window['AscDesktopEditor']['GetOpenedFile'](data);
                const binaryArray = new Uint8Array(bufferArray);

                loadMask.setTitle(AscCommon.translateManager.translate('Common.Controllers.ExternalOleEditor.InsertingDocument'));
                loadMask.show();

                oleEditorView.setEditMode(false);
                oleEditorView.show();
                oleEditorView.setImmediatlySaveAndCloseAfterOpening();
                oleEditorView.setOleData(Asc.asc_putDataToFrameFromBinaryData(binaryArray, fileUrl, fileExtension, documentFolderUrl, previewAsIcon));

                /**
                 * 'internalmessage' тригеррится при получении данных от редактора внешних документов, в этом конкретном случае
                 * событие отправляется после программного клика по кнопке "сохранить и выйти" в редакторе внешних документов
                 */
                oleEditorView.on('internalmessage', afterEmbeddedDocumentEndLoading);
            },

            warningTitle: 'Warning',
            warningText: 'The object is disabled because of editing by another user.',
            textClose: 'Close',
            textAnonymous: 'Anonymous'
        }
    })(), Common.Controllers.ExternalOleEditor || {}));
});
