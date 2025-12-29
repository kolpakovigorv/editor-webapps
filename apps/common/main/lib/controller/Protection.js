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
 *  Protection.js
 *
 *  Created by Julia Radzhabova on 14.11.2017
 *  Copyright (c) 2018 Ascensio System SIA. All rights reserved.
 *
 */

if (window.Common === undefined) {
    window.Common = {};
}
Common.Controllers = Common.Controllers || {};

define([
    'core',
    'common/main/lib/view/Protection',
    'common/main/lib/view/PasswordDialog',
    'common/main/lib/view/SignDialog',
    'common/main/lib/view/SignSettingsDialog'
], function () {
    'use strict';

    Common.Controllers.Protection = Backbone.Controller.extend(_.extend({
        models : [],
        collections : [
        ],
        views : [
            'Common.Views.Protection'
        ],
        sdkViewName : '#id_main',

        initialize: function () {

            this.addListeners({
                'Common.Views.Protection': {
                    'protect:password':      _.bind(this.onPasswordClick, this),
                    'protect:signature':     _.bind(this.onSignatureClick, this),
                    'protect:cryptopro':     _.bind(this.onCryptoproClick, this), // R7
                    'protect:permission':    _.bind(this.onPermissionClick, this), // R7
                }
            });
        },
        onLaunch: function () {
            this._state = {};

            Common.NotificationCenter.on('app:ready', this.onAppReady.bind(this));
            Common.NotificationCenter.on('api:disconnect', _.bind(this.onCoAuthoringDisconnect, this));
        },
        setConfig: function (data, api) {
            this.setApi(api);

            if (data) {
                this.sdkViewName        =   data['sdkviewname'] || this.sdkViewName;
            }
        },
        setApi: function (api) {
            if (api) {
                this.api = api;

                if (this.appConfig.isPasswordSupport)
                    this.api.asc_registerCallback('asc_onDocumentPassword',  _.bind(this.onDocumentPassword, this));
                if (this.appConfig.isSignatureSupport) {
                    Common.NotificationCenter.on('protect:sign',            _.bind(this.onSignatureRequest, this));
                    Common.NotificationCenter.on('protect:signature',       _.bind(this.onSignatureClick, this));
                    this.api.asc_registerCallback('asc_onSignatureClick',   _.bind(this.onSignatureSign, this));
                    this.api.asc_registerCallback('asc_onUpdateSignatures', _.bind(this.onApiUpdateSignatures, this));
                }
                this.api.asc_registerCallback('asc_onCoAuthoringDisconnect',_.bind(this.onCoAuthoringDisconnect, this));
            }
        },

        setMode: function(mode) {
            this.appConfig = mode;

            this.view = this.createView('Common.Views.Protection', {
                mode: mode
            });

            return this;
        },

        onDocumentPassword: function(hasPassword, disabled) {
            this.view && this.view.onDocumentPassword(hasPassword, disabled);
        },

        SetDisabled: function(state, canProtect) {
            this.view && this.view.SetDisabled(state, canProtect);
        },

        onPasswordClick: function(btn, opts){
            switch (opts) {
                case 'add': this.addPassword(); break;
                case 'delete': this.deletePassword(); break;
            }

            Common.NotificationCenter.trigger('edit:complete', this.view);
        },

        onSignatureRequest: function(guid){
            this.api.asc_RequestSign(guid);
        },

        onSignatureClick: function(type, signed, guid){
            switch (type) {
                case 'invisible': this.onSignatureRequest('unvisibleAdd'); break;
                case 'visible': this.addVisibleSignature(signed, guid); break;
            }
        },
        // R7 [
        onPermissionClick: function(type){
        },
        onCryptoproSign: function (format, file, /*signType*/) {
            new DE.Views.CryptoProSign({
                handler: function(e, i) {
                    console.log(arguments);
                },
                model: file ? new DE.Models.CryptoProModel().set({'cosignFilePath': file/*, signType: signType || 'attach'*/}) : new DE.Models.CryptoProModel(),
                format: format
            }).show();
        },
        onCryptoproVerify: function(format, isCosignClick) {
            var self = this;
            function showStatus(status, typeMsg, details) {
                new DE.Views.CryptoProDialog({
                    txtTitle: self.txtCryptoproDialogVerificationSign,
                    txtStatus: status,
                    details: details ? details : null,
                    typeMsg: typeMsg
                }).show();
            }

            var waitWindow = new Common.UI.LoadMask({
                owner: $('#viewport'),
            });
            waitWindow.setTitle(self.txtCryptoproDialogVerificationSign);
            waitWindow.show();

            function onGetPath(file) {
                // console.log('onGetPath file', file)
                waitWindow.hide();
                if (Array.isArray(file)) {
                    file = file[0];
                }
                if (!file) {
                    return;
                }

                let model = new DE.Models.CryptoProModel();

                try {
                    let typeMsg = ''
                    let status = model.verify(file);
                    let statusView = self.txtCryptoproDialogDocHaveNotSign

                    if (status && status.data && Array.isArray(status.data) && status.data.length) {
                        statusView = self.txtCryptoproDialogDocHaveSign
                        status.data.forEach((el) => {
                            if (el && ('Verifyed' in el) && el.Verifyed === false) {
                                typeMsg = 'error'
                                statusView = self.txtCryptoproDialogDocHaveBadSign
                            }
                        })
                    }

                    // Нажали соподпись, открываем после корректной верификации окно подписи
                    if (isCosignClick && (typeMsg !== 'error')) {
                        // var signType = 'attach';
                        // try {
                        //     var FORMATS = ['.sgn', '.dat'];
                        //     var endPath = file.slice(-4);

                        //     if (FORMATS.includes(endPath)) {
                        //         signType = 'detach';
                        //         throw new Error(`Cryptopro model verify: this file is detached signature`);
                        //     }

                        //     for (var i = 0, len = FORMATS.length; i < len; i++) {
                        //         var item = FORMATS[i];

                        //         if (endPath === item) {
                        //             throw new Error(`Cryptopro model verify: this file already has the ${item} extension`);
                        //         }

                        //         var pathSign = file + item;
                        //         var result = JSON.parse(
                        //             window.AscDesktopEditor.execCommand(
                        //                 'kzn_unit',
                        //                 JSON.stringify({
                        //                     method: 'exists',
                        //                     args: {
                        //                         file: window.btoa(unescape(encodeURIComponent(pathSign))),
                        //                     },
                        //                 }),
                        //             ),
                        //         );
                        //         if (result && result.data && result.data == 1) {
                        //             signType = 'detach';
                        //             break;
                        //         }
                        //     }
                        // } catch (err) {
                        //     console.log(err);
                        // }
                        self.onCryptoproSign(format, file/*, signType*/);
                    } else { // Отобразить статус верификации
                        showStatus(statusView, typeMsg, status.details);
                    }
                    return model.destroy();
                } catch (err) {
                    console.error(err);

                    function isString(value) {
                        return typeof value === 'string' || value instanceof String;
                    }

                    let details = {
                        [self.txtCryptoproDialogDocumentCommon]: file
                    }
                    if (err && isString(err)) {
                        details[model.txtAdditionalInfoError] = err
                    }
                    if (err && err.message) {
                        details[model.txtAdditionalInfoError] = Common.Locale.translateTemplate(err.message)
                    }
                    if (err && err.error) {
                        details[model.txtAdditionalInfoError] = err.error
                    }

                    showStatus(self.txtCryptoproDialogVerificationError, 'error', details);
                    return model.destroy();
                }
            }

            window.AscDesktopEditor.OpenFilenameDialog('Signature File (*.pdf *.dat *.sgn *.sig *.p7s);;All files (*.*)', false, onGetPath);// R7
        },
        // R7 [
        onCryptoproExtract: function(format, isCosignClick) {
            var self = this;

            function showStatus(status, typeMsg, details) {
                new DE.Views.CryptoProDialog({
                    txtTitle: self.txtCryptoproDialogVerificationSign,
                    txtStatus: status,
                    details: details ? details : null,
                    typeMsg: typeMsg
                }).show();
            }

            var waitWindow = new Common.UI.LoadMask({
                owner: $('#viewport'),
            });
            waitWindow.setTitle(self.txtCryptoproDialogVerificationSign);
            waitWindow.show();

            function onGetPath(file) {
                // console.log('onGetPath file', file)
                waitWindow.hide();
                if (Array.isArray(file)) {
                    file = file[0];
                }
                if (!file) {
                    return;
                }

                let model = new DE.Models.CryptoProModel();

                try {
                    let typeMsg = ''
                    let status = model.extract(file);
                    let statusView = self.txtCryptoproDialogDocIsEmpty;

                    if (status && status.data) {
                        let extractFileName=decodeURIComponent(escape(window.atob(status.data)));
                        window.AscDesktopEditor.execCommand("open:file",extractFileName);
                    } else {
                        let details = {
                            [self.txtCryptoproDialogDocumentCommon]: file
                        }
                        details[model.txtAdditionalInfoError] = self.txtCryptoproDialogDocIsEmpty;
                        showStatus(self.txtCryptoproDialogExtractError, 'error', details);
                    }
                    return model.destroy();
                } catch (err) {
                    console.error(err);

                    function isString(value) {
                        return typeof value === 'string' || value instanceof String;
                    }

                    let details = {
                        [self.txtCryptoproDialogDocumentCommon]: file
                    }
                    if (err && isString(err)) {
                        details[model.txtAdditionalInfoError] = err
                    }
                    if (err && err.message) {
                        details[model.txtAdditionalInfoError] = Common.Locale.translateTemplate(err.message)
                    }
                    if (err && err.error) {
                        details[model.txtAdditionalInfoError] = err.error
                    }

                    showStatus(self.txtCryptoproDialogVerificationError, 'error', details);
                    return model.destroy();
                }
            }

            window.AscDesktopEditor.OpenFilenameDialog('Signature File (*.pdf *.dat *.sgn *.sig *.p7s);;All files (*.*)', false, onGetPath);
        },
        // R7 ]
        onCryptoproSettings: function() {
            window.AscDesktopEditor.execCommand("kzn_unit", JSON.stringify({ "method": "exec_cryptopro"}))
        },
        onCryptoproClick: function(t, e, i) {
            try {
                var res = JSON.parse(
                    window.AscDesktopEditor.execCommand("kzn_unit", JSON.stringify({
                            "method": "is_cryptopro_installed",
                            "args": null
                    }))
                )
                if (!res || (res && (res.error || !res.data))) {
                    throw new Error(res.error);
                }
            } catch (err) {
                return new DE.Views.CryptoProDialog({
                    txtTitle: this.txtCryptoproDialog,
                    txtStatus: this.txtCryptoproDialogNeedCrypto,
                    typeMsg: 'info'
                }).show();
            }

            if (t == 'cryptopro_sign' || 'cryptopro_cosign') {
                var pageSize = window.DE.getController('Viewport').getApi().asc_GetSectionProps()
                var pgW = Math.trunc(pageSize.get_W())
                var pgH = Math.trunc(pageSize.get_H())


                const availablePageSizes = [
                    {
                        format: 'A4',
                        width: 210,
                        height: 297
                    },
                    {
                        format: 'A5',
                        width: 148,
                        height: 210
                    },
                    {
                        format: 'A6',
                        width: 105,
                        height: 148
                    }
                ]
                const MAX_OFFSET = 5

                // check page size
                const format = availablePageSizes.find((el) => {
                    return (
                        ( Math.abs(pgW - el.width) <= MAX_OFFSET && Math.abs(pgH - el.height) <= MAX_OFFSET) ||
                        ( Math.abs(pgH - el.width) <= MAX_OFFSET && Math.abs(pgW - el.height) <= MAX_OFFSET)
                    )
                })

                if (!format) {
                    return new DE.Views.CryptoProDialog({
                        txtTitle: this.txtCryptoproDialog,
                        txtStatus: this.txtCryptoproDialogPossiblePageSize,
                        typeMsg: 'info'
                    }).show();
                }
                if (format.width == pgH) [format.width, format.height] = [format.height, format.width];

                if (t == 'cryptopro_sign' ){
                    this.onCryptoproSign(format) 
                } 
                if (t == 'cryptopro_cosign'){
                    const isCosignClick=true
                    this.onCryptoproVerify(format, isCosignClick)
                }
            }
            if (t == 'cryptopro_verify') {
                this.onCryptoproVerify();
            }
            if (t == 'cryptopro_extract') {
                this.onCryptoproExtract();
            }
            if (t == 'cryptopro_settings') {
                this.onCryptoproSettings();
            }
        },
        // R7 ]

        createToolbarPanel: function() {
            return this.view.getPanel();
        },

        getView: function(name) {
            return !name && this.view ?
                this.view : Backbone.Controller.prototype.getView.call(this, name);
        },

        onAppReady: function (config) {
            var me = this;
            (new Promise(function (accept, reject) {
                accept();
            })).then(function(){
                me.onChangeProtectDocument();
                Common.NotificationCenter.on('protect:doclock', _.bind(me.onChangeProtectDocument, me));
            });
        },

        onChangeProtectDocument: function(props) {
            if (!props) {
                var docprotect = this.getApplication().getController('DocProtection');
                props = docprotect ? docprotect.getDocProps() : null;
            }
            if (props && this.view) {
                this.view._state.docProtection = props;
            }
        },

        addPassword: function() {
            var me = this,
                win = new Common.Views.PasswordDialog({
                    api: me.api,
                    handler: function(result, props) {
                        if (result == 'ok') {
                            me.api.asc_setCurrentPassword(props);
                        }
                        Common.NotificationCenter.trigger('edit:complete');
                    }
                });

            win.show();
        },

        deletePassword: function() {
            this.api.asc_resetPassword();
        },

        addInvisibleSignature: function() {
            var me = this,
                win = new Common.Views.SignDialog({
                    api: me.api,
                    signType: 'invisible',
                    handler: function(dlg, result) {
                        if (result == 'ok') {
                            var props = dlg.getSettings();
                            me.api.asc_Sign(props.certificateId);
                        }
                        Common.NotificationCenter.trigger('edit:complete');
                    }
                });

            win.show();
        },

        addVisibleSignature: function(signed, guid) {
            var me = this,
                win = new Common.Views.SignSettingsDialog({
                    type: (!signed) ? 'edit' : 'view',
                    handler: function(dlg, result) {
                        if (!signed && result == 'ok') {
                            me.api.asc_AddSignatureLine2(dlg.getSettings());
                        }
                        Common.NotificationCenter.trigger('edit:complete');
                    }
                });

            win.show();

            if (guid)
                win.setSettings(this.api.asc_getSignatureSetup(guid));
        },

        signVisibleSignature: function(guid, width, height) {
            var me = this;
            if (_.isUndefined(me.fontStore)) {
                me.fontStore = new Common.Collections.Fonts();
                var fonts = me.getApplication().getController('Toolbar').getView('Toolbar').cmbFontName.store.toJSON();
                var arr = [];
                _.each(fonts, function(font, index){
                    if (!font.cloneid) {
                        arr.push(_.clone(font));
                    }
                });
                me.fontStore.add(arr);
            }

            var win = new Common.Views.SignDialog({
                api: me.api,
                signType: 'visible',
                fontStore: me.fontStore,
                signSize: {width: width || 0, height: height || 0},
                handler: function(dlg, result) {
                    if (result == 'ok') {
                        var props = dlg.getSettings();
                        me.api.asc_Sign(props.certificateId, guid, props.images[0], props.images[1]);
                    }
                    Common.NotificationCenter.trigger('edit:complete');
                }
            });

            win.show();
        },

        onSignatureSign: function(guid, width, height, isVisible) {
            (isVisible) ? this.signVisibleSignature(guid, width, height) : this.addInvisibleSignature();
        },

        onApiUpdateSignatures: function(valid, requested){
            this.SetDisabled(valid && valid.length>0, true);// can add invisible signature
        },

        onCoAuthoringDisconnect: function() {
            this.SetDisabled(true);
        },
        
        // R7 [
        txtCryptoproDialog: 'Signature in PDF',
        txtCryptoproDialogDocHaveBadSign: 'The document contains an incorrect signature!',
        txtCryptoproDialogDocHaveNotSign: 'The document does not contain a signature!',
        txtCryptoproDialogDocHaveSign: 'The document contains signatures',
        txtCryptoproDialogDocIsEmpty: 'Document is empty!',
        txtCryptoproDialogDocumentCommon: 'Document',
        txtCryptoproDialogExtractError: 'An error occurred while extracting the document!',
        txtCryptoproDialogNeedCrypto: 'It is necessary to install a cryptographic information protection tool',
        txtCryptoproDialogPossiblePageSize: 'Acceptable document page sizes for signature <br> A4 (210x297 mm), A5 (148x210 mm), A6 (105x148 mm).',
        txtCryptoproDialogVerificationError: 'An error occurred while verifying the signature!',
        txtCryptoproDialogVerificationSign: 'Verifying document signature',
        // R7 ]
    }, Common.Controllers.Protection || {}));
});