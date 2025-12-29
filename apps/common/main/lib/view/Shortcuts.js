// R7 [
define([
    'common/main/lib/component/Window'
], function () {
    'use strict';

    Common.UI.Shortcuts = Common.UI.Window.extend(
        _.extend({
            initialize: function (options) {
                var obj = {};
                _.extend(
                    obj,
                    {
                        width: 600,
                        height: 516,
                        header: true,
                        cls: 'modal-dlg',
                        id: 'r7-shortcuts-modal',
                        title: this.txtTitle,
                        buttons: [
                            'ok', 
                            {
                                value: 'defaultShortcuts',
                                caption: Common.Locale.get("defaultShortcuts",{ name:"Common.Translation", default: "Default shortcuts" })
                            }
                        ],
                        scope: this,
                    },
                    options,
                );
                this.prefix = 'r7-shortcuts__';
                this.template = `
<div class="r7-shortcuts">
    <div id="r7-shortcuts__search"></div>
    <div id="r7-shortcuts-list" class="r7-shortcuts__list"></div>
</div>
`;

                this.style = `
<style>
.r7-shortcuts {
    cursor: default;

    font-size: 11px;
    line-height: 15px;

    color: #fff;
    color: var(--text-normal, #fff);
}
/* поиск */
/* .r7-shortcuts__search {
    -webkit-appearance: none;
    appearance: none;
    border: 1px solid var(--border-divider);
    box-sizing: border-box;
    border-radius: 2px;
    padding: 0 6px;
    margin: 0 0 16px;
    height: 26px;
    width: 100%;
    background-color: var(--background-normal);
}

.r7-shortcuts__search::placeholder {
    color: #fff;
    color: var(--text-normal, #fff);
} */

/* список команд */
.r7-shortcuts__list {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 370px;
    overflow: hidden;
}

/* столбец комбинаций */
.r7-shortcuts__shortcut {
    display: flex;
    flex-direction: row;
    justify-content: flex-start;
    gap: 5px;
    align-items: center;
}
.r7-shortcuts__box-col-5 {
    flex: 0 0 calc(100% * 5 / 12);
    max-width: calc(100% * 5 / 12);
}
.r7-shortcuts__box-col-6 {
    flex: 0 0 50%;
    max-width: 50%;
}

/* описание команды */
.r7-shortcuts__box-col-7 {
    flex:0 0 calc(100% * 7 / 12);
    max-width: calc(100% * 7 / 12);
}

/* строка - описание и сочетание */
.r7-shortcuts__item {
    display: flex;
    flex-direction: row;
    justify-content: flex-start;
    align-items: center;
    border-top: var(--scaled-one-px, 1px) solid var(--border-divider);
    cursor: pointer;
    background-color: var(--background-normal);
    transition: background-color 300ms ease-out;
    padding: 10px 50px 10px 16px;
}
.r7-shortcuts__inactive {
    display: none;
}
.r7-shortcuts__item * {
    pointer-events: none;
    cursor: default;
}
.r7-shortcuts__selected, .r7-shortcuts__item:hover {
    background-color: var(--highlight-button-hover);
}

/* первая линия сверху */
.r7-shortcuts__item:last-child {
    border-bottom: var(--scaled-one-px, 1px) solid var(--border-divider);
}
</style>
`;

                obj.tpl = _.template(this.template + this.style)(obj);
                Common.UI.Window.prototype.initialize.call(this, obj);
            },

            render: function () {
                Common.UI.Window.prototype.render.call(this);

                // скролл списка команд
                this.scrollerShortcuts = new Common.UI.Scroller({
                    el: $('#r7-shortcuts-list'),
                    suppressScrollX: true,
                    alwaysVisibleY: true,
                    wheelSpeed: 3
                });

                setTimeout(() => {
                    this.scrollerShortcuts.scrollTop();
                }, 0);

                // обработчик на клик по списку
                $('#r7-shortcuts-list').on('click', this.clickShortcut.bind(this));

                // поиск команд
                this.input = new Common.UI.InputField({
                    el: $('#r7-shortcuts__search'),
                    style: 'height: 26px; margin-bottom: 16px;',
                    placeHolder: this.txtSearch,
                    validateOnBlur: false,
                    validateOnChange: true
                }).on('changing', (cmp, newValue, oldValue) => {
                    this.updateList(this.search(newValue));
                    this.scrollerShortcuts.scrollTop(0);
                });

                this.$window.find('.dlg-btn').on('click', _.bind(this.onClickFooterBtns, this))
                this.$window.find('.form-control').css({
                    height: '100%',
                })
            },

            show: function () {
                Common.UI.Window.prototype.show.apply(this, arguments);
                // this.model.overrideDefaultShortcuts();
                this.updateList(this.model.getList());
            },

            // поиск
            search: function (searchText) {
                let list = this.model.getList();

                return list.filter((e) => {
                    let item = this.model.get('shortcuts').find(el => el.shortcut === e.key)

                    if ((item && item.description) && (e && e.shortcut)) {
                        return (
                            (e.shortcut.toLowerCase().includes(searchText.toLocaleLowerCase())) ||
                            (item.description.toLowerCase().includes(searchText.toLocaleLowerCase()))
                        )
                    }
                });
            },

            // полностью отрендерить текущий список команд
            updateList: function (list) {
                $('#r7-shortcuts-modal .r7-shortcuts__item').remove();
                let view = this.getListView(list)
                const $listView = $('#r7-shortcuts-modal .r7-shortcuts__list');
                $listView.append(view);
            },

            // открыть окно для смены сочетания
            clickShortcut: function (e) {
                // todo возможно стоит добавить проверку на то, существует ли такое сочетание
                // в defaults или localStorage прежде чем открыть окно для смены.
                new Common.UI.ShortcutsChangeDialog({
                    parent: this,
                    shortcut: e.target.id.replace(this.prefix, '')
                }).show();
            },

            // получить объект по сочетанию
            getShortcutDescription: function (sShortcut) {
                let defaultShortcuts = this.model.get('shortcuts');
                let storage = this.model.getAllShortcutsFromLocalStorage();
                let storageEl = storage.find(el => el.shortcut === sShortcut);

                let item;
                if (storageEl && storageEl.defaultShortcut) {
                    item = defaultShortcuts.find(el => el.shortcut === storageEl.defaultShortcut)
                    if (item) {
                        return item
                    }
                }

                item = defaultShortcuts.find(el => el.shortcut === sShortcut)

                if (item) {
                    return item;
                }
                return false;
            },

            // сформировать html списка команд
            getListView: function (list) {
                let result = "";


                list.forEach((e) => {
                    let item = this.getShortcutDescription(e.key);

                    /* console.log('');
                    console.log('item', item);
                    console.log('e', e); */

                    if (item) {
                        let keysView = e.shortcut.toUpperCase()
                            .split('+')
                            .map(shItem => `<button class="btn normal dlg-btn">${shItem}</button>`)
                            .join(' + ');

                        result += `
                                <div class="r7-shortcuts__item" id="${this.prefix}${item.shortcut}">
                                    <div class="r7-shortcuts__box-col-7">${item.description}</div>
                                    <div class="r7-shortcuts__box-col-5 r7-shortcuts__shortcut">${keysView}</div>
                                </div>
                            `;
                    }
                })
                return result;
            },

            // ОК, Отмена...
            onClickFooterBtns: function (event) {
                var value = event.currentTarget.attributes['result'].value
                if (value === 'defaultShortcuts') {
                    let editor = this.model.editor.toLowerCase()
                    localStorage.setItem(`${editor}-shortcuts`, JSON.stringify([]));
                    new Common.UI.ShortcutsNotifyDialog().show();
                    return;
                }
                this.close();
            },

            txtTitle: "Keyboard Shortcuts",
            txtSearch: "Search through the list of keyboard shortcuts"
        }, Common.UI.Shortcuts || {})
    )
})
// R7 ]