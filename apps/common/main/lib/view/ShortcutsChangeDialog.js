// R7 [
define([
    'common/main/lib/component/Window'
], function () {
    'use strict';
    
    Common.UI.ShortcutsChangeDialog = Common.UI.Window.extend(_.extend({
        options: {
            width: 500,
            height: 'auto',
            header: true,
            cls: 'modal-dlg',
            resize: false,
            buttons: ['ok', 'cancel']
        },
        template: `
<div id="r7-shortcuts-change">
    <p class="r7-shortcuts-change__manual"><%= scope.txtManual %></p>
    <div id="r7-shortcuts-change__input"></div>
    <div class="r7-shortcuts-change__btns"></div>
</div>
`,

        style: `
<style>
/* контейнер */
#r7-shortcuts-change {
    width: 100%;
    height: 100%;

    font-size: 11px;
    line-height: 15px;

    color: #fff;
    color: var(--text-normal, #fff);
}

/* инструкция */
.r7-shortcuts-change__manual {
    text-align: center;
}

/* ввод нового сочетания */
#r7-shortcuts-change__input input {
    cursor: text;
}

/* кнопки */
.r7-shortcuts-change__btns {
    height: 22px;
    margin-top: 12px;
    pointer-events: none;
    display: flex;
    justify-content: center;
    text-align: center;
    gap: 5px;
}

.r7-shortcuts-change__btns span {
    margin: auto 0;
}
</style>
`,
        initialize : function(options) {
            _.extend(this.options, {
                title: this.txtTitle,
                scope: this
            }, options || {})

            if (options && options.parent) {
                this.parent = options.parent
            }
            if (options && options.shortcut) {
                this.selectedShortcut = options.shortcut;
            }

            this.options.tpl = _.template(this.template + this.style)(this.options);
            Common.UI.Window.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.UI.Window.prototype.render.call(this);

            // render
            this.renderInput();

            this.setDisableStateBtnOk(true);

            // общие
            this.$window.find('.dlg-btn').on('click', _.bind(this.onClickFooterBtns, this))
            this.$window.find('.form-control').css({
                height: '100%',
            })
        },

        // Поле ввода новой команды
        renderInput: function (e) {
            this.input = new Common.UI.InputField({
                el          : $('#r7-shortcuts-change__input'),
                style       : 'height: 26px; text-align: center;',
                editable: false
            });

            const self = this;
            this.input._input.on('focus',function () {
                window.addEventListener('keydown', self.onKeyPress.bind(self));
            });
            this.input._input.on('blur', function () {
                window.removeEventListener('keydown', self.onKeyPress.bind(self));
            });

            this.input.focus();
        },

        // нажатие клавиш
        onKeyPress: function (e) {
            if (e.repeat) {
                return;
            }

            let aDownKeys = this.getModifierKeys(e);
            let downKey = this.getKey(e);
            if (downKey && aDownKeys && aDownKeys.length) {
                aDownKeys.push(downKey)
                // заблокировать кнопку 'ok'
                if (this.parent.model.getShortcut(aDownKeys, e) ) {
                    this.setDisableStateBtnOk(true);
                } else {
                    // разблокировать кнопку 'ok'
                    this.aDownKeys = aDownKeys;
                    this.setDisableStateBtnOk(false);
                }
            } else {
                // заблокирвоать кнопку 'ok'
                this.setDisableStateBtnOk(true);
            }
            this.renderDownKeys(aDownKeys);

            /* if (downKey && !this.isExistShortcuts(aDownKeys)) {
                this.aDownKeys = aDownKeys;
                this.setDisableStateBtnOk(true);
            } else {
                this.setDisableStateBtnOk(false);
            } */
        },

        // получить нажатые клавиши модификаторы
        getModifierKeys: function (e) {
            let downKey = {
                alt: e.altKey,
                ctrl: e.ctrlKey,
                // meta: e.metaKey,
                shift: e.shiftKey,
            }

            let result = [];
            for (let key in downKey) {
                if (downKey[key]) {
                    result.push(key)
                }
            }
            return result;
        },

        // получить нажатую клавишу
        getKey: function (e) {
            const oAllow = {
                codes: [/F\d+/i, /Numpad\d+/i/*, 'Home', 'End', 'PageDown', 'PageUp', 'Delete', 'Insert'*/],
                keys: ['Key', 'Digit']
            }

            let key = oAllow.codes.find(v => e.code.match(v));

            if (key) {
                return e.key;
            }

            key = oAllow.keys.find(v => e.code.match(v));
            if (key) {
                return e.code.replace(key, '')
            }

            return null;
        },

        // рендер клавиш
        renderDownKeys: function (keys) {
            let btns = keys.map( (v, i) => `<button class="btn normal dlg-btn">${v.toUpperCase()}</button>
                ${i < keys.length - 1 ? '<span>+</span>': ''}`);
            let $btns = this.$window.find('.r7-shortcuts-change__btns');
            $btns.empty();
            $btns.append(btns);
        },

        // заблокировать/разблокировать OK для смены сочетания
        setDisableStateBtnOk: function (v) {
            let btn = this.$window.find('.dlg-btn[result="ok"]')[0];
            btn.disabled = v; 
        },

        // ОК, Отмена
        onClickFooterBtns: function (event) {
            var value = event.currentTarget.attributes['result'].value
            // Смена сочетания
            if (value === 'ok' && this.aDownKeys && this.selectedShortcut) {
                this.parent.model.overrideShortcut(this.aDownKeys, this.selectedShortcut);
                this.parent.updateList(this.parent.model.getList());
            }

            this.close();
        },

        txtTitle: "Changing the keyboard shortcut",
        txtManual: "Press the desired keyboard shortcut",
    }, Common.UI.ShortcutsChangeDialog || {}))
}); // R7 ];