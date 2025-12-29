/*
 * r7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */

/**
 * Компонент "попап" для работы с настройками внешней тени {@see Asc.asc_CShadowProperty} у фигур {@see AscFormat.CShape}
 */

define(["common/main/lib/view/AdvancedSettingsWindow"], function () {
    "use strict";

    const classes = {
        WRAPPER: "shape-shadow-settings",
        SLIDER: "control-slider",
        SPINNER: "control-spinner"
    };
    const METRIC_PT_NAME = Common.Utils.Metric.getMetricName(Common.Utils.Metric.c_MetricUnits.pt);

    const utils = {
        pt2mm: function(value) {
            return (value * 25.4 / 72.0);
        },

        mm2pt: function(value) {
            return (value * 72.0 / 25.4);
        },
    };
    const getValue = (shadowProps, propName) => shadowProps?.[`get${propName}`](); 
    const controlsConfig = {
        transparency: { unit: "%", min: 0, max: 100, getValue },
        size: { unit: "%", min: 1, max: 200, getValue },
        blurRad: { unit: METRIC_PT_NAME, min: 0, max: 100, getValue: (shadowProps, propName) => utils.mm2pt(getValue(shadowProps, propName)) },
        angle: { unit: "°", min: 0, max: 359, getValue },
        distance: { unit: METRIC_PT_NAME, min: 0, max: 200, getValue: (shadowProps, propName) => utils.mm2pt(getValue(shadowProps, propName)) },

        toUpperCase(key) {
            return key.replaceAll(/(^|-)([a-z])/g, (match, sep, chr) => chr.toUpperCase());
        },

        toKebabCase(key) {
            return key.replaceAll(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
        },

        getKeys() {
            return Object.keys(this).filter((key) => typeof this[key] !== "function");
        }
    };

    Common.Views.ShapeShadowSettings = Common.Views.AdvancedSettingsWindow.extend(_.extend({

        options: {
            alias: "ShapeShadowSettings",
            height: 290,
            contentWidth: 230,
            horizontalSeparator: false
        },

        /**
         * @param {Object} options
         * @param {Object | null} options.shadowProps - настройки тени фигуры.
         * для нескольких фигур метод получения тени {@see asc_CShapeProperty.asc_getShadow} всегда выдает `null`
         * 
         * @param {function} options.applyShapePropsWithShadow - как изменять параметры тени, зависит от Редактора
         * @param {function} options.restoreShadows - как восстановить прежние настройки тени (-ей) по нажатию `Cancel`
         * @param {function} options.onClose - `callback` закрытия попапа
         */
        initialize(options) {
            _.extend(
                this.options,
                {
                    title: this.textTitle,
                    contentTemplate: _.template(
                        `<div class="settings-panel <%= classes.WRAPPER %> active">
                            <div class="inner-content">
                                <% controlsConfig.getKeys().forEach(function(key){ %>
                                    <div class="<%= controlsConfig.toKebabCase(key) %>">
                                        <label class="header"><%= me["text" + controlsConfig.toUpperCase(key)] %></label>
                                        <div class="control-row">
                                            <div class="<%= classes.SLIDER %>"></div>
                                            <div class="<%= classes.SPINNER %>"></div>
                                        </div>
                                    </div>
                                <% }); %>
                            </div>
                        </div>`
                    )({ controlsConfig, classes, me: this })
                },
                options
            );

            this.shadowProps = options.shadowProps;
            this.applyShapePropsWithShadow = options.applyShapePropsWithShadow;
            this.restoreShadows = options.restoreShadows;
            this.onClose = options.onClose;

            if (!this.shadowProps) {
                this.shadowProps = new Asc.asc_CShadowProperty();
                this.shadowProps.putPreset(AscFormat.OuterShadowEffectDefaults.presets.ids.DEFAULT_ON_CREATE);

                const shapeProps = new Asc.asc_CShapeProperty();
                shapeProps.asc_putShadow(this.shadowProps);
                this.applyShapePropsWithShadow(shapeProps);
            }

            Common.Views.AdvancedSettingsWindow.prototype.initialize.call(this, this.options);
        },

        render() {
            Common.Views.AdvancedSettingsWindow.prototype.render.call(this);
            controlsConfig.getKeys().forEach(this.initControl.bind(this));
            this.on("close", this.handleCancelClose.bind(this));
        },

        initControl(key) {
            const control = controlsConfig[key];
            const kebabCasedKey = controlsConfig.toKebabCase(key);
            const upperCasedKey = controlsConfig.toUpperCase(key);
            const initialValue = control.getValue(this.shadowProps, upperCasedKey);

            this[`slider${upperCasedKey}`] = new Common.UI.SingleSlider({
                el: $(`.${classes.WRAPPER} .${kebabCasedKey} .${classes.SLIDER}`),
                width: 128,
                minValue: control.min,
                maxValue: control.max,
                value: initialValue
            });

            this[`spinner${upperCasedKey}`] = new Common.UI.MetricSpinner({
                el: $(`.${classes.WRAPPER} .${kebabCasedKey} .${classes.SPINNER}`),
                step: 1,
                width: 62,
                allowDecimal: false,
                value: `0 ${control.unit}`,
                defaultUnit: control.unit,
                minValue: control.min,
                maxValue: control.max,
                dataHint: "1",
                dataHintDirection: "bottom",
                dataHintOffset: "big"
            });
            this[`spinner${upperCasedKey}`].setValue(initialValue, true);

            const applyThrottled = _.throttle((rawValue) => {
                const value = control.unit === METRIC_PT_NAME ? utils.pt2mm(rawValue) : rawValue;
                const shapeProps = new Asc.asc_CShapeProperty();
                this.shadowProps[`put${upperCasedKey}`](value);
                shapeProps.asc_putShadow(this.shadowProps);
                this.applyShapePropsWithShadow(shapeProps);
            }, 100);

            this[`slider${upperCasedKey}`].on("change", (field, newValue) => {
                this[`spinner${upperCasedKey}`].setValue(newValue, true);
                applyThrottled(newValue);
            });
            this[`spinner${upperCasedKey}`].on("change", (field, newValue) => {
                const num = field.getNumberValue();
                this[`slider${upperCasedKey}`].setValue(num, true);
                applyThrottled(num);
            });
        },

        handleOkClose() {
            const shapeProps = new Asc.asc_CShapeProperty();
            this.shadowProps.putTransparency(Number.parseInt(this.spinnerTransparency.getValue()));
            this.shadowProps.putSize(Number.parseInt(this.spinnerSize.getValue()));
            this.shadowProps.putBlurRad(utils.pt2mm(Number.parseInt(this.spinnerBlurRad.getValue())));
            this.shadowProps.putAngle(Number.parseInt(this.spinnerAngle.getValue()));
            this.shadowProps.putDistance(utils.pt2mm(Number.parseInt(this.spinnerDistance.getValue())));
            shapeProps.asc_putShadow(this.shadowProps);
            this.applyShapePropsWithShadow(shapeProps);
            this.onClose(Common.UI.WindowDefaultButtons.OK);
        },

        handleCancelClose() {
            this.restoreShadows();
            this.onClose(Common.UI.WindowDefaultButtons.CANCEL);
        },

        onPrimary() {
            this.handleOkClose();
            this.close(true);
            return false;
        },

        onDlgBtnClick(event) {
            const state = event.currentTarget.attributes.result.value;
            if (state == Common.UI.WindowDefaultButtons.OK) {
                this.handleOkClose();
            } else {
                this.handleCancelClose();
            }
            this.close(true);
        },

        getFocusedComponents() {
            return [
                this.spinnerTransparency,
                this.spinnerSize,
                this.spinnerBlurRad,
                this.spinnerAngle,
                this.spinnerDistance,
                ...this.getFooterButtons()
            ];
        },

        getDefaultFocusableComponent() {
            return this.spinnerTransparency;
        }
        
    }, Common.Views.ShapeShadowSettings || {}));
});
