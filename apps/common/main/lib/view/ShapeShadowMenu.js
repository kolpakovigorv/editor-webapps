/*
 * r7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */

/**
 * Компонент "меню" для работы с внешней тенью {@see Asc.asc_CShadowProperty} у фигуры или нескольких фигур {@see AscFormat.CShape}
 */

import "common/main/lib/view/ShapeShadowSettings";

export class ShapeShadowMenu {
    static instance = null;

    config = {
        submenusAlign: "tl-tr",
        submenusClass: "shifted-right",
        colorSubmenu: {
            menuItemDefaultWidth: 164,
            pickerSelectorId: "shape-shadow-menu-color-picker",
            menuItemValues: {
                eyedropper: 1,
                moreColors: 2
            }
        },
        presetSubmenu: {
            presetSelectorClass: "shadow-preset",
            presetsOutsideSelectorId: "shadow-presets-outside",
            /**
             * располагается пятым сверху элементом, после:
             * - надписи "Нет тени";
             * - иконки "Нет тени";
             * - горизонтального разделителя;
             * - надписи "Снаружи";
             */
            presetsOutsideIndex: 4,

            presetsPerspectiveSelectorId: "shadow-presets-perspective",
            /**
             * располагается восьмым сверху элементом, после:
             * - надписи "Нет тени";
             * - иконки "Нет тени";
             * - горизонтального разделителя;
             * - надписи "Снаружи";
             * - иконок "Снаружи";
             * - горизонтального разделителя;
             * - надписи "Перспектива";
             */
            presetsPerspectiveIndex: 7,

            presetNoShadowSelectorClass: "no-shadow",
            presetNoShadowSelectedClass: "selected"
        },
        adjustSubmenu: {
            value: 3
        }
    };

    /**
     * @typedef {DE.Views.ShapeSettings | SSE.Views.ShapeSettings | PE.Views.ShapeSettings} EditorShapeSettings
     */

    /**
     * @constructor
     * 
     * @param {EditorShapeSettings} parent - у `ShapeShadowMenu` жесткая связь с родителем, от которого нужно многое: 
     * `api`, `translations`, `fireEvent`, `_state` и пр.
     * 
     * @param {function} applyShapePropsWithShadow - как изменять параметры тени, зависит от Редактора
     * 
     * @returns {ShapeShadowMenu.instance} - синглтон
     */
    constructor({ parent, applyShapePropsWithShadow }) {
        if (ShapeShadowMenu.instance) {
            return ShapeShadowMenu.instance;
        }

        this.parent = parent;
        this.applyShapePropsWithShadow = applyShapePropsWithShadow;
        
        const AscFormat = parent.api.getAscFormat();
        parent.api.asc_registerCallback("asc_onSendThemeColors", this.onSendThemeColors.bind(this));

        this.initPresetSubmenu();
        this.initColorSubmenu();
        this.initRootMenu();
        this.rootMenu.menu.on("item:click", (menu, item) => {
            if (item.value == this.config.adjustSubmenu) {
                this.showAdjustSubmenu(menu, item);
            }
        });

        this.initPresetNoShadowView();
        const presetsIds = AscFormat.OuterShadowEffectDefaults.presets.ids;
        this.presetsOutsideView = this.createPresetsView({
            data: [
                { value: presetsIds.OUTSIDE_TOP_LEFT, tip: parent.textOffsetBottomRight },
                { value: presetsIds.OUTSIDE_TOP, tip: parent.textOffsetBottom },
                { value: presetsIds.OUTSIDE_TOP_RIGHT, tip: parent.textOffsetBottomLeft },

                { value: presetsIds.OUTSIDE_LEFT, tip: parent.textOffsetRight },
                { value: presetsIds.OUTSIDE_CENTER, tip: parent.textOffsetCenter },
                { value: presetsIds.OUTSIDE_RIGHT, tip: parent.textOffsetLeft },

                { value: presetsIds.OUTSIDE_BOTTOM_LEFT, tip: parent.textOffsetTopRight },
                { value: presetsIds.OUTSIDE_BOTTOM, tip: parent.textOffsetTop },
                { value: presetsIds.OUTSIDE_BOTTOM_RIGHT, tip: parent.textOffsetTopLeft }
            ],
            menuIndex: this.config.presetSubmenu.presetsOutsideIndex,
            selectorId: this.config.presetSubmenu.presetsOutsideSelectorId
        });
        this.presetsPerspectiveView = this.createPresetsView({
            data: [
                { value: presetsIds.PERSPECTIVE_BACK_LEFT },
                { value: presetsIds.PERSPECTIVE_BACK_RIGHT },
                { value: presetsIds.PERSPECTIVE_FRONT_BOTTOM },
                { value: presetsIds.PERSPECTIVE_FRONT_LEFT },
                { value: presetsIds.PERSPECTIVE_FRONT_RIGHT }
            ],
            menuIndex: this.config.presetSubmenu.presetsPerspectiveIndex,
            selectorId: this.config.presetSubmenu.presetsPerspectiveSelectorId
        });

        this.initColorSubmenuPicker();

        ShapeShadowMenu.instance = this;
    }

