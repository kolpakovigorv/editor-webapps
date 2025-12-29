// R7 [
define('documenteditor/main/app/view/PermissionUsersNotifyDialog',[], function () {
    'use strict';

    DE.Views.PermissionUsersNotifyDialog = Common.UI.Window.extend(_.extend({
        options: {
            width: 550,
            height: 'auto',
            header: true,
            cls: 'modal-dlg',
            resize: true,
            buttons: ['ok']
        },
        template: `
<style>
</style>
<img style="margin-right:5px;" src="<%= scope.imgInfoB64 %>">
<span><%= scope.txtDescription %></span>
`,
        initialize : function(options) {
            _.extend(this.options, {
                title: this.txtTitle,
                scope: this
            }, options || {})

            this.options.tpl = _.template(this.template)(this.options);
            Common.UI.Window.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.UI.Window.prototype.render.call(this);
            var $window = this.getChild()
            $window.find('.dlg-btn').on('click', _.bind(this.close, this))
        },
        txtTitle: 'Add users',
        txtDescription: 'Users, whose names did not pass the verification, were not added to the list.',
        imgInfoB64: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTggMWE3IDcgMCAxMC4wMDEgMTQuMDAxQTcgNyAwIDAwOCAxem0uNSAxMC4zNzVhLjEyNS4xMjUgMCAwMS0uMTI1LjEyNWgtLjc1YS4xMjUuMTI1IDAgMDEtLjEyNS0uMTI1di00LjI1YzAtLjA2OS4wNTYtLjEyNS4xMjUtLjEyNWguNzVjLjA2OSAwIC4xMjUuMDU2LjEyNS4xMjV2NC4yNXpNOCA2YS43NS43NSAwIDAxMC0xLjVBLjc1Ljc1IDAgMDE4IDZ6IiBmaWxsPSIjN0Q4NThDIi8+PC9zdmc+',
    }, DE.Views.PermissionUsersNotifyDialog || {}))
}); // R7 ];