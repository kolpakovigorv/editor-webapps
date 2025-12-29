/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */

define([
    "common/main/lib/component/Button",
    "common/main/lib/component/Menu",
    "presentationeditor/main/app/view/FontSchemeSettings"
], function() {
    "use strict";

    const schemeMethods = {
        APPLY : "apply",
        CREATE: "create",
        UPDATE: "update",
        DELETE: "delete"
    };
    const divider = {
        caption: "--",
        class: "divider"
    };
    const attrs = {
        SCHEME_ID: "schemeId",
        SCHEME_METHOD: "schemeMethod"
    };
    const classes = {
        MENU_LOADING: "loading",
        INNER_MENU: "scrollable-menu",
        INNER_MENU_LI_DISABLED: "disabled",
        ACTIVE_SCHEME: "active-scheme",
        CAPTION: "caption",
        FONT_MAJOR: "font-major",
        FONT_MINOR: "font-minor"
    };

    PE.Views.FontSchemeListView = Common.UI.BaseView.extend(_.extend((function() {
        return {
            /**
             * @param {Object} options
             * @param {Object} options.fontHelper
             * @param {Common.UI.ComboBoxFonts#getImage} options.fontHelper.getCanvasImage
             * @param {Common.UI.ComboBoxFonts.spriteThumbs#getListItemHeight} options.fontHelper.getCanvasListItemHeight
             * @param {Common.UI.ComboBoxFonts#store} options.fontHelper.store
             * @param {Common.UI.ComboBoxFonts#getClosestAvailableFont} options.fontHelper.getClosestAvailableFont
             */
            initialize(options) {
                Common.UI.BaseView.prototype.initialize.call(this, options);
                this.fontHelper = options.fontHelper;
                this.schemesController = PE.getController("Common.Controllers.FontSchemes");
                this.schemes = this.schemesController.getCollection("Common.Collections.FontSchemes");
                /** @type {Common.Models.FontScheme} */
                this.currentScheme = null;
                Common.NotificationCenter.on("schemeFonts:change", () => {
                    this.currentScheme = this.schemesController.getCurrentScheme();
                    this.redrawMenu();
                });
                this.menuBtn = this.createMenuBtn(options.menuBtnlock);
                /** @type {Common.UI.Scroller} */
                this.scroller = null;
                this.contextMenu = this.createContextMenu();

                const backboneCollectionEvents = "add fetch change remove";
                // debounce от лишних перерисовок при массовом add
                this.schemes.on(backboneCollectionEvents, _.debounce(() => {
                    this.redrawMenu();
                }, 0));
            },

            createMenuBtn(menuBtnlock) {
                const fetchSchemesOnce = _.once(async() => {
                    this.menuBtn.menu.cmpEl.addClass(classes.MENU_LOADING);
                    await this.schemesController.fetch();
                    this.currentScheme = this.schemesController.getCurrentScheme();
                    this.redrawMenu();
                    this.menuBtn.menu.cmpEl.removeClass(classes.MENU_LOADING);
                });
                const menuBtn = new Common.UI.Button({
                    cls: "btn-toolbar",
                    iconCls: "toolbar__icon btn-fontschemes",
                    lock: menuBtnlock,

                    /**
                     * На уровне стилей виджет - внешнее всплывающее меню (`.dropdown-menu`) с внутренней скроллируемой
                     * (`.scrollable-menu`) областью для списка схем шрифтов
                     * и всегда видимым `footer` для добавления новой схемы шрифтов.
                     *
                     * На программном уровне внешнее всплывающее меню реализовано как `Common.UI.Menu`,
                     * а для внутреннего `.scrollable-menu` необходима кастомная логика {@link attachUIEvents} и {@link redrawMenu}
                     */
                    menu: new Common.UI.Menu({
                        items: [
                            {
                                template: _.template(`<ul class="dropdown-menu ${classes.INNER_MENU}"></ul>`)
                            },
                            { caption: divider.caption },
                            {
                                caption: this.textSetFonts
                            }
                        ],
                        onBeforeShowMenu() {
                            fetchSchemesOnce();
                        }
                    }),
                    dataHint: "1",
                    dataHintDirection: "bottom",
                    dataHintOffset: "0, -16"
                });
                menuBtn.menu.on("render:after", () => {
                    this.contextMenu.render();
                });
                menuBtn.menu.on("show:after", () => {
                    menuBtn.menu.cmpEl.find(`.${classes.INNER_MENU}`).scrollTop(0);
                    if (this.scroller) {
                        this.scroller.update();
                    }
                });
                return menuBtn;
            },

            /** @see {@link createMenuBtn} */
            attachUIEvents() {
                this.menuBtn.menu.on("item:click", (menu, item, event) => {
                    if (!item.caption) {
                        if (!$(event.target).closest("li").hasClass(classes.INNER_MENU_LI_DISABLED)) {
                            this.processScheme({
                                method: schemeMethods.APPLY,
                                scheme: this.getSchemeByEvent(event)
                            });
                        }
                    } else {
                        this.processScheme({
                            method: schemeMethods.CREATE
                        });
                    }
                });
                this.menuBtn.menu.on("item:contextmenu", (menu, item, event) => {
                    this.contextMenu.hide();
                    this.contextMenu.show(this.getSchemeByEvent(event), event);
                });
                this.menuBtn.menu.on("hide:after", _.bind(this.contextMenu.hide, this));
            },

            setApi(api) {
                this.api = api;
            },

            getMenuBtn() {
                return this.menuBtn;
            },

            processScheme({ method, scheme }) {
                const defaultFontFamily = this.api.getClosestAvailableFontFamily(this.api.getDefaultFontFamily());
                let dialog;
                const dialogOptions = {
                    api: this.api,
                    scheme: scheme && scheme.toJSON(),
                    handler: (action, data) => {
                        if (action === dialog.getPrimaryAction()) {
                            const newScheme = data.id ? this.schemes.get(data.id) : this.schemes.add({});
                            newScheme.set(data).save();
                            this.setFontScheme(newScheme);
                        }
                    },
                    sanitizeSchemeData: this.schemesController.sanitizeSchemeData
                };

                switch (method) {
                    case schemeMethods.APPLY: {
                        if (!scheme) {
                            return;
                        }
                        this.setFontScheme(scheme);
                        break;
                    }
                    case schemeMethods.CREATE: {
                        dialog = new PE.Views.FontSchemeSettings(_.extend(dialogOptions, {
                            scheme: {
                                type: this.schemesController.getTypes().USER,
                                name: this.textNewSchemeName,
                                fontMajor: defaultFontFamily,
                                fontMinor: defaultFontFamily
                            }
                        }));
                        dialog.show();
                        break;
                    }
                    case schemeMethods.UPDATE: {
                        dialog = new PE.Views.FontSchemeSettings(dialogOptions);
                        dialog.show();
                        break;
                    }
                    case schemeMethods.DELETE: {
                        if (this.currentScheme === scheme) {
                            this.currentScheme = null;
                        }
                        scheme.destroy();
                        this.redrawMenu();
                        break;
                    }
                    default: {
                        options.error(`Method ${method} is not defined`);
                        break;
                    }
                }
            },

            async setFontScheme(fontScheme) {
                try {
                    await this.schemesController.setLogicDocumentFontScheme(fontScheme);
                    this.currentScheme = fontScheme;
                    this.redrawMenu();
                } catch (error) {}
            },

            getSchemeByEvent(event) {
                const $target = $(event.target).closest("li");
                return this.schemes.findWhere({ id: $target.data(attrs.SCHEME_ID) });
            },

            /** @see [источник способа перевода]{@link PE.Controllers.Toolbar~_onInitEditorThemes} */
            getTranslatedStandardSchemeName(scheme) {
                if (scheme.get("type") === this.schemesController.getTypes().STANDARD) {
                    let name = scheme.get("name");
                    if (name == null) {
                        name = "";
                    }
                    return PE.getController("Main").translationTable[(name).toLocaleLowerCase()] || name;
                } else {
                    return scheme.get("name");
                }
            },

            redrawMenu() {
                const itemTemplate = _.template(
                    `<li class="<%= scope.getWrapperClass(item) %>" title="<%= scope.getWrapperTitle(item) %>">
                        <% if (item.caption !== "${divider.caption}") { %>
                            <a href="#">
                                <% if (!item.caption) { %>
                                    <div class="wrapper">
                                        <div class="row-scheme">
                                            <div class="col-abbr">
                                                <div>
                                                    <span class="text">Аа</span>
                                                </div>
                                            </div>
                                            <div class="col-fonts">
                                                <div class="scheme-name" style="height:<%= scope.itemHeight %>px;">
                                                    <%= scope.getSchemeName(item) %>
                                                </div>
                                                <div class="font-item ${classes.FONT_MAJOR}" style="height:<%= scope.itemHeight %>px;"></div>
                                                <div class="font-item ${classes.FONT_MINOR}" style="height:<%= scope.itemHeight %>px;"></div>
                                            </div>
                                        </div>
                                    </div>
                                <% } else { %>
                                    <%= item.caption %>
                                <% } %>
                            </a>
                        <% } %>
                    </li>`
                );

                const items = [];
                const userSchemes = this.schemes.where({ type: this.schemesController.getTypes().USER });
                if (userSchemes.length) {
                    items.push(
                        {
                            caption: this.textUserFontSchemes
                        },

                        // показываем первыми позднее созданные пользовательские наборы шрифтов
                        ...userSchemes.reverse()
                    );
                }
                const standardSchemes = this.schemes.where({ type: this.schemesController.getTypes().STANDARD });
                if (standardSchemes.length) {
                    items.push({
                        caption: divider.caption
                    }, {
                        caption: this.textStandardFontSchemes
                    },
                    ...standardSchemes
                    );
                }

                const $scrollableMenu = $(`.${classes.INNER_MENU}`, this.menuBtn.menu.cmpEl);
                const getFontImageByName = (name) => {
                    const font = this.fontHelper.store.findWhere({ name }) || this.fontHelper.getClosestAvailableFont(name);
                    return this.fontHelper.getCanvasImage(font.get("imgidx"), null, null, font);
                };

                $scrollableMenu.empty().append(
                    items.map((item) => {
                        const res = $(
                            `${itemTemplate({
                                item,
                                scope: {
                                    itemHeight: this.fontHelper.getCanvasListItemHeight(),
                                    getSchemeName: (scheme) => {
                                        if (scheme.get("type") === this.schemesController.getTypes().STANDARD) {
                                            return this.getTranslatedStandardSchemeName(scheme);
                                        }
                                        return scheme.get("name");
                                    },
                                    getWrapperClass: (item) => {
                                        if (item.caption === divider.caption) {
                                            return divider.class;
                                        }
                                        if (item.caption) {
                                            return classes.caption;
                                        }
                                        const _classes = [];
                                        if (item.get("fontNotAvailable")) {
                                            _classes.push(classes.INNER_MENU_LI_DISABLED);
                                        }
                                        if (this.currentScheme && item.get("id") === this.currentScheme.get("id")) {
                                            _classes.push(classes.ACTIVE_SCHEME);
                                        }
                                        return _classes.join(" ");
                                    },
                                    getWrapperTitle: (item) => {
                                        if (item.caption || !item.get("fontNotAvailable")) {
                                            return "";
                                        }
                                        return this.textFontNotAvailable;
                                    }
                                }
                            })}`
                        );
                        if (item.caption == null) {
                            res.data(attrs.SCHEME_ID, item.get("id"));
                            res.find(`.${classes.FONT_MAJOR}`).append(getFontImageByName(item.get("fontMajor")));
                            res.find(`.${classes.FONT_MINOR}`).append(getFontImageByName(item.get("fontMinor")));
                        }
                        return res;
                    })
                );

                if (this.scroller) {
                    this.scroller.destroy();
                    this.scroller = null;
                }
                if (items.length) {
                    this.scroller = new Common.UI.Scroller({
                        el: $scrollableMenu,
                        wheelSpeed: 10,
                        alwaysVisibleY: true
                    });
                }
            },

            /**
             *  `Bootstrap` умеет показывать [только одно меню одновременно]{@link Dropdown#toggle}.
             *  Поэтому для совместного отображения контекстного меню поверх уже открытого `bootstrap` `dropdown меню`
             *  нужна кастомная логика (и стили от `.dropdown-menu`)
             */
            createContextMenu() {
                const contextMenuWrapperClass= "context-menu-wrapper";
                return {
                    $el: null,
                    render: () => {
                        this.menuBtn.menu.cmpEl.append(`<ul class="${contextMenuWrapperClass} dropdown-menu"></ul>`);
                        this.contextMenu.$el = $(`.${contextMenuWrapperClass}.dropdown-menu`, this.menuBtn.menu.cmpEl);
                        const me = this;
                        this.contextMenu.$el.on("click", "li", function() {
                            const $this = $(this);
                            const scheme = me.schemes.findWhere({ id: $this.data(attrs.SCHEME_ID) });
                            me.processScheme({ method: $this.data(attrs.SCHEME_METHOD), scheme });
                            me.contextMenu.hide();
                        });
                    },
                    hide: () => {
                        this.contextMenu.$el.empty().hide();
                    },
                    show: (scheme, event) => {
                        if (!scheme) {
                            return;
                        }
                        const items = [];
                        if (!scheme.get("fontNotAvailable")) {
                            items.push({
                                caption: this.textContextMenuActionApply,
                                method: schemeMethods.APPLY
                            });
                        }
                        if (scheme.get("type") === this.schemesController.getTypes().USER) {
                            items.push({ caption: divider.caption });
                            if (!scheme.get("fontNotAvailable")) {
                                items.push({
                                    caption: this.textContextMenuActionUpdate,
                                    method: schemeMethods.UPDATE
                                });
                            }
                            items.push({
                                caption: this.textContextMenuActionDelete,
                                method: schemeMethods.DELETE
                            });
                        }

                        if (!items.length) {
                            return;
                        }

                        const itemTemplate = _.template(
                            `<li <%= item.caption === "${divider.caption}" ? 'class="${divider.class}"' : "" %> >
                            <% if (item.caption !== "${divider.caption}") { %>
                                <a href="#">
                                    <%= item.caption %>
                                </a>
                            <% } %>
                            </li>`
                        );
                        this.contextMenu.$el
                            .empty()
                            .append(
                                items.map((item) => {
                                    const res = $(
                                        `${itemTemplate({
                                            item
                                        })}`
                                    );
                                    if (item.caption !== divider.caption) {
                                        res.data(attrs.SCHEME_ID, scheme.get("id"));
                                        res.data(attrs.SCHEME_METHOD, item.method);
                                    }
                                    return res;
                                })
                            )
                            .css({
                                position: "fixed",
                                display: "block",
                                top: event.clientY,
                                left: event.clientX
                            });
                    }
                };
            }
        }
    })(), PE.Views.FontSchemeListView || {}));
});