    initPresetSubmenu() {
        this.presetSubmenu = new Common.UI.MenuItem({
            caption: this.parent.textShadowMenuPresetSubmenu,
            menu: new Common.UI.Menu({
                cls: `${this.config.submenusClass} shadow-presets`,
                menuAlign: this.config.submenusAlign,
                items: [
                    { caption: this.parent.textShadowPresetNoShadow, disabled: true },
                    {
                        template: _.template(
                            `<div class="${this.config.presetSubmenu.presetSelectorClass} ${this.config.presetSubmenu.presetNoShadowSelectorClass}">
                                <a href="#">
                                    <custom-icon cls="icon btn-figure-shadow-no-shadow"></custom-icon>
                                </a>
                            </div>`
                        ),
                        stopPropagation: true
                    },
                    { caption: "--" },
                    { caption: this.parent.textShadowPresetsOutside, disabled: true },
                    {
                        template: _.template(`<div id="${this.config.presetSubmenu.presetsOutsideSelectorId}"></div>`),
                        stopPropagation: true
                    },
                    
                    // данный блок закомментирован до фактической корректной реализации в `sdkjs` теней с пресетами "Перспектива" 
                    // { caption: "--" },
                    // { caption: this.parent.textShadowPresetsPerspective, disabled: true },
                    // {
                    //     template: _.template(`<div id="${this.config.presetSubmenu.presetsPerspectiveSelectorId}"></div>`),
                    //     stopPropagation: true
                    // }
                ]
            })
        });

        this.presetSubmenu.menu.on("show:before", this.refreshShadowPresetState.bind(this));
    }

    initColorSubmenu() {
        this.colorSubmenu = new Common.UI.MenuItem({
            caption: this.parent.strColor,
            menu: new Common.UI.Menu({
                cls: `color-menu ${this.config.submenusClass}`,
                menuAlign: this.config.submenusAlign,
                items: [
                    {
                        template: _.template(
                            `<div id="${this.config.colorSubmenu.pickerSelectorId}" style="width: ${this.config.colorSubmenu.menuItemDefaultWidth}px;display: inline-block;"></div>`,
                        ),
                        stopPropagation: true
                    },
                    { caption: "--" },
                    {
                        caption: this.parent.textEyedropper,
                        iconCls: "menu__icon btn-eyedropper",
                        value: this.config.colorSubmenu.menuItemValues.eyedropper
                    },
                    {
                        caption: this.parent.textMoreColors,
                        value: this.config.colorSubmenu.menuItemValues.moreColors
                    }
                ]
            })
        });

        this.colorSubmenu.menu.on("item:click", this.onColorSubmenuItemClick.bind(this));
        this.colorSubmenu.menu.on("show:before", () => {
            if (this.parent._state.ShadowColor) {
                this.colorSubmenuPicker.select(this.parent._state.ShadowColor, true);
            }
        });
    }

    initRootMenu() {
        this.rootMenu = new Common.UI.Button({
            parentEl: $("#shape-shadow-menu"),
            cls: "shadow-menu btn-toolbar",
            caption: this.parent.textShadow,
            style: "width: 100%;",
            disabled: this.parent._locked,
            menu: true
        });
        this.rootMenu.setMenu(
            new Common.UI.Menu({
                cls: "shifted-right shadow-shape-menu",
                items: [
                    this.presetSubmenu,
                    this.colorSubmenu,
                    {
                        caption: this.parent.textShadowMenuAdjustSubmenu,
                        value: this.config.adjustSubmenu
                    }
                ]
            })
        );

        /**
         * т.к. данное меню должно закрываться только по клику на его кнопку-dropdown,
         * необходимо переопределить стандартное поведение `bootstrap` dropodown меню, которое закрывает меню,
         * например, по клику вне меню
         */
        const needClose = "need-close";
        const me = this;
        this.rootMenu.menu.cmpEl.parent().on({
            click: function(event) {
                const rootMenuButtonSelector = " > button";
                const rootMenuButton = me.rootMenu.cmpEl.find(rootMenuButtonSelector)[0];
                if (rootMenuButton.contains(event.target)) {
                    $(this).data(needClose, this.classList.contains("open"));
                }
            },
            "hide.bs.dropdown": function() {
                const needCloseValue = $(this).data(needClose);
                $(this).data(needClose, false);
                return needCloseValue;
            }
        });
    }

