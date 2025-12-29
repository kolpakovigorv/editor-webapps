// R7 [

if (window.Common === undefined) {
    window.Common = {};
}

Common.Models = Common.Models || {};

define([
    'underscore',
    'backbone',
], function(_, Backbone){
    'use strict';

    Common.Models.Shortcuts = Backbone.Model.extend(_.extend({
            initialize: function () {
                this.editor = window.SSE ? 'sse' : (window.PE ? 'pe' : 'de');
                this.keyStorage = `${this.editor}-shortcuts`;

                this.MAC = 'mac';
                this.WIN = 'win';
                this.LINUX = 'linux';
                this.editorDE = 'de';
                this.editorSSE = 'sse';
                this.editorPE = 'pe';

                let platform = window.navigator.userAgentData.platform.toLowerCase();
                /* Все сбрасывают свое поведение в DE
                'command+k' // комментарии
                'command+d'
                'command+s'
                'command+p'

                'ctrl+s' // сохранить
                'ctrl+p'
                'ctrl+k'
                'ctrl+d'
                 */

                /* Нужно вынести в публичную функцию в DE
                'alt+h' // добавить комментарий DE.Controllers.DocumentHolder
                 */

                this.set('shortcuts', [
                    // sdkjs

                    // web-apps
                    {
                        action: 'escape',
                        shortcut: 'esc',
                        description: this.txtEscape,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.MAC, this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },

                    // save
                    {
                        action: 'save',
                        shortcut: 'command+shift+s', 
                        description: this.txtSave,
                        module: 'getController("LeftMenu")', 
                        handler: 'onShortcut',
                        os: [this.MAC],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },
                    {
                        action: 'save',
                        shortcut: 'ctrl+shift+s', 
                        description: this.txtSave,
                        module: 'getController("LeftMenu")', 
                        handler: 'onShortcut',
                        os: [this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },

                    // search
                    {
                        action: 'search',
                        shortcut: 'command+f',
                        description: this.txtSearch,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.MAC],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },
                    {
                        action: 'search',
                        shortcut: 'ctrl+f',
                        description: this.txtSearch,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },

                    {
                        action: 'replace',
                        shortcut: 'ctrl+h',
                        description: this.txtReplace,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },

                    // comments
                    {
                        action: 'comments',
                        shortcut: 'command+shift+h',
                        description: this.txtComments,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.MAC],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },
                    {
                        action: 'comments',
                        shortcut: 'ctrl+shift+h',
                        description: this.txtComments,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },

                    {
                        action: 'help',
                        shortcut: 'f1',
                        description: this.txtHelp,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.MAC, this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                        
                    },

                    // file
                    {
                        action: 'file',
                        shortcut: 'alt+f',
                        description: this.txtFile,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.MAC, this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },

                    // chat
                    {
                        action: 'chat',
                        shortcut: 'ctrl+alt+q',
                        description: this.txtChat,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },
                    {
                        action: 'chat',
                        shortcut: 'alt+q',
                        description: this.txtChat,
                        module: 'getController("LeftMenu")',
                        handler: 'onShortcut',
                        os: [this.MAC, this.WIN, this.LINUX],
                        editors: [this.editorDE, this.editorSSE, this.editorPE]
                    },
                ]
                    .filter(x => x && x.os && x.os.some(e => platform.startsWith(e)))
                    .filter(x => x && x.editors && x.editors.includes(this.editor)));

                this.api = window[this.editor.toUpperCase()].getController('Viewport').getApi();
            },

            getList: function () {
                const allShortcuts = Common.util.Shortcuts.getAllShortcuts();

                let oSdkjsShortcuts = this.api.asc_getAllShortcuts();

                let aSdkShortcuts = [];
                for (let key in oSdkjsShortcuts) {
                    let el = oSdkjsShortcuts[key];
                    aSdkShortcuts.push({
                        shortcut: `${el["CtrlKey"] ? 'ctrl+' : ''}${el["ShiftKey"] ? 'shift+' : ''}${el["AltKey"] ? 'alt+' : ''}${String.fromCharCode(el["KeyCode"])}`,
                        type: +key
                    });
                    
                }
                return allShortcuts || [];
            },

            // замена горячих клавиш на те, что в localStorage
            overrideDefaultShortcuts: function () {
                let storage = this.getAllShortcutsFromLocalStorage();

                storage.forEach(item => {
                    if (item && ('defaultShortcut' in item) && item['defaultShortcut']
                        && ('shortcut' in item) && (item['shortcut'])) {

                        let defaultShortcut = this.get('shortcuts').find(el => el.shortcut === item.defaultShortcut)
                        if (!defaultShortcut || !defaultShortcut.action) {
                            console.warn('Не найден defaultShortcut', defaultShortcut)
                            return;
                        }

                        let oHandler = this.getHandler(item['defaultShortcut']);

                        if (!oHandler || !oHandler.action || !oHandler.module || !oHandler.handler) {
                            return;
                        }

                        // удаляем старый
                        Common.util.Shortcuts.removeShortcuts({
                            shortcuts: {
                                [item['defaultShortcut']]: _.bind(oHandler.handler, oHandler.module, oHandler.action)
                            }
                        });

                        // добавляем новый
                        Common.util.Shortcuts.delegateShortcuts({
                            shortcuts: {
                                [item['shortcut']]: _.bind(oHandler.handler, oHandler.module, oHandler.action)
                            }
                        });
                    }
                })
            },

            // удалить сочетание из window
            removeShortcut: function (sShortcut, oHandler) {
                if (!sShortcut || !oHandler || !oHandler.action) {
                    console.warn(`[removeShortcut] Not defined: ${ !sShortcut ? 'sShortcut' : '' } ${ !oHandler ? 'fHandler' : '' } ${ !oHandler.action ? 'oHandler.action' : '' }`);
                    return false;
                }

                if (oHandler.module && oHandler.handler) {
                    // console.log('rm', sShortcut, oHandler.handler, oHandler.module, oHandler.action)

                    // удаляем старый
                    Common.util.Shortcuts.removeShortcuts({
                        shortcuts: {
                            [sShortcut]: _.bind(oHandler.handler, oHandler.module, oHandler.action)
                        }
                    });
                }
            },

            // назначить сочетание
            delegateShortcut: function (sShortcut, oHandler) {
                if (!sShortcut || !oHandler || !oHandler.action) {
                    console.warn(`[removeShortcut] Not defined: ${ sShortcut ? 'sShortcut' : '' } ${ fHandler ? 'fHandler' : '' } ${ sAction ? 'sAction' : '' }`);
                    return false;
                }

                if (oHandler.module && oHandler.handler) {

                    // добавляем новый
                    Common.util.Shortcuts.delegateShortcuts({
                        shortcuts: {
                            [sShortcut]: _.bind(oHandler.handler, oHandler.module, oHandler.action)
                        }
                    });
                }
            },

            // переопределить сочетание
            overrideShortcut: function (aOfferShortcut, sOriginalShortcut) {
                // console.clear();

                let sOfferShortcut = aOfferShortcut.join('+').toLowerCase()

                if (!sOfferShortcut) {
                    return;
                }

                // проверка наличия параметра
                if (!sOriginalShortcut) {
                    return;
                }

                // console.log('');
                // console.log('overrideShortcut Смена сочетания', sOriginalShortcut, ' =>', sOfferShortcut);

                let storage = this.getAllShortcutsFromLocalStorage();
                // console.log('storage', storage);

                // если уже используется сочетание запрещаем повторное использование
                let shortcut = this.getShortcut(aOfferShortcut);
                if (shortcut) {
                    console.warn('The shortcut is already in use.', sOfferShortcut);
                    return;
                }

                /* 
                если сочетание уже переопределено, но нет определения на какое именно
                тогда что-то пошло не так останавливаем работу
                 */
                let curShortcutFromLocalStorage = storage.find(e => e.defaultShortcut === sOriginalShortcut);
                if (curShortcutFromLocalStorage && !curShortcutFromLocalStorage.shortcut) {
                    return;
                }

                /* console.log(`
                    новая комбинация: ${sOfferShortcut}
                    текущая комбинация: ${curShortcutFromLocalStorage ? curShortcutFromLocalStorage.shortcut : sOriginalShortcut}
                    оригинальная комбинация: ${sOriginalShortcut}
                `); */

                let removeShortcut = '';

                // повторное переопределение сочетания по умолчанию, т.е. запись в localStorage уже существует
                if (curShortcutFromLocalStorage) {
                    // console.log(`Изменение localStorage ${curShortcutFromLocalStorage.shortcut} => ${sOfferShortcut}`)
                    removeShortcut = curShortcutFromLocalStorage.shortcut;
                    curShortcutFromLocalStorage.shortcut = sOfferShortcut;
                } else {
                    // 1-й раз переопределить и записать новое сочетание в localStorage
                    storage.push({
                        shortcut: sOfferShortcut,
                        defaultShortcut: sOriginalShortcut
                    })
                    removeShortcut = sOriginalShortcut;
                    // удалить сочетание sOriginalShortcut
                    // добавить сочетание sOfferShortcut
                }

                let oHandler = this.getHandler(sOriginalShortcut);
                if (removeShortcut && sOfferShortcut && oHandler.action) {
                    this.removeShortcut(removeShortcut, oHandler);
                    this.delegateShortcut(sOfferShortcut, oHandler);
                    this.setShortcutsLocalStorage(storage);
                }
            },

            // получить все или определенные сочетания из localStorage
            getAllShortcutsFromLocalStorage: function () {
                let storage;
                try {
                    storage = JSON.parse(localStorage.getItem(this.keyStorage));
                 } catch(err) {
                     console.warn('Failed to get and parse shortcuts from localstorage.')
                     console.warn(err)
                 }
                 if (Array.isArray(storage)) {
                     return storage;
                 }
                 return []
            },

            // сохранить новое состояние целиком
            // вернет статус успешности true/false
            setShortcutsLocalStorage: function (aShortcuts) {
                try {
                    if (!Array.isArray(aShortcuts)) {
                        console.warn('[setShortcutsLocalStorage] [aShortcuts] is not a array');
                        return aShortcuts;
                    }
                    aShortcuts = aShortcuts.filter(o => o.shortcut !== o.defaultShortcut)
                    localStorage.setItem(this.keyStorage, JSON.stringify(aShortcuts));
                    return true;
                 } catch(err) {
                     console.warn('Failed to set localStorage.')
                     console.warn(err)
                 }

                 return false;
            },

            /* 
            проверка на использование сочетания
            возвращает false если сочетание не используется
            
            возращает объект если находит использование комбинации
            объекты могут быть с разными наборами свойств
            из localStorage 
            {
                "shortcut": "alt+l",
                "defaultShortcut": "alt+f"
            }
            или
            {
                "key": "esc"
                "shortcut": "esc"
            }
            */
            getShortcut: function (aKeys, e) {
                const separator = '+';

                aKeys = aKeys.map(el => el.toLowerCase())
                const aAllKeysCombinations = this.getAllCombinations(aKeys).map(el => el.join(separator));
                let result = false;
    
                // поиск в localStorage
                let storage = this.getAllShortcutsFromLocalStorage();
                if (storage && storage.length) {
                    result = storage.find(e =>  aAllKeysCombinations.includes(e.shortcut))
                    // console.log(result ? 'Есть комбинация localStorage': 'Нет комбинация localStorage');
                }

                // поиск в сочетаниях
                if (!result) {
                    let list = this.getList();
                    result = list.find(e => aAllKeysCombinations.includes(e.shortcut))
                    // console.log(result ? 'Есть комбинация default': 'Нет комбинации default');
                }

                // поиск в sdkjs
                if (!result) {
                    e = e || {
                        keyCode: aKeys[aKeys.length - 1].charCodeAt(),
                        ctrlKey: aKeys.includes('ctrl'),
                        shiftKey: aKeys.includes('shift'),
                        altKey: aKeys.includes('alt')
                    };
                    result = this.api.asc_getShortcutByEvent(e);
                    // console.log((result ? 'Есть комбинация sdkjs': 'Нет комбинация sdkjs'), result);
                }
                return result;
            },

            // получить обработчик или тип действия
            getHandler: function (sShortcut) {
                if (!sShortcut) {
                    console.warn('[getHandler] argument is not found sShortcut');
                    return false;
                }

                let oShortcut = this.get('shortcuts').find(el => el.shortcut === sShortcut)
                if (!oShortcut || !oShortcut.action) {
                    console.warn('Shortcut not found or not found properties module and type');
                    return false;
                }

                try {
                    let result = {
                        action: oShortcut.action,
                    };

                    if (oShortcut.module) {
                        result.module = eval(`${this.editor.toUpperCase()}.${oShortcut.module}`);
                        result.handler = result.module[oShortcut.handler];
                    }
                    return result
                } catch (err) {
                    console.warn(err)
                }
                return false;
            },

            // получить все возможные комбинации
            getAllCombinations: function (aKeys) {
                // массив для результатов перестановок
                var results = [];
                // рекурсивная функция
                // на вход получает текущий массив и массив с памятью предыдущих вычислений
                function permute(arr, memo) {
                    // переменная для хранения фрагмента массива
                    var cur;
                
                    // для хранения промежуточных результатов
                    var memo = memo || [];
                
                    // какой размер входного массива — такой длины и 
                    // делаем цикл, чтобы перебрать все элементы
                    for (var i = 0; i < arr.length; i++) {
                        // получаем новый массив cur, удаляя из входного массива один элемент,
                        // начиная с текущей позиции
                        // при этом из входного массива этот элемент тоже удалится
                        cur = arr.splice(i, 1);
                    
                        // если от входного массива ничего не осталось
                        if (arr.length === 0) {
                            // то приклеиваем текущее значение нарезки к варианту, который лежит в памяти, 
                            // и добавляем получившийся результат в итоговый массив
                            results.push(memo.concat(cur));
                        }

                        // вызываем новый виток рекурсии
                        // в качестве аргументов передаём копию входящего массива и 
                        // добавляем к кешу памяти то, что получилось после удаления 
                        // одного символа из входящего массива
                        permute(arr.slice(), memo.concat(cur));
                    
                        // возвращаем в исходный массив первый элемент из нового массива, но уже на другую позицию
                        arr.splice(i, 0, cur[0]);
                    }
                
                    // возвращаем обратно массив с результатами перестановок
                    return results;
                }

                return permute(aKeys);
            },

            txtSave: 'Save document',
            txtSearch: "Open the 'Find and Replace' window",
            txtReplace: "Open the 'Find and Replace' window with the replacement field",
            txtEscape: 'Cancel',
            txtComments: 'Open Comments panel',
            txtHelp: 'Help menu',
            txtFile: 'Open the File panel',
            txtChat: 'Open the Chat panel'
        },

        Common.Models.Shortcuts || {},
    ));
});
// R7 ]