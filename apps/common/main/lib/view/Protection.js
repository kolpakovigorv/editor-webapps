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

Common.Views = Common.Views || {};

define([
    'common/main/lib/util/utils',
    'common/main/lib/component/BaseView',
    'common/main/lib/component/Layout',
    'common/main/lib/component/Window'
], function (template) {
    'use strict';

    Common.Views.Protection = Common.UI.BaseView.extend(_.extend((function(){
        var template =
            '<section id="protection-panel" class="panel" data-tab="protect">' +
            '<div class="group">' +
                '<span id="slot-btn-add-password" class="btn-slot text x-huge"></span>' +
                '<span id="slot-btn-change-password" class="btn-slot text x-huge"></span>' +
                '<span id="slot-btn-signature" class="btn-slot text x-huge"></span>' +
                '<span id="slot-btn-cryptopro" class="btn-slot text x-huge"></span>' + // R7
                '<span id="slot-btn-permission" class="btn-slot text x-huge"></span>' + // R7
            '</div>' +
            '</section>';

        function setEvents() {
            var me = this;

            if (me.appConfig.isPasswordSupport) {
                this.btnsAddPwd.concat(this.btnsChangePwd).forEach(function(button) {
                    button.on('click', function (b, e) {
                        me.fireEvent('protect:password', [b, 'add']);
                    });
                });

                this.btnsDelPwd.forEach(function(button) {
                    button.on('click', function (b, e) {
                        me.fireEvent('protect:password', [b, 'delete']);
                    });
                });

                this.btnPwd.on('click', function (b, e) {
                    !b.pressed && me.fireEvent('protect:password', [b, 'delete']);
                });
                this.btnPwd.menu.on('item:click', function (menu, item, e) {
                    me.fireEvent('protect:password', [menu, item.value]);
                });
            }

            if (me.appConfig.isSignatureSupport) {
                if (this.btnSignature.menu) {
                    this.btnSignature.menu.on('item:click', function (menu, item, e) {
                        me.fireEvent('protect:signature', [item.value, false]);
                    });
                    this.btnSignature.menu.on('show:after', function (menu, e) {
                        if (me._state) {
                            var isProtected = me._state.docProtection ? me._state.docProtection.isReadOnly || me._state.docProtection.isFormsOnly || me._state.docProtection.isCommentsOnly : false;
                            menu.items && menu.items[1].setDisabled(isProtected || me._state.disabled);
                        }
                    });
                }

                this.btnsInvisibleSignature.forEach(function(button) {
                    button.on('click', function (b, e) {
                        me.fireEvent('protect:signature', ['invisible']);
                    });
                });
            }

            // R7 [
            if (me.appConfig.isCryptoproSupport) {
                if (this.btnCryptopro.menu) {
                    this.btnCryptopro.menu.on('item:click', function (menu, item, e) {
                            me.fireEvent('protect:cryptopro', [item.value, false]);
                    });
                }

                this.btnsCryptopro.forEach(function(button) {
                    button.on('click', function (b, e) {
                            me.fireEvent('protect:cryptopro', ['cryptopro_sign']);
                    });
                });
            }

            if (me.appConfig.isPermissionSupport) {
                this.btnsPermission.forEach(function(button) {
                    button.on('click', function (b, e) {
                        me.fireEvent('protect:permission', ['open']);
                    });
                });
            }
            // R7 ]

            me._isSetEvents = true;
        }

        return {

            options: {},

            initialize: function (options) {
                Common.UI.BaseView.prototype.initialize.call(this, options);

                this.appConfig = options.mode;

                this.btnsInvisibleSignature = [];
                this.btnsCryptopro = []; // R7
                this.btnsPermission = []; // R7
                this.btnsAddPwd = [];
                this.btnsDelPwd = [];
                this.btnsChangePwd = [];

                this._state = {disabled: false, hasPassword: false, disabledPassword: false, invisibleSignDisabled: false};

                var filter = Common.localStorage.getKeysFilter();
                this.appPrefix = (filter && filter.length) ? filter.split(',')[0] : '';

                if ( this.appConfig.isPasswordSupport ) {
                    this.btnAddPwd = new Common.UI.Button({
                        cls: 'btn-toolbar x-huge icon-top',
                        iconCls: 'toolbar__icon btn-ic-protect',
                        caption: this.txtEncrypt,
                        dataHint    : '1',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'small'
                    });
                    this.btnsAddPwd.push(this.btnAddPwd);

                    this.btnPwd = new Common.UI.Button({
                        cls: 'btn-toolbar x-huge icon-top',
                        iconCls: 'toolbar__icon btn-ic-protect',
                        caption: this.txtEncrypt,
                        split: true,
                        enableToggle: true,
                        menu: true,
                        visible: false,
                        dataHint    : '1',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'small'
                    });
                }
                if (this.appConfig.isSignatureSupport) {
                    this.btnSignature = new Common.UI.Button({
                        cls: 'btn-toolbar x-huge icon-top',
                        iconCls: 'toolbar__icon btn-ic-signature',
                        caption: this.txtSignature,
                        menu: (this.appPrefix !== 'pe-'),
                        dataHint    : '1',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'small'
                    });
                    if (!this.btnSignature.menu)
                        this.btnsInvisibleSignature.push(this.btnSignature);
                }

                // R7 [
                if (this.appConfig.isPermissionSupport) {
                    this.btnPermission = new Common.UI.Button({
                        cls: 'btn-toolbar x-huge icon-top',
                        iconCls: 'toolbar__icon btn-ic-protect',
                        caption: this.txtPermission,
                        dataHint    : '1',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'small'
                    });

                    this.btnsPermission.push(this.btnPermission);

                }
                if (this.appConfig.isCryptoproSupport) {
                    this.btnCryptopro = new Common.UI.Button({
                        cls: 'btn-toolbar x-huge icon-top',
                        iconCls: 'toolbar__icon btn-ic-signature',
                        caption: this.txtCryptopro,
                        menu: (this.appPrefix !== 'pe-')
                    });
                }
                // R7 ]

                Common.NotificationCenter.on('app:ready', this.onAppReady.bind(this));
            },

            render: function (el) {
                this.boxSdk = $('#editor_sdk');
                if ( el ) el.html( this.getPanel() );

                return this;
            },

            onAppReady: function (config) {
                var me = this;
                (new Promise(function (accept, reject) {
                    accept();
                })).then(function(){
                    if ( config.isPasswordSupport) {
                        me.btnAddPwd.updateHint(me.hintAddPwd);
                        me.btnPwd.updateHint([me.hintDelPwd, me.hintPwd]);

                        me.btnPwd.setMenu(
                            new Common.UI.Menu({
                                items: [
                                    {
                                        caption: me.txtChangePwd,
                                        value: 'add'
                                    },
                                    {
                                        caption: me.txtDeletePwd,
                                        value: 'delete'
                                    }
                                ]
                            })
                        );
                    }
                    if (me.btnSignature) {
                        me.btnSignature.updateHint((me.btnSignature.menu) ? me.hintSignature : me.txtInvisibleSignature);
                        me.btnSignature.menu && me.btnSignature.setMenu(
                            new Common.UI.Menu({
                                items: [
                                    {
                                        caption: me.txtInvisibleSignature,
                                        value: 'invisible'
                                    },
                                    {
                                        caption: me.txtSignatureLine,
                                        value: 'visible',
                                        disabled: me._state.disabled
                                    }
                                ]
                            })
                        );
                    }
                    // R7 [
                    if (me.btnCryptopro) {
                        const items = [{
                                caption: me.txtCryptoproSign,
                                value: 'cryptopro_sign'
                            },
                            {
                                caption: me.txtCryptoproSignVerity,
                                value: 'cryptopro_verify'
                            },
                            {
                                caption: me.txtCryptoproCoSign,
                                value: 'cryptopro_cosign'
                            },
                            {
                                caption: me.txtCryptoproExtract,
                                value: 'cryptopro_extract'
                            }
                        ]

                        me.btnCryptopro.updateHint(me.hintCryptopro);
                        me.btnCryptopro.menu && me.btnCryptopro.setMenu(
                            new Common.UI.Menu({
                                items
                            })
                        );
                    }
                    if (me.btnPermission) {
                        me.btnPermission.updateHint(me.hintPermission);
                    } 
                    // R7 ]

                    setEvents.call(me);
                });
            },

            getPanel: function () {
                this.$el = $(_.template(template)( {} ));
                this.btnAddPwd && this.btnAddPwd.render(this.$el.find('#slot-btn-add-password'));
                this.btnPwd && this.btnPwd.render(this.$el.find('#slot-btn-change-password'));
                this.btnSignature && this.btnSignature.render(this.$el.find('#slot-btn-signature'));
                this.btnCryptopro && this.btnCryptopro.render(this.$el.find('#slot-btn-cryptopro')); // R7
                this.btnPermission && this.btnPermission.render(this.$el.find('#slot-btn-permission')); // R7
                return this.$el;
            },

            show: function () {
                Common.UI.BaseView.prototype.show.call(this);
                this.fireEvent('show', this);
            },

            getButton: function(type, parent) {
                var me = this;
                if ( type == 'signature' ) {
                    var button = new Common.UI.Button({
                        cls: 'btn-text-default auto',
                        caption: this.txtInvisibleSignature,
                        disabled: this._state.invisibleSignDisabled,
                        dataHint: '2',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'medium'
                    });
                    this.btnsInvisibleSignature.push(button);
                    if (this._isSetEvents) {
                        button.on('click', function (b, e) {
                            me.fireEvent('protect:signature', ['invisible']);
                        });
                    }
                    return button;
                } else if ( type == 'cryptopro' ) { // R7 [
                    var button = new Common.UI.Button({
                        cls: 'btn-text-default',
                        style: 'width: 100%;',
                        caption: me.txtCryptoproSign,
                        // disabled: this._state.invisibleSignDisabled
                    });
                    this.btnsCryptopro.push(button);
                    if (this._isSetEvents) {
                        button.on('click', function (b, e) {
                                me.fireEvent('protect:cryptopro', ['cryptopro_sign']);
                        });
                    }
                    return button; // R7 ]
                } else if ( type == 'add-password' ) {
                    var button = new Common.UI.Button({
                        cls: 'btn-text-default auto',
                        caption: this.txtAddPwd,
                        disabled: this._state.disabled || this._state.disabledPassword,
                        visible: !this._state.hasPassword,
                        dataHint: '2',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'medium'
                    });
                    this.btnsAddPwd.push(button);
                    if (this._isSetEvents) {
                        button.on('click', function (b, e) {
                            me.fireEvent('protect:password', [b, 'add']);
                        });
                    }
                    return button;
                } else if ( type == 'del-password' ) {
                    var button = new Common.UI.Button({
                        cls: 'btn-text-default auto',
                        caption: this.txtDeletePwd,
                        disabled: this._state.disabled || this._state.disabledPassword,
                        visible: this._state.hasPassword,
                        dataHint: '2',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'medium'
                    });
                    this.btnsDelPwd.push(button);
                    if (this._isSetEvents) {
                        button.on('click', function (b, e) {
                            me.fireEvent('protect:password', [b, 'delete']);
                        });
                    }
                    return button;
                } else if ( type == 'permission' ) { // R7 [
                    var button = new Common.UI.Button({
                        cls: 'btn-text-default',
                        style: 'width: 100%;',
                        caption: me.txtPermission,
                    });
                    this.btnsPermission.push(button);
                    if (this._isSetEvents) {
                        button.on('click', function (b, e) {
                            me.fireEvent('protect:permission', ['']);
                        });
                    }
                    return button; // R7 ]
                } else if ( type == 'change-password' ) {
                    var button = new Common.UI.Button({
                        cls: 'btn-text-default auto',
                        caption: this.txtChangePwd,
                        disabled: this._state.disabled || this._state.disabledPassword,
                        visible: this._state.hasPassword,
                        dataHint: '2',
                        dataHintDirection: 'bottom',
                        dataHintOffset: 'medium'
                    });
                    this.btnsChangePwd.push(button);
                    if (this._isSetEvents) {
                        button.on('click', function (b, e) {
                            me.fireEvent('protect:password', [b, 'add']);
                        });
                    }
                    return button;
                }
            },

            SetDisabled: function (state, canProtect) {
                this._state.disabled = state;
                this._state.invisibleSignDisabled = state && !canProtect;
                var isProtected = this._state.docProtection ? this._state.docProtection.isReadOnly || this._state.docProtection.isFormsOnly || this._state.docProtection.isCommentsOnly : false;
                this.btnsInvisibleSignature && this.btnsInvisibleSignature.forEach(function(button) {
                    if ( button ) {
                        button.setDisabled(state && !canProtect);
                    }
                }, this);
                if (this.btnSignature && this.btnSignature.menu) {
                    this.btnSignature.menu.items && this.btnSignature.menu.items[1].setDisabled(state || isProtected); // disable adding signature line
                    this.btnSignature.setDisabled(state && !canProtect); // disable adding any signature
                }
                this.btnsAddPwd.concat(this.btnsDelPwd, this.btnsChangePwd).forEach(function(button) {
                    if ( button ) {
                        button.setDisabled(state || this._state.disabledPassword);
                    }
                }, this);
            },

            onDocumentPassword: function (hasPassword, disabledPassword) {
                this._state.hasPassword = hasPassword;
                this._state.disabledPassword = !!disabledPassword;
                var disabled = this._state.disabledPassword || this._state.disabled;
                this.btnsAddPwd && this.btnsAddPwd.forEach(function(button) {
                    if ( button ) {
                        button.setVisible(!hasPassword);
                        button.setDisabled(disabled);
                    }
                }, this);
                this.btnsDelPwd.concat(this.btnsChangePwd).forEach(function(button) {
                    if ( button ) {
                        button.setVisible(hasPassword);
                        button.setDisabled(disabled);
                    }
                }, this);
                this.btnPwd.setVisible(hasPassword);
                this.btnPwd.toggle(hasPassword, true);
            },

            // R7 [
            txtCryptopro: 'Signature in PDF',
            txtCryptoproSign: 'Sign',
            txtCryptoproSignVerity: 'Verify',
            txtCryptoproCoSign: 'Co-sign',
            txtCryptoproExtract: 'Extract',
            hintCryptopro: 'Add a digital signature',
            txtPermission: 'Permission', 
            hintPermission: 'Add an edit restriction', 
            // R7 ]
            txtEncrypt: 'Encrypt',
            txtSignature: 'Signature',
            hintAddPwd: 'Encrypt with password',
            hintPwd: 'Change or delete password',
            hintSignature: 'Add digital signature or signature line',
            txtChangePwd: 'Change password',
            txtDeletePwd: 'Delete password',
            txtAddPwd: 'Add password',
            txtInvisibleSignature: 'Add digital signature',
            txtSignatureLine: 'Add Signature line',
            hintDelPwd: 'Delete password'
        }
    }()), Common.Views.Protection || {}));
});