    initPresetNoShadowView() {
        this.presetNoShadowView = $(`.${this.config.presetSubmenu.presetSelectorClass}.${this.config.presetSubmenu.presetNoShadowSelectorClass}`);
        this.presetNoShadowView.on("click", this.removeShadow.bind(this));
    }

    createPresetsView({ data, menuIndex, selectorId }) {
        const presetsView = new Common.UI.DataView({
            el: $(`#${selectorId}`),
            parentMenu: this.presetSubmenu.menu,
            outerMenu: { menu: this.presetSubmenu.menu, index: 0 },
            allowScrollbar: false,
            delayRenderTips: true,
            store: new Common.UI.DataViewStore(data.map((elem) => {
                elem.iconCls = elem.value.split("_").slice(1).join("-");
                return elem;
            })),
            itemTemplate: _.template(
                `<div class="${this.config.presetSubmenu.presetSelectorClass}">
                    <a href="#">
                        <custom-icon cls="icon btn-figure-shadow-<%= iconCls %>"></custom-icon>
                    </a>
                </div>`
            )
        });

        this.presetSubmenu.menu.setInnerMenu([{ menu: presetsView, index: menuIndex }]);
        presetsView.on("item:click", this.onPresetClick.bind(this));

        return presetsView;
    }

    initColorSubmenuPicker() {
        this.colorSubmenuPicker = new Common.UI.ThemeColorPalette({
            el: $(`#${this.config.colorSubmenu.pickerSelectorId}`),
            outerMenu: { menu: this.colorSubmenu.menu, index: 0 }
        });
        this.colorSubmenu.menu.setInnerMenu([{ menu: this.colorSubmenuPicker, index: 0 }]);
        this.colorSubmenuPicker.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
        this.colorSubmenuPicker.on("select", this.onColorSelect.bind(this));
    }

    removeShadow() {
        if (this.parent.api) {
            const props = new Asc.asc_CShapeProperty();
            props.asc_putShadow(null);
            this.applyShapePropsWithShadow(props);
            this.presetNoShadowView.addClass(this.config.presetSubmenu.presetNoShadowSelectedClass);
        }
        this.parent.fireEvent("editcomplete", this.parent);
    }

    onPresetClick(picker, itemView, record) {
        if (this.parent.api) {
            const shapeProps = new Asc.asc_CShapeProperty();
            const shadowProps = new Asc.asc_CShadowProperty();
            shadowProps.putPreset(record.get("value"));
            shapeProps.asc_putShadow(shadowProps);
            this.applyShapePropsWithShadow(shapeProps);
        }
        this.parent.fireEvent("editcomplete", this.parent);
        this.presetSubmenu.menu.hide();
    }

    showAdjustSubmenu(menu, item) {
        /**
         * @type {Map<string, Asc.asc_CShadowProperty>}
         */
        const outerShadowsBySelectedObjectsIds = new Map();
        this.parent.api.forEachSelectedObject((selectedObject) => {
            outerShadowsBySelectedObjectsIds.set(selectedObject.Id, selectedObject.getOuterShdwAsc());
        });

        new Common.Views.ShapeShadowSettings({

            // для нескольких фигур метод получения тени {@see asc_CShapeProperty.asc_getShadow} всегда выдает `null`
            shadowProps: this.parent._originalProps.asc_getShadow(),

            applyShapePropsWithShadow: this.applyShapePropsWithShadow.bind(this),
            restoreShadows: () => {
                this.parent.api.forEachSelectedObject((selectedObject) => {
                    const shadow = outerShadowsBySelectedObjectsIds.get(selectedObject.Id);
                    const shapeProps = new Asc.asc_CShapeProperty();
                    shapeProps.asc_putShadow(shadow);
                    return this.applyShapePropsWithShadow(shapeProps);
                });
            },
            onClose: (result) => {
                this.parent.fireEvent("editcomplete", this.parent);
            }
        }).show();
    }

    onColorSubmenuItemClick(menu, item) {
        const me = this;
        if (item.value == this.config.colorSubmenu.menuItemValues.eyedropper) {
            this.parent.api.asc_startEyedropper(function(red, green, blue) {
                if (red === undefined) {
                    return;
                }
                const color = Common.Utils.ThemeColor.getHexColor(red, green, blue);
                me.colorSubmenuPicker.setCustomColor(`#${color}`);
                me.onColorSelect(null, color);
            });
        } else if (item.value == this.config.colorSubmenu.menuItemValues.moreColors) {
            this.colorSubmenuPicker.addNewColor();
        }
    }

