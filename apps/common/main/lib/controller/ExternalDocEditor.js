if (window.Common === undefined) {
    window.Common = {};
}

Common.Controllers = Common.Controllers || {};

/**
 * Контроллер встроенного текстового редактора Ole-объектов
 * Содержит слушатели событий и основные методы, управляющие поведением редактора
 */
define([
    'core',
    'common/main/lib/view/ExternalDocEditor'
], function () { 'use strict';
    Common.Controllers.ExternalDocEditor = Backbone.Controller.extend(_.extend((function() {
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
            
            externalEditor = new DocsAPI.DocEditor('id-doc-editor-placeholder', {
                width       : '100%',
                height      : '100%',
                documentType: 'word',
                document    : {
                    url         : '_chart_',
                    permissions: permissions,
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
            views: ['Common.Views.ExternalDocEditor'],

            /**
             * Метод инициализации добавляет слушатели событий
             */
            initialize: function() {
                this.addListeners({
                    'Common.Views.ExternalDocEditor': {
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
                                    this.onDocEditingDisabled();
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
                this.oleEditorView = this.createView('Common.Views.ExternalDocEditor', {handler: _.bind(this.handler, this)});
            },

            /**
             * Прокидывание объекта АПИ и установка системных коллбеков
             * @param api основной объект АПИ
             * @returns объект контроллера
             */
            setApi: function(api) {
                this.api = api;
                this.api.asc_registerCallback('asc_onCloseOleEditor', _.bind(this.onDocEditingDisabled, this));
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

            onDocEditingDisabled: function() {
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
                            this.onDocEditingDisabled();
                        }
                    } else if (eventData.type === 'oleEditorReady') {
                        if (this.needDisableEditing !== undefined) {
                            return;
                        }

                        this.oleEditorView.setControlsDisabled(false);
                        if (!permissions.edit) {
                            this.oleEditorView.disableSaveControl();
                        }
                        
                        if (this.oleEditorView.isImmediatlySaveAndCloseAfterOpening()) {
                            /**
                             * здесь запускаем через setTimeout по двум причинам:
                             * 1. нужно дать завершиться текущему стеку выполнения, а queryClose посылать уже следующим тиком
                             * 2. значение 500мс - столько мы даём встроенному редактору времени на отрисовку содержимого первой страницы
                             *      на канвасе, откуда потом будет снято изображение для миниатюры Ole-объекта
                             * TODO: здесь нужно свести к setTimeout без второго аргумента, т.е. просто переносить на следующий тик,
                             * TODO: а от значения 500 избавиться, т.к. нет гарантии, что на первой странице не будет слишком много
                             * TODO: графических подробностей, что и 500мс будет мало; нужно найти другой способ отслеживать готовность
                             */
                            setTimeout(() => externalEditor.serviceCommand('queryClose', {mr: 'ok', force: true}), 500);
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
                        } else if (eventData.data.event === 'mouse:move') {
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
             */
            onAddEmbeddedDocumentHandler: function(documentFolderUrl, fileUrl, data, len, nLocalFileOpenError, fileExtension, previewAsIcon = false) {
                const oleEditorView = this.getView('Common.Views.ExternalDocEditor');
                const loadMask = new Common.UI.LoadMask({ owner: $('#viewport') });

                function afterEmbeddedDocumentEndLoading() {
                    loadMask.hide();
                    oleEditorView.resetImmediatlySaveAndCloseAfterOpening();
                    oleEditorView.off('internalmessage', afterEmbeddedDocumentEndLoading);
                }

                const bufferArray = window['AscDesktopEditor']['GetOpenedFile'](data);
                const binaryArray = new Uint8Array(bufferArray);

                loadMask.setTitle(AscCommon.translateManager.translate('Common.Controllers.ExternalDocEditor.InsertingDocument'));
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
    })(), Common.Controllers.ExternalDocEditor || {}));
});
