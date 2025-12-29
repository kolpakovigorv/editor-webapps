// R7 [
define('documenteditor/main/app/view/PermissionUsersDialog',[], function () {
    'use strict';

    DE.Views.PermissionUsersDialog = Common.UI.Window.extend(_.extend({
        options: {
            width: 400,
            height: 'auto',
            header: true,
            cls: 'modal-dlg',
            resize: true,
            buttons: ['ok', 'cancel']
        },
        template: `
<style>
#permission-users-rookie {
    width: 100%;
    height: 100%;
}
</style>
<p><%= scope.txtDescription %></p>
<div id="permission-users-rookie"></div>
<p><%= scope.txtExapmple %></p>
`,
        initialize : function(options) {
            _.extend(this.options, {
                title: this.txtTitle,
                scope: this
            }, options || {})

            if (options && options.parent) {
                this.parent = options.parent
            }

            this.options.tpl = _.template(this.template)(this.options);
            Common.UI.Window.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.UI.Window.prototype.render.call(this);

            // Сырой список новых пользователей
            this.textAreaInput = new Common.UI.TextareaField({
                el          : $('#permission-users-rookie'),
                style       : 'width: 100%; height: 96px; margin-bottom: 11px;',
                value       : '',
                maxLength   : 255,
                validateOnBlur: true
            })
            this.textAreaInput.focus()
            this.textAreaInput._input.on('input', function (e) {
                var value = e.target.value
                if (this.parent && this.parent.correctionRawUsers) {
                    value = this.parent.correctionRawUsers(value)
                    this.textAreaInput.setValue(value)
                }
            }.bind(this));

            var $window = this.getChild()
            $window.find('.dlg-btn').on('click', _.bind(this.onClick, this))
            
            this.$window.find('.form-control').css({
                height: '100%',
            })
        },
        onClick: function (event) {
            var me = this;
            var waitWindow = new Common.UI.LoadMask({
                owner: $('#viewport'),
            });
            waitWindow.setTitle(this.txtDataProcessing);
            var value = event.currentTarget.attributes['result'].value
            if (value === 'ok') {
                var data = this.textAreaInput.getValue()
                this.parent.addedLdapDomain = this.parent.getLdapDomain();
                waitWindow.show();
                setTimeout(function () {
                    waitWindow.hide();
                    me.parent.addUsers(data)
                    if (data.trim()) {
                        new DE.Views.PermissionUsersNotifyDialog().show()
                    }
                    delete me.parent
                }, 600);
            }
            this.close();
        },
        txtDataProcessing: 'User verification...',
        txtOk: 'Ok',
        txtTitle: 'Add users',
        txtDescription: 'Enter the usernames (separated by semicolons):',
        txtExapmple: 'Example: name; DOMAIN\\name; username@domain.ru;',
    }, DE.Views.PermissionUsersDialog || {}))
}); // R7 ];