    onColorSelect(picker, color) {
        this.parent.api.forEachSelectedObject((selectedObject) => {
            const shapeProps = new Asc.asc_CShapeProperty();
            let shadowProps = selectedObject.getOuterShdwAsc();

            if (!shadowProps) {
                shadowProps = new Asc.asc_CShadowProperty();
                shadowProps.putPreset(this.parent.api.getAscFormat().OuterShadowEffectDefaults.presets.ids.DEFAULT_ON_CREATE);
            }

            shadowProps.putColor(Common.Utils.ThemeColor.getRgbColor(color));
            shapeProps.asc_putShadow(shadowProps);
            this.applyShapePropsWithShadow(shapeProps);
        });
        this.parent.fireEvent("editcomplete", this.parent);
    }

    getPresetViewByPreset(preset) {
        const AscFormat = this.parent.api.getAscFormat();
        if (AscFormat.OuterShadowEffectDefaults.presets.ids.OutsideAll.includes(preset)) {
            return this.presetsOutsideView;
        } else if (AscFormat.OuterShadowEffectDefaults.presets.ids.PerspectiveAll.includes(preset)) {
            return this.presetsPerspectiveView;
        }
        return null;
    }

    refreshShadowPresetState() {
        this.presetsOutsideView.deselectAll();
        this.presetsPerspectiveView.deselectAll();
        this.presetNoShadowView.removeClass(this.config.presetSubmenu.presetNoShadowSelectedClass);

        if (this.parent._state.ShadowPreset) {
            const view = this.getPresetViewByPreset(this.parent._state.ShadowPreset.get("value"));
            view?.selectRecord(this.parent._state.ShadowPreset);
        }

        /**
         * @type {Map<string, Asc.asc_CShadowProperty>}
         */
        const outerShadowsBySelectedObjectsIds = new Map();
        this.parent.api.forEachSelectedObject((selectedObject) => {
            outerShadowsBySelectedObjectsIds.set(selectedObject.Id, selectedObject.getOuterShdwAsc());
        });
        if (outerShadowsBySelectedObjectsIds.size === 1 && !outerShadowsBySelectedObjectsIds.values().next().value) {
            this.presetNoShadowView.addClass(this.config.presetSubmenu.presetNoShadowSelectedClass);
        }
    }

    onSendThemeColors() {
        if (this.colorSubmenuPicker) {
            const effectcolors = Common.Utils.ThemeColor.getEffectColors();
            this.colorSubmenuPicker.updateColors(effectcolors, Common.Utils.ThemeColor.getStandartColors());
        }
    }

    onChangeShadow(newShadow) {
        let shadowPresetRecord = null;
        let changedStateShadowColor = null;
        let newShadowColorDescriptor = null;
        
        if (newShadow) {
            const shadowPreset = newShadow.getPreset();
            if (shadowPreset) {
                const store = this.getPresetViewByPreset(shadowPreset)?.store;
                shadowPresetRecord = store?.findWhere({ value: shadowPreset });
            }

            let newShadowColor = newShadow.getColor();
            newShadowColorDescriptor = newShadowColor.get_type() == Asc.c_oAscColor.COLOR_TYPE_SCHEME ? 
                { Value: 1, Color: { color: Common.Utils.ThemeColor.getHexColor(newShadowColor.get_r(), newShadowColor.get_g(), newShadowColor.get_b()), effectValue: newShadowColor.get_value() } } :
                { Value: 1, Color: Common.Utils.ThemeColor.getHexColor(newShadowColor.get_r(), newShadowColor.get_g(), newShadowColor.get_b()) };
            const stateShadowColorDescriptor = this.parent._state.ShadowColor;

            newShadowColor = newShadowColorDescriptor.Color;
            const newShadowTypeof = typeof newShadowColorDescriptor;
            const stateShadowTypeof = typeof stateShadowColorDescriptor;

            if (
                newShadowTypeof !== stateShadowTypeof ||
                (newShadowTypeof == "object" &&
                    (newShadowColor.effectValue !== stateShadowColorDescriptor.effectValue ||
                        !stateShadowColorDescriptor.color.includes(newShadowColor.color))) ||
                (newShadowTypeof != "object" && !stateShadowColorDescriptor.includes(newShadowColor))
            ) {
                Common.Utils.ThemeColor.selectPickerColorByEffect(newShadowColor, this.colorSubmenuPicker);
                changedStateShadowColor = newShadowColor;
            }
        }

        return { shadowPreset: shadowPresetRecord, changedShadowColor: newShadowColorDescriptor, changedStateShadowColor };
    }
}

Common.Views.ShapeShadowMenu = ShapeShadowMenu;
