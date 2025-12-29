/**
 * DropdownMenuNested.js
 *
 * Компонент, который преобразует простую HTML-структуру с кнопкой и списком `<ul>`
 * в стилизованное, динамическое и адаптивное выпадающее меню. Он предназначен для
 * обработки вложенных подменю и иконок, автоматически корректируя положение
 * подменю, чтобы они оставались в пределах видимой области экрана.
 *
 * Этот компонент работает, принимая существующий DOM-элемент (`el`) и изменяя
 * его структуру и классы для создания функциональности выпадающего меню на основе
 * Bootstrap. Обратите внимание, что этот компонент отвечает только за визуальное
 * преобразование и позиционирование; обработка кликов по элементам меню должна
 * быть реализована отдельно.
 *
 * @class DE.Views.DropdownMenuNested
 * @extends Common.UI.BaseView
 *
 * @property {jQuery} el
 * Корневой jQuery-элемент для выпадающего меню. Этот элемент должен содержать
 * кнопку `<button>`, которая будет переключать меню, и список `<ul>`, который будет
 * преобразован в само меню.
 * @property {Array<HTMLElement>} quickActionsSubmenuElements Массив, хранящий DOM-элементы подменю для управления их позиционированием.
 *
 * ### Пример HTML-структуры
 *
 * Компонент ожидает определённую HTML-структуру в DOM. Опция `el` в конструкторе
 * должна указывать на родительский контейнер.
 *
 * ```html
 * * <div id="fast-request-button" class="btn-group">
 *
 * * <button>Быстрые действия</button>
 *
 * * <ul>
 * * <li data-action="summarize">Составить сводку</li>
 *
 * * <li data-action="rephrase">
 * <svg width="16" height="16">...</svg>
 * Перефразировать
 * </li>
 *
 * * <li>
 * Перевести
 * * <ul>
 * <li data-action="translate" data-action-value="en">На английский</li>
 * <li data-action="translate" data-action-value="fr">На французский</li>
 * </ul>
 * </li>
 * </ul>
 * </div>
 * ```
 *
 * ### Пример использования в JavaScript
 *
 * ```javascript
 * // 1. Инициализация компонента, передавая jQuery-элемент.
 * //    Компонент преобразует HTML, но не привязывает собственные обработчики кликов.
 * var dropdownMenu = new DE.Views.DropdownMenuNested({
 * el: $('#fast-request-button')
 * });
 *
 * // 2. Обработка кликов по элементам меню.
 * //    Поскольку компонент не генерирует события, следует использовать
 * //    делегированный обработчик событий на контейнере.
 * $('#fast-request-button').on('click', 'li[data-action]', function(e) {
 * e.preventDefault();
 * e.stopPropagation();
 *
 * var $target = $(e.currentTarget);
 * var action = $target.data('action');       // например, 'translate'
 * var actionValue = $target.data('action-value'); // например, 'en' или undefined
 *
 * console.log('Выполнено действие:', action);
 * console.log('Значение:', actionValue);
 *
 * // Здесь реализуется логика на основе действия,
 * // например, вызов другой функции или генерация события для родительского компонента.
 * if (action === 'translate') {
 * // вызов функции перевода с actionValue
 * }
 * });
 * ```
 */

if (window.Common === undefined) {
    window.Common = {};
}
if (window.DE === undefined) {
    window.DE = { Views: {} };
}

