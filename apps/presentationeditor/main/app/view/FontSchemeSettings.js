/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */
define([
    "common/main/lib/component/Window",
    "common/main/lib/component/ComboBoxFonts"
], function() {
    "use strict";

    const PRIMARY_ACTION = "save";
    const classes = {
        PREVIEW: "preview",
        FONT_MAJOR_CMB: "font-major",
        FONT_MINOR_CMB: "font-minor",
        FONT_MAJOR_PREVIEW: "major",
        FONT_MINOR_PREVIEW: "minor",
        SCHEME_NAME_INPUT: "scheme-name"
    };

    PE.Views.FontSchemeSettings = Common.UI.Window.extend(
        _.extend(
            {
                options: {
                    width: 540,
                    header: true,
                    cls: "modal-dlg",
                    id: "window-font-scheme-settings"
                },

                initialize(options) {
                    _.extend(
                        this.options,
                        {
                            title: options.scheme.id ? this.textTitleEdit : this.textTitleCreate,
                            buttons: [{ value: PRIMARY_ACTION, caption: this.textPrimaryButtonCaption, primary: true }, Common.UI.WindowDefaultButtons.CANCEL]
                        },
                        options || {}
                    );
                    
                    /** @type {WeakMap<Common.UI.ComboBoxFonts, string>} */
                    this.comboBoxCorrectValues = new WeakMap();

                    this.template =
                        `<div class="wrapper">
                            <div class="col-fonts">
                                <div>
                                    <label class="input-label">${this.textFontMajor}</label>
                                    <div class="${classes.FONT_MAJOR_CMB}"></div>
                                </div>
                                <div>
                                    <label class="input-label">${this.textFontMinor}</label>
                                    <div class="${classes.FONT_MINOR_CMB}"></div>
                                </div>
                            </div>
                            <div class="col-preview">
                                <label class="input-label">${this.textPreview}</label>
                                <div class="${classes.PREVIEW} form-control">
                                    <span class="${classes.FONT_MAJOR_PREVIEW}">${this.textMajor}</span>
                                    <span class="${classes.FONT_MINOR_PREVIEW}">${this.textMinor}</span>
                                </div>
                            </div>
                            <div class="row-scheme-name">
                                <label class="input-label">${this.textSchemeName}</label>
                                <div class="${classes.SCHEME_NAME_INPUT}"></div>
                            </div>
                        </div>
                        <div class="separator horizontal"></div>`;
                    this.options.tpl = _.template(this.template)(this.options);

                    Common.UI.Window.prototype.initialize.call(this, this.options);
                },

                render() {
                    Common.UI.Window.prototype.render.call(this);
                    const $window = this.getChild();

                    const $major = $window.find(`.${classes.PREVIEW} .${classes.FONT_MAJOR_PREVIEW}`);
                    const cmbFontMajor = this.createComboBoxFonts({
                        $placeholder: $window.find(`.${classes.FONT_MAJOR_CMB}`),
                        initialValue: this.options.scheme.fontMajor
                    });
                    cmbFontMajor.on("selected", (combo, record) => this.onFontSelect(combo, record, $major));
                    const $minor = $window.find(`.${classes.PREVIEW} .${classes.FONT_MINOR_PREVIEW}`);
                    const cmbFontMinor = this.createComboBoxFonts({
                        $placeholder: $window.find(`.${classes.FONT_MINOR_CMB}`),
                        initialValue: this.options.scheme.fontMinor
                    });
                    cmbFontMinor.on("selected", (combo, record) => this.onFontSelect(combo, record, $minor));

                    this.inputName = new Common.UI.InputField({
                        el: $window.find(`.${classes.SCHEME_NAME_INPUT}`),
                        allowBlank: false,
                        blankError: this.textEmpty,
                        validateOnBlur: false,
                        value: this.options.scheme.name
                    });
                    $window.find(".dlg-btn").on("click", _.bind(this.onBtnClick, this));
                },

                createComboBoxFonts({ $placeholder, initialValue }) {
                    const cmbFont = new Common.UI.ComboBoxFonts({
                        cls: "input-group-nr",
                        menuCls: "scrollable-menu",
                        menuStyle: "min-width: 325px;",
                        dataHint: "1",
                        dataHintDirection: "top",
                        api: this.options.api
                    }).on("comboFonts:rendered", () => {
                        cmbFont.setValue(initialValue);
                    });
                    Common.Utils.injectComponent($placeholder, cmbFont);
                    this.comboBoxCorrectValues.set(cmbFont, initialValue);
                    return cmbFont;
                },

                onFontSelect(combo, record, $previewCaption) {
                    if (record.isNewFont) {
                        Common.UI.error({
                            width: 500,
                            msg: this.textFontNotAvailable
                        });
                        combo.setValue(this.comboBoxCorrectValues.get(combo));
                    } else {
                        const font = record.name;
                        this.comboBoxCorrectValues.set(combo, font);
                        $previewCaption.css("font-family", font);
                        if (combo.$el.hasClass(classes.FONT_MAJOR_CMB)) {
                            this.options.scheme.fontMajor = font;
                        } else if (combo.$el.hasClass(classes.FONT_MINOR_CMB)) {
                            this.options.scheme.fontMinor = font;
                        }
                    }
                },

                onPrimary(event) {
                    this.handleInput(PRIMARY_ACTION);
                },

                onBtnClick(event) {
                    this.handleInput(event.currentTarget.attributes.result.value);
                },

                handleInput(state) {
                    if (state === PRIMARY_ACTION) {
                        // checkValidate возвращает либо массив ошибок, либо true
                        if (this.inputName.checkValidate() !== true) {
                            this.inputName.cmpEl.find("input").focus();
                            return;
                        }
                        this.options.scheme.name = this.inputName.getValue();
                        this.options.sanitizeSchemeData(this.options.scheme);
                        if (this.options.handler) {
                            this.options.handler.call(this, state, this.options.scheme);
                        }
                    }
                    this.close();
                },

                getPrimaryAction() {
                    return PRIMARY_ACTION;
                }
            },
            PE.Views.FontSchemeSettings || {}
        )
    );
});