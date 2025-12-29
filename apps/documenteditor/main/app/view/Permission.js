// R7 [
define([
    'jquery',
    'underscore',
    'text!documenteditor/main/app/template/Permission.template',
    'common/main/lib/util/utils',
    'common/main/lib/component/BaseView',
    'common/main/lib/component/Layout',
    'common/main/lib/component/TreeView',
    'documenteditor/main/app/view/PermissionUsers'
], function ($, _, permissionTemplate) {
    'use strict';

    DE.Views.Permission = Common.UI.BaseView.extend(_.extend({
        el: '#left-panel-permission',
        id: 'PanelPermission',
        // template: _.template(permissionTemplate),
        template: 
        _.template(
`
<!-- from documenteditor/main/app/template/Permission.template -->
<div id="permission-box">
    <div id="permission-header">
        <label><%= scope.txtTitle %></label>
        <div id="permission-btn-close" style="float:right; margin-left: 4px;"></div>
    </div>
    <div id="permission-body-box">
        <div id="permission-description"></div>
        <div id="permission-edit-status"></div>
        <!-- Компоненты включения защиты -->
        <div id="permission-btn-password-hub">
            <label><%= scope.txtNewPassword %></label>
            <div id="permission-btn-password"></div>
        </div>
        <div id="permission-btn-password-repeat-hub">
            <label><%= scope.txtRepeatPassword %></label>
            <div id="permission-btn-password-repeat"></div>
        </div>
        <div id="permission-btn-enable"></div>
        <div id="permission-btn-remove-all"></div>
        <div id="permission-btn-prev"></div>
        <div id="permission-btn-next"></div>
        <div id="permission-btn-cur"></div>
        <div id="permission-btn-add"></div>
        <div id="permission-btn-remove"></div>
        <!-- Компоненты отключения защиты -->
        <div id="permission-btn-password-disable-hub">
            <label><%= scope.txtPassword %></label>
            <div id="permission-btn-password-disable"></div>
        </div>
        <div id="permission-btn-disable"></div>
        <div id="permission-ch-highlight"></div>
        <div id="permission-users-hub"></div>
    </div>
</div>

<!-- from documenteditor/main/resources/less/permission.less -->
<style>
#permission-box {
    height: 100%;
}
#permission-header { 
    height: 45px;
    padding: 12px;
    margin-bottom: 10px;
    overflow: hidden;
    border-bottom: 1px solid #cbcbcb;
    border-bottom: var(--scaled-one-pixel,1px) solid var(--border-toolbar)
}
#permission-header label { 
    font-size: 12px;
    font-weight: 700;
    margin-top: 2px;
}
#permission-body-box { 
    display: flex;
    flex-direction: column;
    padding: 0 10px;
    margin: -5px 0;
}
#permission-body-box>div { 
    flex: 1 1 auto;
    margin: 5px 0;
}
#permission-body div { 
    margin-bottom: 0px;
}
</style>
`),
        initialize: function (parent) {
            this.parent = parent;
            Common.UI.BaseView.prototype.initialize.call(this);
        },

        render: function (el) {
            var me = this;
            $(el).html(this.template({scope: this}))

            this.permUsers = new DE.Views.PermissionUsers(this.parent.mode).render();
            this.permUsers.on('change:users', function(users) {
                var ed = "";
                for (var i=0, len = users.length; i<len; i++) {
                    var user = users[i];
                    if (user.checked) {
                        ed += user.options.originData + ";";
                    }
                }
                me.onChangePermsEd(ed);
            });

            // Крестик
            this.buttonClose = new Common.UI.Button({
                parentEl: $('#permission-btn-close', this.$el),
                cls: 'btn-toolbar',
                iconCls: 'toolbar__icon btn-close',
                hint: this.textClosePanel
            });
            this.buttonClose.on('click', _.bind(this.onClickClosePanel, this));

            // Пароль
            this.inputPassword = new Common.UI.InputField({
                type: 'password',
                style: 'width: 200px;',
                maxLength: 50,
                validateOnChange: false,
            })
                .on('changing', function (value) {
                })
                .render(this.$el.findById('#permission-btn-password'))

            // Пароль повтор
            this.inputPasswordRepeat = new Common.UI.InputField({
                type: 'password',
                test: 0,
                style: 'width: 200px;',
                maxLength: 50,
                validateOnChange: false,
                validateOnBlur: false,
                validation: function (value) {
                    if (this.getValue() !== me.inputPassword.getValue()) {
                        return me.txtDifferentPwd;
                    }
                    return true
                },

            })
                .render(this.$el.findById('#permission-btn-password-repeat'));

            var btnStyle = 'width: 100%; height: 100%; white-space: normal; padding: 3px';

            // Включение защиты
            this.btnPermEnable = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtEnableProtection,
                disabled: false,
                menu: false,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-enable'))
                .on('click', function (event) {
                    me.onEnablePerm()
                });

            // Добавить исключение
            this.btnAddPerms = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtAllowAreaEditing,
                disabled: true,
                menu: false,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-add'))
                .on('click', function (event) {
                    me.onAddPerms()
                });

            // Удалить ред. обл.
            this.btnRemovePerms = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtProhibitAreaEditing,
                disabled: true,
                menu: false,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-remove'))
                .on('click', function (event) {
                    me.onRemovePerms()
                });

            // Удалить все ред. обл.
            this.btnRemoveAllPerms = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtResetSettings,
                disabled: false,
                menu: false,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-remove-all'))
                .on('click', function (event) {
                    me.onRemovePerms(['any'])
                });

            // Предыдушая область для редактирования
            this.btnPermPrev = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtFindPrevEditingArea,
                menu: false,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-prev'))
                .on('click', function (event) {
                    me.parent.api.SelectNextParaRunInPerms('prev')
                });

            // Следующая область для редактирования
            this.btnPermNext = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtFindNextEditingArea,
                menu: false,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-next'))
                .on('click', function (event) {
                    me.parent.api.SelectNextParaRunInPerms('next')
                });

            // Выделить текущую редактируемую область
            this.btnPermCur = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtSelectCurrentEditingArea,
                menu: false,
                disabled: true,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-cur'))
                .on('click', function (event) {
                    me.parent.api.SelectPermGroup()
                });

            // Выделить редактируемые области
            this.chHighlightEditableText = new Common.UI.CheckBox({
                el: $('#permission-ch-highlight')[0],
                labelText: this.txtHighlightEditableText,
                value: false
            }).on('change', function (event) {
                var isChecked = event.checked;
                me.parent.api.asc_setHighlightPermMode(isChecked);
                me.parent.api.asc_updatePermHighlights();
            });

            // Отключение защиты
            this.btnPermDisable = new Common.UI.Button({
                style: btnStyle,
                cls: 'btn normal dlg-btn',
                caption: me.txtDisableProtection,
                menu: false,
                visible: true
            })
                .render(this.$el.findById('#permission-btn-disable'))
                .on('click', function (event) {
                    me.onDisablePerm()
                });

            // Пароль отключения
            this.inputPasswordDisable = new Common.UI.InputField({
                type: 'password',
                test: 0,
                style: 'width: 200px;',
                maxLength: 50,
                validateOnChange: false,
                validateOnBlur: false,
            })
                .render(this.$el.findById('#permission-btn-password-disable'));

            return this;
        },
        onEnablePerm: function () {
            if (this.inputPassword.checkValidate() !== true) {
                this.inputPassword.focus();
                return;
            }
            if (this.inputPassword.getValue() !== this.inputPasswordRepeat.getValue()) {
                this.inputPasswordRepeat.checkValidate();
                this.inputPasswordRepeat.focus();
                return;
            }

            var pwd = this.inputPassword.getValue()
            this.inputPassword.setValue('')
            this.inputPasswordRepeat.setValue('')
            this.parent.api.asc_setPermMode(true, pwd)

            this.inputPasswordRepeat.checkValidate();
            this.updateStateScreen()
        },
        onDisablePerm: function () {
            if (!this.parent.api.getPermMode()) return;

            var pwd = this.inputPasswordDisable.getValue();
            this.parent.api.asc_setPermMode(false, pwd);
        },

        onChangePermsEd: function (ed) {
            var isPermMode = this.parent.api.getPermMode()

            if (!isPermMode) {
                this.parent.api.asc_changePermsEd(ed);
            }
        },

        onAddPerms: function () {
            var isPermMode = this.parent.api.getPermMode()

            if (!isPermMode) {
                this.parent.api.asc_addPerms();
                this.parent.api.asc_updatePermHighlights();
            }
        },

        onRemovePerms: function (isRemoveAll) {
            var isPermMode = this.parent.api.getPermMode()

            if (!isPermMode) {
                this.parent.api.asc_removePerms(isRemoveAll);
                this.parent.api.asc_updatePermHighlights();
            }
        },

        onClickClosePanel: function () {
            this.parent.permissionShowHide('hide')
            Common.NotificationCenter.trigger('leftmenu:change', 'hide');
        },
        updateStateScreen: function () {
            this.chHighlightEditableText.setValue(this.parent.api.getHighlightPermMode())
            var isPermMode = this.parent.api.getPermMode()

            var el = this.$el.findById('#permission-description')[0]
            if (isPermMode) {
                el.innerHTML = this.txtDisableDesc;

                this.btnPermDisable.show();
                this.btnPermPrev.show();
                this.btnPermNext.show();

                this.$el.findById('#permission-btn-password-disable-hub').show();
                this.$el.findById('#permission-edit-status').show();

                this.btnRemoveAllPerms.hide();
                this.btnRemovePerms.hide();
                this.btnPermEnable.hide();
                this.btnAddPerms.hide();
                this.inputPassword.hide();
                this.inputPasswordRepeat.hide();
                this.$el.findById('#permission-btn-password-hub').hide();
                this.$el.findById('#permission-btn-password-repeat-hub').hide();
                this.permUsers.hide();
            } else {
                el.innerHTML = this.txtEnableDesc;

                this.inputPasswordDisable.setValue('')

                this.btnRemoveAllPerms.show();
                this.btnRemovePerms.show();
                this.btnPermEnable.show();
                this.btnAddPerms.show();
                this.inputPassword.show();
                this.inputPasswordRepeat.show();
                this.$el.findById('#permission-btn-password-hub').show();
                this.$el.findById('#permission-btn-password-repeat-hub').show();

                this.btnPermDisable.hide();
                this.$el.findById('#permission-edit-status').hide();
                this.$el.findById('#permission-btn-password-disable-hub').hide();
                this.permUsers.show();
            }
        },
        onEndExecSetPermMode: function () {
            this.updateStateScreen()
        },
        onEndExecDisablePermMode: function () {
            this.updateStateScreen()

            var isPermMode = this.parent.api.getPermMode()
            if (isPermMode) {
                this.inputPasswordDisable.showError([this.txtDifferentPwd])
            } else {
                this.inputPasswordDisable.checkValidate()
            }
        },
        asc_onUpdateStateBtns: function (state) {
            // ************ Выставление состояний кнопок ************
            for (var key in state) {
                var el = null;
                if (key === "btnPermCur") {
                    el = this.btnPermCur;
                }
                if (key === "btnAddPerms") {
                    el = this.btnAddPerms;
                }
                if (key === "btnRemovePerms") {
                    el = this.btnRemovePerms;
                    this.permUsers.setDisabledUsers(!state[key]);
                }

                if (el && el.setDisabled) {
                    this[key].setDisabled(!state[key])
                }
            }

            if (state["allUsers"]) {
                this.permUsers.addUsers(state["allUsers"]);
            }
            if (!state["btnRemovePerms"]) {
                return; // не выставляем checkbox пользователям группам, если не выделена вся область
            }
            if (state["edGrp"]) {
                this.permUsers.setSelectGroupAll();
                return;
            }
            if (state["users"]) {
                this.permUsers.setSelectUsersAndGroups(state["users"]);
            }
        },
        onAllowEditTextInPerms: function () {
            document.getElementById('permission-edit-status')
                .innerHTML = this.txtAllowEditInPerms;
        },
        onDisallowEditTextInPerms: function () {
            document.getElementById('permission-edit-status')
                .innerHTML = this.txtDisallowEditInPerms;
        },
        show: function () {
            // на включение защиты
            if (!this.parent.api.asc_checkNeedCallback('asc_onEndExecSetPermMode')) {
                this.onEndExecSetPermModeBind = this.onEndExecSetPermMode.bind(this)
                this.parent.api.asc_registerCallback('asc_onEndExecSetPermMode', this.onEndExecSetPermModeBind);
            }
            // на выключение защиты
            if (!this.parent.api.asc_checkNeedCallback('asc_onEndExecDisablePermMode')) {
                this.onEndExecDisablePermModeBind = this.onEndExecDisablePermMode.bind(this)
                this.parent.api.asc_registerCallback('asc_onEndExecDisablePermMode', this.onEndExecDisablePermModeBind);
            }

            // разрешено редактирование области
            if (!this.parent.api.asc_checkNeedCallback('asc_onAllowEditTextInPerms')) {
                this.onAllowEditTextInPermsBind = this.onAllowEditTextInPerms.bind(this)
                this.parent.api.asc_registerCallback('asc_onAllowEditTextInPerms', this.onAllowEditTextInPermsBind);
            }
            // запрещено редактирование области
            if (!this.parent.api.asc_checkNeedCallback('asc_onDisallowEditTextInPerms')) {
                this.onDisallowEditTextInPermsBind = this.onDisallowEditTextInPerms.bind(this)
                this.parent.api.asc_registerCallback('asc_onDisallowEditTextInPerms', this.onDisallowEditTextInPermsBind);
            }

            // обновление состояние кнопок 
            if (!this.parent.api.asc_checkNeedCallback('asc_onUpdateStateBtns')) {
                this.asc_onUpdateStateBtnsBind = this.asc_onUpdateStateBtns.bind(this)
                this.parent.api.asc_registerCallback('asc_onUpdateStateBtns', this.asc_onUpdateStateBtnsBind)
            }

            Common.UI.BaseView.prototype.show.call(this, arguments);
            this.updateStateScreen()
            this.parent.api.UpdateStatePermRestriction()

            // обновить скролл Групп и Пользователей
            if (this.permUsers) {
                this.permUsers.scrollerGroups && this.permUsers.scrollerGroups.scrollTop();
                this.permUsers.scrollerUsers  && this.permUsers.scrollerUsers.scrollTop();
            }
        },

        hide: function () {
            Common.UI.BaseView.prototype.hide.call(this, arguments);
        },

        ChangeSettings: function (props) {
        },

        txtAllowEditInPerms: 'You are allowed to edit this area',
        txtDisallowEditInPerms: 'You are not allowed to edit this area',
        txtTitle: 'Restrict editing',
        txtEnableDesc: 'To protect the document from editing, you can mark it as read-only, but some parts of it will be editable.',
        txtDisableDesc: 'The document is protected from unauthorized editing.',
        txtIncorrectPwd: 'Invalid password',
        txtDifferentPwd: 'Passwords don\'t match',
        txtHighlightEditableText: 'Highlight editable areas',
        textClosePanel: 'Close',
        txtEnableProtection: 'Enable protection',
        txtAllowAreaEditing: 'Allow area editing',
        txtProhibitAreaEditing: 'Prohibit area editing',
        txtResetSettings: 'Reset the editing settings',
        txtFindPrevEditingArea: 'Find previous editable area',
        txtFindNextEditingArea: 'Find next editable area',
        txtSelectCurrentEditingArea: 'Select current editable area',
        txtDisableProtection: 'Disable protection',
        txtNewPassword: 'New password',
        txtRepeatPassword: 'Repeat password',
        txtPassword: 'Password',

    }, DE.Views.Permission || {}));
}); // R7 ];