define([
    'common/main/lib/component/BaseView'
],
function () {
    'use strict';
    DE.Views.DropdownMenuNested = Common.UI.BaseView.extend((function() {
        return {
            options: {
                cls: 'btn-group dropdown-menu-nested'
            },

            /**
             * Преобразует простую структуру <ul> в сложный HTML, необходимый для выпадающего меню.
             * Изменяет исходный список; не возвращает значение.
             * @param {jQuery} $sourceList - Объект jQuery, представляющий исходный элемент <ul>.
             */
            generateDropdownMenuHTML: function($sourceList) {
                var self = this;  // Захват внешнего контекста 'this' для вложенных функций (паттерн ES5) 

                // Вспомогательная функция для создания и настройки обертки содержимого div
                const createContentWrapper = function(isSubmenu, dataAction, dataActionValue, hasIcon = false) {
                    const iconDiv = hasIcon ? '<div class="dropdown-menu__item__icon"></div>' : '';
                    const wrapperHTML = '<div class="dropdown-menu__item__content">' + iconDiv + '</div>';
                    const $wrapper = $(wrapperHTML);
                    if (isSubmenu) {
                        $wrapper.addClass('dropdown-submenu-item__content');
                    }
                    if (dataAction) {
                        $wrapper.attr('data-action', dataAction);
                    }
                    if (dataActionValue) {
                        $wrapper.attr('data-action-value', dataActionValue);
                    }
                    return $wrapper;
                };

                // Рекурсивная функция для разбора и преобразования элементов
                const parseElement = function(el) {
                    $(el).children().each(function(_, element) {
                        const $el = $(element);  // Кэширование для производительности

                        if ($el.is('button')) {
                            $el
                                .addClass('btn dropdown-toggle fast-request-button__button')
                                .attr('type', 'button')
                                .attr('data-toggle', 'dropdown');
                            return;  // Ранний выход для кнопок
                        }

                        if ($el.is('ul')) {
                            $el
                                .addClass('dropdown-menu pull-right quick-actions-menu')
                                .attr('role', 'menu');
                            if ($el.parent().is('li')) {
                                $el.addClass('quick-actions-submenu');
                                // Используем захваченный 'self' для безопасного доступа к массиву
                                if (self.quickActionsSubmenuElements) {
                                    self.quickActionsSubmenuElements.push(element);
                                }
                            }
                            parseElement(element);
                            return;
                        }

                        if ($el.is('li')) {
                            const dataAction = $el.data('action');
                            const dataActionValue = $el.data('action-value');
                            $el.addClass('dropdown-menu__item quick-actions-menu__item');

                            let isSubmenu = false;
                            if ($el.children('ul').length > 0) {
                                $el.addClass('dropdown-submenu-item');
                                isSubmenu = true;
                                parseElement(element);
                            }

                            // Извлечение текстового содержимого (обрезанное, непустое)
                            let textContent = '';
                            $el.contents().each(function() {
                                if (this.nodeType === 3 && $.trim(this.nodeValue).length > 0) {
                                    textContent = $.trim(this.nodeValue);
                                    $(this).remove();
                                }
                            });

                            const $svg = $el.children('svg');
                            if ($svg.length > 0) {
                                // Case: присутствует SVG - создание обертки с div для иконки
                                const $wrapper = createContentWrapper(isSubmenu, dataAction, dataActionValue, true);
                                $wrapper.find('.dropdown-menu__item__icon').append($svg.first());  // Перемещение первого SVG
                                if (textContent) {
                                    $wrapper.append(document.createTextNode(' ' + textContent));  // Безопасное добавление
                                }
                                $el.prepend($wrapper);
                            } else if (textContent) {
                                // Case: только текст - создание более простой обертки
                                const $wrapper = createContentWrapper(isSubmenu, dataAction, dataActionValue);
                                $wrapper.append(document.createTextNode(' ' + textContent));
                                $el.prepend($wrapper);
                            }
                        }
                    });
                };

                // Начало разбора с первого элемента исходного списка
                parseElement($sourceList[0]);
            },

            initialize: function(options) {
                Common.UI.BaseView.prototype.initialize.call(this, options);

                this.options = _.extend({}, this.options, options);

                if (this.options.el) {
                    this.quickActionsSubmenuElements = [];
                    this.generateDropdownMenuHTML(this.options.el);
                    
                    this.$el.on('hidden.bs.dropdown', function() {
                        // Удаление классов позиционирования из подменю
                        $(this.quickActionsSubmenuElements).each(function(index, element) {
                            if ($(element).hasClass('--left')) {
                                $(element).removeClass('--left');
                            }
                            if ($(element).hasClass('--top')) {
                                $(element).removeClass('--top');
                            }
                        });
                    }.bind(this));

                    this.$el.on('show.bs.dropdown', function() {
                        // Задержка проверки позиционирования, чтобы дать возможность DOM успеть перерисоваться
                        const timeoutId = setTimeout(function() {
                            $(this.quickActionsSubmenuElements).each(function(index, element) {
                                const rect = element.getBoundingClientRect();
                                if (rect.right > window.innerWidth) {
                                    if (!$(element).hasClass('--left')) {
                                        $(element).addClass('--left');
                                    }
                                } else {
                                    if ($(element).hasClass('--left')) {
                                        $(element).removeClass('--left');
                                    }
                                }

                                if (rect.bottom > window.innerHeight) {
                                    if (!$(element).hasClass('--top')) {
                                        $(element).addClass('--top');
                                    }
                                } else {
                                    if ($(element).hasClass('--top')) {
                                        $(element).removeClass('--top');
                                    }
                                }
                            });
                            clearTimeout(timeoutId);  // Очистка id таймаута после обработки всех элементов
                        }.bind(this), 0);
                    }.bind(this));

                    this.render();
                }
            },

            render: function() {
                // Применение свойства cls к существующему элементу
                if (this.options.cls) {
                    this.$el.addClass(this.options.cls);
                }

                return this;
            }
        }
    })());
});
