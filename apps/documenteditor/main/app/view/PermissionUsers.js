// R7 [
define([
    'jquery',
    'underscore',
    'text!documenteditor/main/app/template/PermissionUsers.template',
    'common/main/lib/util/utils',
    'common/main/lib/component/BaseView',
    'common/main/lib/component/Layout',
    'common/main/lib/component/TreeView',
    'documenteditor/main/app/view/PermissionUsersDialog',
    'documenteditor/main/app/view/PermissionUsersNotifyDialog'
], function ($, _, permissionUsersTemplate) {
    'use strict';

    DE.Views.PermissionUsers = Common.UI.BaseView.extend(_.extend({
        el: '#permission-users-hub',
        options: {},
        groups: [],
        users: [],
        ldapUsers: [],
        ldapTimerId: 0,
        template: _.template(`
            <div class="permission-users">
                <div class="permission-users-title"><%= scope.txtGroups %></div>
                <div id="permission-groups" class="permission-users-list"></div>
            </div>
            <div class="permission-users">
                <div class="permission-users-title"><%= scope.txtUsers %></div>
                <div id="permission-users" class="permission-users-list"></div>
            </div>
            <div>
                <div id="permission-users-icon"></div>
            </div>
            <style>
            .permission-users-other {
                display: flex;
                margin: 0 -5px;
                justify-content: flex-start;
                grid-gap: 6px;
                flex-wrap: nowrap;
            }
            .permission-users-other>*{
                flex: 0 1 auto;
            }
            #permission-users-hub>div { 
                margin: 0 0 10px 0;
            }
            .permission-users {
                white-space: nowrap;
            }
            .permission-users-title {
                margin-bottom: 5px;
            }
            .permission-users-list {
                position: relative;
                width: 100%;
                max-height: 105px;
                overflow: hidden;
            }
            .permission-users-list div {
                height: 18px;
            }
            </style>
        `),
        initialize: function (mode) {
            this.mode = mode;
            Common.UI.BaseView.prototype.initialize.call(this)
        },

        render: function () {
            if (!this.mode.isDesktopApp) {
                return this;
            }

            this.$el.html(this.template({scope: this}))

            var iconUsers = new Common.UI.Button({
                parentEl: this.$el.find('#permission-users-icon'),
                cls: 'btn-toolbar',
                iconCls: 'toolbar__icon btn-users-share',
                caption: this.txtOtherUsers,
                dataHint: '1',
                dataHintDirection: 'left',
                dataHintOffset: 'medium'
            });

            var self = this
            iconUsers.on('click', function (e) {
                new DE.Views.PermissionUsersDialog({parent: self}).show()
            });

            this.scrollerGroups = new Common.UI.Scroller({
                el: $('#permission-groups'),
                suppressScrollX: true,
                alwaysVisibleY: true,
                wheelSpeed: 3
            });
            this.scrollerUsers = new Common.UI.Scroller({
                el: $('#permission-users'),
                suppressScrollX: true,
                alwaysVisibleY: true,
                wheelSpeed: 3
            });

            // Добавляем Группу Все
            this.addGroup([this.txtAll]);

            return this;
        },

        // Запрос домена ldap
        getLdapDomain: function() {
            try {
                var res = JSON.parse(
                    window.AscDesktopEditor.execCommand(
                        "R7ModuleLoader",
                        "R7LDAPClient",
                        JSON.stringify({
                            "method": "get_domain_name", 
                            "args":{}
                        })
                    )
                );
                if (res && res.data && res.data.length) {
                    var currentLdapDomain = res.data.map(function(domain) {
                        var domainName = domain
                            ? decodeURIComponent(escape(atob(domain))).trim().replace(/\n/g, '')
                            : '';
                        return domainName;
                    });
                    return {
                        genericDomain: !!currentLdapDomain.length && (currentLdapDomain[0].includes(".") ? currentLdapDomain[0] : currentLdapDomain[1]) || "",
                        localDomain:   !!currentLdapDomain.length && (currentLdapDomain[1].includes(".") ? currentLdapDomain[0] : currentLdapDomain[1]) || ""
                    };
                }
            } catch(error) {
                console.warn(error)
            }
        },

        // Запрос ФИО пользователей ldap
        getLdapUsers: function(users) {
            if (!users.length) return;

            var ldapDomain = this.getLdapDomain();
            var isPlatformWindows = window.navigator.userAgentData.platform === 'Windows';
            var domainSeparator = '\u005C' // is Backslash escape code "\\"
            var separatorRegex = /^\\+/;

            var usersMap = users.reduce(function(acc, cur, i) {
                acc[cur] = i;
                return acc;
            }, {});

            var usersToB64 = users.map(function(user) {
                // Урезанный домен - [ldapDomain.localDomain] (AD)
                // Полный домен - [ldapDomain.genericDomain] (AD.RU)
                if (ldapDomain.localDomain && ldapDomain.genericDomain) {
                    var cleanUserName = '';
                    var _ldapDomain = ldapDomain.localDomain;
                    // Если в начале имени есть сепаратор, удаляем
                    if (separatorRegex.test(user)) {
                        user = user.replace(separatorRegex, '')
                    }

                    var userInputDomain = user && user.includes(domainSeparator) && user.split(domainSeparator)[0];
                    // Если MS Word не пропускает пользователя в формате AD.RU\username то и мы тоже
                    if (userInputDomain && userInputDomain.toLowerCase() === ldapDomain.genericDomain) {
                        user = '';
                    }
                    if (isPlatformWindows) {
                        // Пропускает пользователя в форматах AD\username, ad\username
                        if (user.includes(_ldapDomain.toLowerCase() + domainSeparator) ||
                            user.includes(_ldapDomain.toUpperCase() + domainSeparator)) {
                            cleanUserName = user.split(domainSeparator)[1];
                            user = ldapDomain.genericDomain + domainSeparator + cleanUserName
                        }
                        // Пропускает пользователя в формате username@ad.ru
                        if (user.includes('@' + ldapDomain.genericDomain)) {
                            cleanUserName = user.split("@")[0];
                            user = ldapDomain.genericDomain + domainSeparator + cleanUserName
                        }
                        // Пропускает чистое имя - username
                        if (!user.includes(domainSeparator) && !user.includes('@')) {
                            user = ldapDomain.genericDomain + domainSeparator + user;
                        }
                    } else {
                        var separatorIndex = user.indexOf(domainSeparator);
                        if (separatorIndex !== -1) {
                            user = user.slice(separatorIndex);
                            user = user.replace(separatorRegex, '')
                        }
                    }
                }
                user = user.replace(/\n/g, '');

                return btoa(unescape(encodeURIComponent(user))); // str to b64
            });

            try {
                var res = JSON.parse(window.AscDesktopEditor.execCommand(
                    "R7ModuleLoader",
                    "R7LDAPClient",
                    JSON.stringify({
                        "method": "resolve_user_names", 
                        "args" : {
                            "users" : usersToB64 
                        }
                    })
                ));

                if (res && res.data && res.data.length) {
                    for(var oUser in usersMap) {
                        var modUser = decodeURIComponent(escape(atob(res.data[usersMap[oUser]])));
                        usersMap[oUser] = oUser && oUser.includes("@") ? oUser : modUser.replace(/\n/g, '');
                    }

                    return usersMap;
                }
            } catch (error) {
                console.error(error)
            }
        },

        // пользователи: добавление
        correctionRawUsers: function(users) {
            if (typeof users === 'string') {
                users = users.replace(/[^a-zA-Zа-яА-Я0-9; !"#$%&'()*+,-./:;<=>?@[\\]\^_`{\|}~]/g, '')
            }
            return users
        },

        isObject: function(item) {
            return typeof item === "object" && !Array.isArray(item) && item !== null;
        },

        // пользователи: добавление
        addUsers: function(newUsers) { // users:[string; object; array]
            var self = this;

            var waitWindow = new Common.UI.LoadMask({
                owner: $('#viewport'),
            });
            waitWindow.setTitle(this.txtDataProcessing);

            if (typeof newUsers === 'string') {
                newUsers = this.correctionRawUsers(newUsers)
                newUsers = newUsers.split(';').map(function(user) { return user.trim() });
                // модификация добавленных пользователей для записи в xml
                if (this.addedLdapDomain.genericDomain) {
                    var isPlatformWindows = window.navigator.userAgentData.platform === 'Windows';
                    var ldapDomain = self.addedLdapDomain;
                    var allLdapUsers = this.getLdapUsers(newUsers);
                    var domainSeparator = '\u005C';
                    var separatorRegex = /^\\+/;

                    if (allLdapUsers) {
                        var modUsers = [];

                        for(var i = 0; i < newUsers.length; i++) {
                            var user = newUsers[i];
                            var _ldapDomain = ldapDomain.localDomain;
                            
                            // Если в начале имени есть сепаратор, удаляем
                            if (separatorRegex.test(user)) {
                                user = user.replace(separatorRegex, '')
                            }

                            var userInputDomain = user && user.includes(domainSeparator) && user.split(domainSeparator)[0];

                            if (!allLdapUsers[user]) {
                                continue
                            }
                            // Если MS Word не пропускает пользователя в формате AD.RU\username то и мы тоже
                            if (userInputDomain && userInputDomain.toLowerCase() === ldapDomain.genericDomain) {
                                continue
                            }
                            // Приводим пользователей в форматах AD\username, ad\usename
                            // к единому виду для исключения дублирования
                            if (user.includes(_ldapDomain.toLowerCase() + domainSeparator) ||
                                user.includes(_ldapDomain.toUpperCase() + domainSeparator)) {
                                var cleanUserName = user.split(domainSeparator)[1];
                                user = _ldapDomain.toUpperCase() + domainSeparator + cleanUserName;
                            }

                            if (!user.includes(domainSeparator) && !user.includes('@')) {
                                if (!isPlatformWindows && _ldapDomain.includes('.')) {
                                    var domainEnd = _ldapDomain.slice(_ldapDomain.indexOf('.'));
                                    _ldapDomain =  _ldapDomain.slice(0, -domainEnd.length).toUpperCase()
                                }
                                user = _ldapDomain + domainSeparator + user;
                            }
                            user = user.replace(/\n/g, '');
                            modUsers.push(user);
                        };
                        newUsers = modUsers;
                    }
                }
            }

            if (this.isObject(newUsers)) {
                newUsers = Object.keys(newUsers);
            }

            if (!Array.isArray(newUsers)) {
                console.warn('PermissionUsers.addUsers users are not an [string; object; array]');
                return;
            }

            // проверка на наличие такого пользователя в списке созданных
            function isExistsUser(name) {
                for (var i=0, len=self.users.length; i<len; i++) {
                    var el = self.users[i];
                    if (name === el.options.originData) {
                        return true;
                    }
                }
                return false;
            }

            // удаляем дубликаты и заполняем массив
            var aUsers = [];
            var oNewUsers = Object.assign({}, newUsers);
            for (var key in oNewUsers) {
                var el = oNewUsers[key].trim();
                if (aUsers.indexOf(el) === -1 && !isExistsUser(el)) {
                    aUsers.push(el)
                }
            }

            if (!aUsers.length) {
                return
            }
            this.ldapUsers = aUsers;
            var els = [];
            for (var i=0, len=aUsers.length; i<len;i++) {
                var el = aUsers[i];

                if (!el) {
                    continue
                }

                var user = new Common.UI.CheckBox({
                    value: false,
                    originData: el,
                    labelText: el,
                    id: Common.UI.getId(),
                    disabled: this.groups[0].disabled
                }).on('change', function() {
                    self.onChangeSelectUsers();
                    self.emitUsersState();
                });

                this.users.push(user);
                els.push(user.render().el)
            }

            var permissionUsersContainer = $('#permission-users');
            permissionUsersContainer.append(els);
            this.scrollerUsers.scrollTop()
            
            waitWindow.show();
            this.ldapTimerId = setTimeout(function() {
                waitWindow.hide();
                self.showLdapUsers(self.users);
                clearTimeout(self.ldapTimerId)
            }, 600); // в среднем нужно от 600 ms чтобы успел отобразиться прелоадер (waitWindow)
        },

        showLdapUsers: function(usersEl) {
            var allLdapUsers = this.getLdapUsers(this.ldapUsers);

            if (allLdapUsers && usersEl) {
                for (var i = 0; i < usersEl.length; i++) {
                    var user = usersEl[i];
                    var userOriginData = user.options.originData;

                    if (!allLdapUsers[userOriginData]) {
                        continue
                    }

                    user.options.labelText = allLdapUsers[userOriginData];
                    user.render();
                }
            }
        },

        // пользователи: сброс checked всех пользователей
        resetSelectUsers: function() {
            for (var i=0, len=this.users.length; i<len;i++) {
                this.users[i].setValue(false, true)
            }
        },

        // пользователи: выбор пользователем
        onChangeSelectUsers: function() {
            var users = []

            for (var i=0, len=this.users.length; i<len;i++) {
                var item = this.users[i]
                if (item.checked) {
                    users.push(item)
                }
            }

            this.resetSelectGroups();

            if (users.length < 2) {
                return;
            }

            // создаем новую группу, только если текущие выделенные группы не покрывают всех выделенных пользователей
            var groups = this.getGroupsWithUsers(users);
            if (groups.length) {
                for (var i=0, len=groups.length; i<len; i++) {
                    groups[i].setValue(true, true)
                }
            } else {
                this.addGroup(users)
            }
        },

        getCheckedUsers: function() {
            var res = "";
            for (var i = 0, len = this.users.length; i < len; i++) {
                var item = this.users[i];
                if (item.checked) {
                    res += item.options.originData + ";";
                }
            }
            return res;
        },

        // группы: добавление
        addGroup: function(users) {
            var self = this;
            var labelText = "";
            var value = true;

            if (users[0] === this.txtAll) {
                labelText = this.txtAllUsers
                value = false
            } else {
                for (var i=0; i<users.length; i++) {
                    labelText += users[i].options.labelText + ', '
                }
                labelText = labelText.substring(0, labelText.length - 2);
            }

            var group = new Common.UI.CheckBox({
                labelText: labelText,
                value: value,
                users: users,
                id: Common.UI.getId(),
                disabled: false
            }).on('change', function(e) {
                // self.onChangeSelectGroup(e)
                // self.emitUsersState()

                // запоминаем список выбранных пользователей
                var usersCheked = self.getCheckedUsers();
                self.onChangeSelectGroup(e);
                var usersChekedBefore = self.getCheckedUsers();

                // генерируем событие только если изменились выбраныне пользователи или нет пользователей вообще
                if (!usersChekedBefore || usersCheked !== usersChekedBefore) {
                    self.emitUsersState();
                }
            });

            this.groups.push(group);
            $('#permission-groups').append(group.render().el)
            this.scrollerGroups.scrollTop()
        },
        /* 
            группы: получить группы которые содержат всех checked пользователей
            если группы не содержат всех выбранных пользователей, но возвращаем false
        */
        getGroupsWithUsers: function(users) {
            // ************* попытка найти всех checked пользователей из разных групп *************
            var usersCopy = Array.from(users);
            var groups = [];

            for (var i = 1, len = this.groups.length; i < len; i++) {
                // формируем список пользователей которые отмечены
                var usersExists = [];
                var group = this.groups[i];

                for (var j = 0, lenUsers = group.options.users.length; j < lenUsers; j++) {
                    var user = group.options.users[j];
                    var name = user.options.originData;
                    var idx = users.findIndex(function(user) {
                        return user.options.originData === name
                    });

                    if (idx !== -1) {
                        usersExists.push(name);
                        continue;
                    }
                    usersExists = [];
                    break;
                }

                // удаляем пользователей из копии искомого списка пользователей которые уже отмечены в группах
                if (usersExists.length) {
                    groups.push(group);

                    for (var k = 0, lenUsersExists = usersExists.length; k < lenUsersExists; k++) {
                        var item = usersExists[k];
                        var idx = usersCopy.findIndex(function(user) {
                            return user.options.originData === item
                        });
                        if (idx !== -1) {
                            usersCopy.splice(idx, 1);
                        }
                    }
                }
            }

            // если составные группы со всеми пользователями найдены, возвращаем список групп
            if (!usersCopy.length) {
                return groups;
            }

            // ************* попытка найти существующую группу со всем пользователям сразу *************
            function isSame(arr, arr2) {
                if (arr.length !== arr2.length) {
                    return false
                }

                for (var i=0, len=arr.length; i<len;i++) {
                    if (arr2.indexOf(arr[i]) === -1) {
                        return false
                    }
                }
                return true
            }

            // попытка найти существующую группу со всем пользователям сразу
            for (var i=1, len=this.groups.length; i<len;i++) {
                var group = this.groups[i]
                var item = group.options.users
                if (isSame(item, users)) {
                    return [group]
                }
            }
            // группа не найдена
            return false
        },

        // группы: сброс checked всех групп
        resetSelectGroups: function() {
            for (var i=0, len=this.groups.length; i<len;i++) {
                var item = this.groups[i]
                item.setValue(false, true)
            }
        },

        // группы: получить список всех checked групп
        getSelectGroups: function() {
            var res = [];
            for (var i=0, len=this.groups.length; i<len;i++) {
                var item = this.groups[i];
                if (item.checked) {
                    res.push(item);
                }
            }
            return res;
        },

        // группы: пользовательский выбор групп
        onChangeSelectGroup: function(e) {
            // сборс выделений пользователей
            /* for (var i=0, len=this.users.length; i<len;i++) {
                this.users[i].setValue(false, true)
            } */
            this.resetSelectUsers();

            // Если выбрали Группу "Все" удаляем все остальные checked
            if (e === this.groups[0] && this.groups[0].checked) {
                this.resetSelectGroups();
                this.groups[0].setValue(true, true);
                return;
            }
            this.groups[0].setValue(false, true);

            // выставляем checked пользователям в выбранных группах
            for (var i=1, len=this.groups.length; i<len;i++) {
                var item = this.groups[i];
                if (item.checked) {
                    for (var j=0, countUsers=item.options.users.length; j<countUsers;j++) {
                        var user = item.options.users[j];
                        user.setValue(true, true);
                    }
                }
            }
        },

        // пользователи: принудительная установка checked пользователей и групп из sdkjs
        setSelectUsersAndGroups: function(users) {
            // ***************** тихий сброс и выставление checked пользователям *****************
            this.resetSelectUsers();

            // выставление checked текущим пользователям
            for (var i=0, len=this.users.length; i<len;i++) {
                var item = this.users[i]
                if (users[item.options.originData]) {
                    item.setValue(true, true);
                }
            }

            // ***************** тихий сброс и выставление checked группам *****************
            // если текущие выбранные группы содерджат всех выбранных пользователей без лишних НЕ-выбранных пользователей, 
            // тогда не создаем новых групп и не выставляем им checked
            var usersFromCheckedGrps = {};
            for (var i=1, len=this.groups.length; i<len;i++) {
                var grp = this.groups[i];
                if (!grp.checked) {
                    continue;
                }

                for (var j = 0, lenUsers = grp.options.users.length; j < lenUsers; j++) {
                    var user = grp.options.users[j];
                    var name = user.options.originData;

                    // есть checked группа без checked пользователя, что-то пошло не так, делаем полное переопределение checked групп
                    if (!user.checked) {
                        // вызывается для создания новых групп и выставления checked
                        return this.onChangeSelectUsers();
                    }
                    usersFromCheckedGrps[name] = true;
                }
            }

            // если выбранные пользователи не совпадают, делаем полное переопределение checked групп
            if (Object.keys(users).length === Object.keys(usersFromCheckedGrps).length) {
                for (var key in users) {
                    if (!(key in usersFromCheckedGrps)) {
                        return this.onChangeSelectUsers();
                    }
                }
                return;
            }

            // если не оказалось выбранных групп или выбранные группы не покрывают всех выбранных пользователей
            // вызывается для создания новых групп и выставления checked. 
            // предполагается что должно вызываться только при первом выделении perm промежутка
            this.onChangeSelectUsers();
        },

        // группа "Все": принудительная установка checked Группе "Все" из sdkjs
        setSelectGroupAll: function() {
            // сброс всех checked
            this.resetSelectUsers();
            this.resetSelectGroups();

            // выставляем Группе "Все" checked
            if (this.groups[0]) {
                this.groups[0].setValue(true, true);
            }
        },

        // блокировка/разблокировка checkbox пользователей и групп
        setDisabledUsers : function(val) {
            for (var i = 0, len = this.users.length; i < len; i++) {
                var el = this.users[i];
                el.setDisabled(val);
                if (val) {
                    el.setValue(false, true);
                }
            }
            for (var i = 0, len = this.groups.length; i < len; i++) {
                var el = this.groups[i];
                el.setDisabled(val);
                if (val) {
                    el.setValue(false, true);
                }
            }
        },

        emitUsersState : function() {
            this.fireEvent('change:users', this.users)
        },
        txtDataProcessing: 'Data processing...',
        txtAllUsers: 'All',
        txtUsers: 'Users:',
        txtGroups: 'Groups',
        txtOtherUsers: 'Other users...',
        txtAll: 'all'
    }, DE.Views.PermissionUsers || {}))
}); // R7 ];