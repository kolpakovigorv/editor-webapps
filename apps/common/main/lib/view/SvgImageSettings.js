/*
 * R7-Office
 * Copyright © 2024 JSC "R7" r7-office.ru
 */

/**
 * @typedef {Object} ThemeColor
 * @property {string} color
 * @property {string} effectId
 *
 * @typedef {Object} SVGImageOptions
 * @property {string} [width]
 * @property {string} [fill]
 * @property {string} [fillRule]
 * @property {string} [fillOpacity]
 * @property {string} [stroke]
 * @property {string} [strokeWidth]
 * @property {string} [strokeOpacity]
 * @property {string} [strokeDasharray]
 **/

"use strict";

define([
	"underscore",
	"common/main/lib/component/BaseView",
	"common/main/lib/component/ComboBox",
	"common/main/lib/component/ColorButton",
	"common/main/lib/component/Slider",
	"common/main/lib/component/MetricSpinner",
	"common/main/lib/component/ComboBorderSize",
], function (_, BaseView, Combo, ColorButton, Slider, Spinner, BorderCombo) {
	/**
	 * @typedef {{ value: number; displayValue: string; pxValue: number; }} ComboRec
	 * @typedef {ThemeColor | string} Color
	 */

	const MAX_STROKE_PT = 1584;
	const DEFAULT_COLOR = "000000";

	function dpi(px, mm) {
		return (px * 25.4) / mm;
	}

	function pt2px(val, px, mm) {
		return (val * dpi(px, mm)) / 72;
	}

	function px2pt(val, px, mm) {
		return (val * 72) / dpi(px, mm);
	}

	function isHexColor(val) {
		return typeof val == "string" && /[0-9A-Fa-f]{6}/.test(val);
	}

	/**
	 * @param {Color} color
	 * @returns {string | undefined}
	 */
	function getHexColor(color) {
		const value = typeof color === "object" ? color.color : color;
		return isHexColor(value) ? value : undefined;
	}

	function SvgImageSettings() {}

	SvgImageSettings.prototype.initialize = function (options) {
		BaseView.prototype.initialize.call(this, options);

		this.api = options.api;
		this.widthMm = 100;
		this.widthPx = 100;

		this.template = _.template(`
			<div class="flex-col col-spacing">
				<div class="separator horizontal"></div>
				<label class="header">${AscCommon.translateManager.translate("Fill")}</label>
				<div id="svg-fill-type"></div>
				<div class="svg-solid-fill">
					<label>${AscCommon.translateManager.translate("Color")}</label>
					<div id="svg-fill-color"></div>
				</div>
				<div class="svg-solid-fill">
					<label>${AscCommon.translateManager.translate("Opacity")}</label>
					<div class="flex-row row-spacing justify-space-between">
						<div class="flex-row flex-center row-spacing">
							<label>0</label>
							<div id="svg-fill-opacity-slider"></div>
							<label>100</label>
						</div>
						<div id="svg-fill-opacity-spin"></div>
					</div>
				</div>
				<div class="separator horizontal"></div>
				<label class="header">${AscCommon.translateManager.translate("Line")}</label>
				<div id="svg-stroke"></div>
				<div class="svg-solid-stroke flex-row row-spacing">
					<div class="flex-col">
						<label>${AscCommon.translateManager.translate("Size")}</label>
						<div id="svg-stroke-size"></div>
					</div>
					<div class="flex-col">
						<label>${AscCommon.translateManager.translate("Color")}</label>
						<div id="svg-stroke-color"></div>
					</div>
				</div>
				<div class="svg-solid-stroke flex-col">
					<label>${AscCommon.translateManager.translate("Type")}</label>
					<div id="svg-stroke-type"></div>
				</div>
				<div class="svg-solid-stroke">
					<label>${AscCommon.translateManager.translate("Opacity")}</label>
					<div class="flex-row row-spacing justify-space-between">
						<div class="flex-row flex-center row-spacing">
							<label>0</label>
							<div id="svg-stroke-opacity-slider"></div>
							<label>100</label>
						</div>
						<div id="svg-stroke-opacity-spin"></div>
					</div>
				</div>
			</div>
		`);

		this.render();
	};

	SvgImageSettings.prototype.render = function () {
		this.$el.html(this.template());

		const fillTypes = [
			{ displayValue: AscCommon.translateManager.translate("No fill"), value: Asc.c_oAscFill.FILL_TYPE_NONE },
			{ displayValue: AscCommon.translateManager.translate("Solid fill"), value: Asc.c_oAscFill.FILL_TYPE_SOLID },
		];

		this.fillTypeCmb = new Combo.ComboBox({
			el: $("#svg-fill-type"),
			cls: "input-group-nr",
			style: "width: 100%;",
			menuStyle: "min-width: 100%;",
			editable: false,
			data: fillTypes,
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.fillTypeCmb.on("selected", this.onFillTypeSelect.bind(this));

		this.fillColorBtn = new ColorButton.ColorButton({
			parentEl: $("#svg-fill-color"),
			color: DEFAULT_COLOR,
			eyeDropper: true,
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.updateButtonColors(this.fillColorBtn);
		this.fillColorBtn.on("eyedropper:start", this.onEyedropperStart.bind(this));
		this.fillColorBtn.on("eyedropper:end", this.onEyedropperEnd.bind(this));
		this.fillColorBtn.on("color:select", this.onFillColorSelect.bind(this));

		this.fillOpacitySlider = new Slider.SingleSlider({
			el: $("#svg-fill-opacity-slider"),
			width: 75,
			minValue: 0,
			maxValue: 100,
			value: 100,
		});
		this.fillOpacitySlider.on("change", this.onFillOpacitySliderChange.bind(this));
		this.fillOpacitySlider.on("changecomplete", this.onFillOpacitySliderChangeComplete.bind(this));

		this.fillOpacitySpin = new Spinner.MetricSpinner({
			el: $("#svg-fill-opacity-spin"),
			step: 1,
			width: 62,
			value: "100 %",
			defaultUnit: "%",
			maxValue: 100,
			minValue: 0,
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.fillOpacitySpin.on("change", this.onFillOpacitySpinChange.bind(this));
		this.fillOpacitySpin.on("inputleave", this.completeEdit.bind(this));

		const strokes = [
			{
				displayValue: AscCommon.translateManager.translate("No line"),
				value: Asc.c_oAscStrokeType.STROKE_NONE,
			},
			{
				displayValue: AscCommon.translateManager.translate("Solid line"),
				value: Asc.c_oAscStrokeType.STROKE_COLOR,
			},
		];

		this.strokeCmb = new Combo.ComboBox({
			el: $("#svg-stroke"),
			cls: "input-group-nr",
			style: "width: 100%;",
			menuStyle: "min-width: 100%;",
			editable: false,
			data: strokes,
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.strokeCmb.on("selected", this.onStrokeSelect.bind(this));

		this.strokeSizeCmb = new BorderCombo.ComboBorderSizeEditable({
			el: $("#svg-stroke-size"),
			style: "width: 93px;",
			txtNoBorders: `0 ${Common.Utils.Metric.getMetricName(Common.Utils.Metric.c_MetricUnits.pt)}`,
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.strokeSizeCmb.on("selected", this.onStrokeSizeSelect.bind(this));
		this.strokeSizeCmb.on("changed:after", this.onStrokeSizeChange.bind(this));
		this.strokeSizeCmb.on("combo:blur", this.completeEdit.bind(this));

		this.strokeColorBtn = new ColorButton.ColorButton({
			parentEl: $("#svg-stroke-color"),
			color: DEFAULT_COLOR,
			eyeDropper: true,
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.updateButtonColors(this.strokeColorBtn);
		this.strokeColorBtn.on("eyedropper:start", this.onEyedropperStart.bind(this));
		this.strokeColorBtn.on("eyedropper:end", this.onEyedropperEnd.bind(this));
		this.strokeColorBtn.on("color:select", this.onStrokeColorSelect.bind(this));

		this.strokeTypeCmb = new BorderCombo.ComboBorderType({
			el: $("#svg-stroke-type"),
			style: "width: 93px;",
			menuStyle: "min-width: 93px;",
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.strokeTypeCmb.on("selected", this.onStrokeTypeSelect.bind(this));
		this.strokeTypeCmb.on("combo:blur", this.completeEdit.bind(this));

		this.strokeOpacitySlider = new Slider.SingleSlider({
			el: $("#svg-stroke-opacity-slider"),
			width: 75,
			minValue: 0,
			maxValue: 100,
			value: 100,
		});
		this.strokeOpacitySlider.on("change", this.onStrokeOpacitySliderChange.bind(this));
		this.strokeOpacitySlider.on("changecomplete", this.onStrokeOpacitySliderChangeComplete.bind(this));

		this.strokeOpacitySpin = new Spinner.MetricSpinner({
			el: $("#svg-stroke-opacity-spin"),
			step: 1,
			width: 62,
			value: "100 %",
			defaultUnit: "%",
			maxValue: 100,
			minValue: 0,
			dataHint: "1",
			dataHintDirection: "bottom",
			dataHintOffset: "big",
		});
		this.strokeOpacitySpin.on("change", this.onStrokeOpacitySpinChange.bind(this));
		this.strokeOpacitySpin.on("inputleave", this.completeEdit.bind(this));

		return this;
	};

	/**
	 * @param {number} value
	 * @param {boolean} [isSetCmb]
	 */
	SvgImageSettings.prototype.applyFillType = function (value, isSetCmb) {
		if (isSetCmb) {
			this.fillTypeCmb.setValue(value);
		}
		$(".svg-solid-fill").toggleClass("settings-hidden", value !== Asc.c_oAscFill.FILL_TYPE_SOLID);
	};

	/**
	 * @param {number} value
	 * @param {boolean} [isSetCmb]
	 */
	SvgImageSettings.prototype.applyStroke = function (value, isSetCmb) {
		if (isSetCmb) {
			this.strokeCmb.setValue(value);
		}
		$(".svg-solid-stroke").toggleClass("settings-hidden", value !== Asc.c_oAscStrokeType.STROKE_COLOR);
	};

	/**
	 * @param {{ asc_getImageUrl: () => string; get_Width: () => number; }} props
	 */
	SvgImageSettings.prototype.setProps = function (props) {
		this.fileName = props.asc_getImageUrl();

		const isSvg = AscCommon.isSvgFileName(this.fileName);
		if (isSvg) {
			this.widthMm = props.get_Width();
			this.api.getSvgOptions(this.fileName).then(this.applyOptions.bind(this));
		}
		this.$el.toggleClass("settings-hidden", !isSvg);
	};

	/**
	 * @param {SVGImageOptions} options
	 */
	SvgImageSettings.prototype.applyOptions = function (options) {
		if (!options) {
			return;
		}

		if (options.width) {
			this.widthPx = Number(options.width);
		}

		if (options.fill) {
			if (options.fill === "none") {
				this.applyFillType(Asc.c_oAscFill.FILL_TYPE_NONE, true);
			} else if (options.fill.startsWith("#")) {
				const val = options.fill.slice(1);
				if (isHexColor(val)) {
					this.applyFillType(Asc.c_oAscFill.FILL_TYPE_SOLID, true);
					this.fillColorBtn.setColor(val);
				}
			}
		} else {
			this.applyFillType(Asc.c_oAscFill.FILL_TYPE_NONE, true);
		}

		if (options.fillOpacity) {
			const val = Math.round(Number(options.fillOpacity) * 100);
			this.fillOpacitySlider.setValue(val, true);
			this.fillOpacitySpin.setValue(val, true);
		}

		if (options.stroke) {
			if (options.stroke === "none") {
				this.applyStroke(Asc.c_oAscStrokeType.STROKE_NONE, true);
			} else if (options.stroke.startsWith("#")) {
				const val = options.stroke.slice(1);
				if (isHexColor(val)) {
					this.applyStroke(Asc.c_oAscStrokeType.STROKE_COLOR, true);
					this.strokeColorBtn.setColor(val);
				}
			}
		} else {
			this.applyStroke(Asc.c_oAscStrokeType.STROKE_NONE, true);
		}

		if (options.strokeOpacity) {
			const val = Math.round(Number(options.strokeOpacity) * 100);
			this.strokeOpacitySlider.setValue(val, true);
			this.strokeOpacitySpin.setValue(val, true);
		}

		if (options.strokeWidth) {
			let val = Common.Utils.String.parseFloat(options.strokeWidth);
			val = isNaN(val) ? 0 : Math.max(0, Math.min(MAX_STROKE_PT, px2pt(val, this.widthPx, this.widthMm)));
			val = Number(val.toFixed(2));
			if (val != 0) {
				val = `${val} ${Common.Utils.Metric.getMetricName(Common.Utils.Metric.c_MetricUnits.pt)}`;
			}
			this.strokeSizeCmb.setValue(val);
		}

		if (options.strokeDasharray) {
			let val = Asc.c_oDashType.solid;
			if (options.strokeDasharray != "none") {
				try {
					const arr = options.strokeDasharray.split(" ").map((d) => Number(d));
					const index = AscCommon.DashPatternPresets.findIndex((preset) => _.isEqual(preset, arr));
					if (index !== -1) {
						val = index;
					}
				} catch (e) {}
			}
			this.strokeTypeCmb.setValue(val);
		}
	};

	SvgImageSettings.prototype.updateButtonColors = function (btn) {
		btn.getPicker().updateColors(
			Common.Utils.ThemeColor.getEffectColors(),
			Common.Utils.ThemeColor.getStandartColors(),
		);
	};

	SvgImageSettings.prototype.completeEdit = function () {
		this.fireEvent("editcomplete", this);
	};

	/**
	 * @param {SVGImageOptions} options
	 */
	SvgImageSettings.prototype.updateSvg = function (options) {
		this.api.updateSvg(this.fileName, options);
		this.completeEdit();
	};

	/**
	 * @param {ComboRec} rec
	 */
	SvgImageSettings.prototype.onFillTypeSelect = function (_combo, rec) {
		this.applyFillType(rec.value);
		let fill = "none";
		if (rec.value === Asc.c_oAscFill.FILL_TYPE_SOLID) {
			const color = getHexColor(this.fillColorBtn.color);
			if (color) {
				fill = `#${color}`;
			}
		}
		this.updateSvg({ fill });
		this.completeEdit();
	};

	/**
	 * @param {ComboRec} rec
	 */
	SvgImageSettings.prototype.onStrokeSelect = function (_combo, rec) {
		this.applyStroke(rec.value);
		let stroke = "none";
		if (rec.value === Asc.c_oAscStrokeType.STROKE_COLOR) {
			const color = getHexColor(this.strokeColorBtn.color);
			if (color) {
				stroke = `#${color}`;
			}
		}
		this.updateSvg({ stroke });
		this.completeEdit();
	};

	SvgImageSettings.prototype.onEyedropperStart = function (btn) {
		this.api.asc_startEyedropper(btn.eyedropperEnd.bind(btn));
		this.fireEvent("eyedropper", true);
	};

	SvgImageSettings.prototype.onEyedropperEnd = function () {
		this.fireEvent("eyedropper", false);
	};

	/**
	 * @param {Color} color
	 */
	SvgImageSettings.prototype.onFillColorSelect = function (_btn, color) {
		const val = getHexColor(color);
		if (val) {
			this.updateSvg({ fill: `#${val}` });
		}
	};

	/**
	 * @param {ThemeColor} color
	 */
	SvgImageSettings.prototype.onStrokeColorSelect = function (_btn, color) {
		const val = getHexColor(color);
		if (val) {
			this.updateSvg({ stroke: `#${val}` });
		}
	};

	/**
	 * @param {number} value
	 */
	SvgImageSettings.prototype.onFillOpacitySliderChange = function (_slider, value) {
		this.fillOpacitySpin.setValue(value, true);
	};

	/**
	 * @param {number} value
	 */
	SvgImageSettings.prototype.onFillOpacitySliderChangeComplete = function (_slider, value) {
		this.updateSvg({ fillOpacity: value / 100 });
	};

	SvgImageSettings.prototype.onFillOpacitySpinChange = _.debounce(function (spin) {
		/** @type {number} */
		const value = spin.getNumberValue();
		this.fillOpacitySlider.setValue(value, true);
		this.updateSvg({ fillOpacity: value / 100 });
	}, 300);

	/**
	 * @param {number} value
	 */
	SvgImageSettings.prototype.onStrokeOpacitySliderChange = function (_slider, value) {
		this.strokeOpacitySpin.setValue(value, true);
	};

	/**
	 * @param {number} value
	 */
	SvgImageSettings.prototype.onStrokeOpacitySliderChangeComplete = function (_slider, value) {
		this.updateSvg({ strokeOpacity: value / 100 });
	};

	SvgImageSettings.prototype.onStrokeOpacitySpinChange = _.debounce(function (spin) {
		/** @type {number} */
		const value = spin.getNumberValue();
		this.strokeOpacitySlider.setValue(value, true);
		this.updateSvg({ strokeOpacity: value / 100 });
	}, 300);

	/**
	 * @param {ComboRec} rec
	 */
	SvgImageSettings.prototype.onStrokeSizeSelect = function (_combo, rec) {
		this.updateSvg({ strokeWidth: pt2px(rec.value, this.widthPx, this.widthMm) });
		this.completeEdit();
	};

	/**
	 * @param {ComboRec} rec
	 */
	SvgImageSettings.prototype.onStrokeSizeChange = function (_combo, rec) {
		let value = Common.Utils.String.parseFloat(rec.value);
		value = isNaN(value) ? 0 : Math.max(0, Math.min(MAX_STROKE_PT, value));
		value = pt2px(value, this.widthPx, this.widthMm);
		this.updateSvg({ strokeWidth: value });
	};

	/**
	 * @param {ComboRec} rec
	 */
	SvgImageSettings.prototype.onStrokeTypeSelect = function (_combo, rec) {
		const arr = AscCommon.DashPatternPresets[rec.value];
		const value = arr ? arr.join(" ") : "none";
		this.updateSvg({ strokeDasharray: value });
		this.completeEdit();
	};

	return BaseView.extend(new SvgImageSettings());
});
