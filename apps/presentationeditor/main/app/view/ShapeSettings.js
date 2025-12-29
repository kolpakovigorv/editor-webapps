/*
 * (c) Copyright Ascensio System SIA 2010-2023
 *
 * This program is a free software product. You can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License (AGPL)
 * version 3 as published by the Free Software Foundation. In accordance with
 * Section 7(a) of the GNU AGPL its Section 15 shall be amended to the effect
 * that Ascensio System SIA expressly excludes the warranty of non-infringement
 * of any third-party rights.
 *
 * This program is distributed WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR  PURPOSE. For
 * details, see the GNU AGPL at: http://www.gnu.org/licenses/agpl-3.0.html
 *
 * You can contact Ascensio System SIA at 20A-6 Ernesta Birznieka-Upish
 * street, Riga, Latvia, EU, LV-1050.
 *
 * The  interactive user interfaces in modified source and object code versions
 * of the Program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU AGPL version 3.
 *
 * Pursuant to Section 7(b) of the License you must retain the original Product
 * logo when distributing the program. Pursuant to Section 7(e) we decline to
 * grant you any rights under trademark law for use of our trademarks.
 *
 * All the Product's GUI elements, including illustrations and icon sets, as
 * well as technical writing content are licensed under the terms of the
 * Creative Commons Attribution-ShareAlike 4.0 International. See the License
 * terms at http://creativecommons.org/licenses/by-sa/4.0/legalcode
 *
 */
/**
 *  ShapeSettings.js
 *
 *  Created by Julia Radzhabova on 4/14/14
 *  Copyright (c) 2018 Ascensio System SIA. All rights reserved.
 *
 */

define([
    'text!presentationeditor/main/app/template/ShapeSettings.template',
    'jquery',
    'underscore',
    'backbone',
    'common/main/lib/component/ComboBox',
    'common/main/lib/component/ComboBorderSize',
    'common/main/lib/component/MetricSpinner',
    'common/main/lib/component/ThemeColorPalette',
    'common/main/lib/component/ColorButton',
    'common/main/lib/component/ComboDataView',
    'common/main/lib/component/Slider',
    'common/main/lib/component/MultiSliderGradient',
    'common/main/lib/view/ImageFromUrlDialog',
    'presentationeditor/main/app/view/ShapeSettingsAdvanced',
    "common/main/lib/view/ShapeShadowMenu"
], function (menuTemplate, $, _, Backbone) {
    'use strict';

	const SETTINGS_TYPES = {
		FILL: 'fill',
		STROKE: 'stroke',
	};

	const commonMethods = {
		// общие функции-обработчики

		/**
		 * Возвращает один из элементов в зависимости от типа
		 * @param {('fill'|'stroke')} settingsType
		 * @param {*} fillItem
		 * @param {*} strokeItem
		 * @returns {*}
		 */
		takeByType: function(settingsType, fillItem, strokeItem) {
			if (settingsType === SETTINGS_TYPES.FILL) {
				return fillItem;
			} else if (settingsType === SETTINGS_TYPES.STROKE) {
				return strokeItem;
			} else {
				return null;
			}
		},

		/**
		 * Возвращает настройки в зависимости от типа
		 * @param {('fill'|'stroke')} settingsType
		 * @returns {*}
		 */
		getSettingsByType: function(settingsType) {
			return this.takeByType(settingsType, {
				config: this.fillConfig,
				elements: this.fillElements,
			}, {
				config: this.strokeConfig,
				elements: this.strokeElements,
			});
		},

		onGradTypeSelectCommon: function(settingsType, combo, record) {
			const {config, elements} = this.getSettingsByType(settingsType);

			config.gradFillType = record.value;

			if (config.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
				elements.menuDirectionPicker.store.reset(config.viewDataLinear);
				elements.menuDirectionPicker.cmpEl.width(175);
				elements.menuDirectionPicker.restoreHeight = 174;

				const record = elements.menuDirectionPicker.store.findWhere({type: config.gradLinearDirectionType});
				elements.menuDirectionPicker.selectRecord(record, true);
				if (record) {
					config.typeGradient = config.gradLinearDirectionType + 90;
				} else {
					config.typeGradient = -1;
				}

				elements.numGradientAngle.setValue(config.gradLinearDirectionType, true);
				elements.numGradientAngle.setDisabled(this._locked);
			} else if (config.gradFillType == Asc.c_oAscFillGradType.GRAD_PATH) {
				elements.menuDirectionPicker.store.reset(config.viewDataRadial);
				elements.menuDirectionPicker.cmpEl.width(60);
				elements.menuDirectionPicker.restoreHeight = 58;
				elements.menuDirectionPicker.selectByIndex(config.gradRadialDirectionIdx, true);

				if (config.gradRadialDirectionIdx >= 0) {
					config.typeGradient = config.viewDataRadial[config.gradRadialDirectionIdx].type;
				} else {
					config.typeGradient = -1;
				}

				elements.numGradientAngle.setValue(0, true);
				elements.numGradientAngle.setDisabled(true);
			}

			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_type(config.AscSettingType);
				setting.put_fill(new Asc.asc_CFillGrad());
				setting.get_fill().put_grad_type(config.gradFillType);
				if (config.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
					setting.get_fill().put_linear_angle(config.gradLinearDirectionType * 60000);
					setting.get_fill().put_linear_scale(true);
				}
				props[config.AscShapeMethodName](setting);
				this.api.ShapeApply(props);
			}

			this.fireEvent('editcomplete', this);
		},

		onColorsGradientSelectCommon: function(settingsType, btn, color) {
			const {config, elements} = this.getSettingsByType(settingsType);

			config.gradColor.colors[config.gradColor.currentIdx] = color;
			elements.sliderGradient.setColorValue(Common.Utils.String.format('#{0}', (typeof(color) == 'object') ? color.color : color));

			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_type(config.AscSettingType);
				setting.put_fill(new Asc.asc_CFillGrad());
				setting.get_fill().put_grad_type(config.gradFillType);
				setting.get_fill().put_colors(
					config.gradColor.colors.map(
						(item) => Common.Utils.ThemeColor.getRgbColor(item)
					)
				);

				if (config.originalFillType !== Asc.c_oAscFill.FILL_TYPE_GRAD) {
					if (config.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
						setting.get_fill().put_linear_angle(config.gradLinearDirectionType * 60000);
						setting.get_fill().put_linear_scale(true);
					}
					setting.get_fill().put_positions(
						config.gradColor.values.map(item => item*1000)
					);
				}
				props[config.AscShapeMethodName](setting);
				
				this.api.ShapeApply(props);
			}
			this.fireEvent('editcomplete', this);
		},

		onSelectGradientCommon: function(settingsType, btn, picker, itemView, record) {
			const {config, elements} = this.getSettingsByType(settingsType);

			if (this._noApply) return;

			const isPickerSelect = _.isFunction(record.toJSON);
			let rawData = {};

			if (isPickerSelect){
				if (record.get('selected')) {
					rawData = record.toJSON();
				} else {
					// record deselected
					return;
				}
			} else {
				rawData = record;
			}

			if (config.gradFillType === Asc.c_oAscFillGradType.GRAD_LINEAR) {
				config.gradLinearDirectionType = rawData.type;
				config.typeGradient = rawData.type + 90;
			} else {
				config.gradRadialDirectionIdx = 0;
				config.typeGradient = rawData.type;
			}

			if (this.api && config.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
				elements.numGradientAngle.setValue(rawData.type, true);

				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_type(config.AscSettingType);
				setting.put_fill(new Asc.asc_CFillGrad());
				setting.get_fill().put_grad_type(config.gradFillType);
				setting.get_fill().put_linear_angle(rawData.type * 60000);
				setting.get_fill().put_linear_scale(true);
				props[config.AscShapeMethodName](setting);
				this.api.ShapeApply(props);
			}

			this.fireEvent('editcomplete', this);
		},

		btnDirectionRedrawCommon: function(settingsType, slider, gradientColorsStr) {
			const {config, elements} = this.getSettingsByType(settingsType);

			config.gradientColorsStr = gradientColorsStr;
			_.each(config.viewDataLinear, function(item){
				item.gradientColorsStr = gradientColorsStr;
			});
			config.viewDataRadial.gradientColorsStr = config.gradientColorsStr;
			elements.menuDirectionPicker.store.each(function(item){
				item.set('gradientColorsStr', gradientColorsStr);
			}, this);

			let background = '';
			if (config.typeGradient == -1) {
				background = 'none';
			} else if (config.typeGradient == 2) {
				background = 'radial-gradient(' + gradientColorsStr + ')';
			} else {
				background = 'linear-gradient(' + config.typeGradient + 'deg, ' + gradientColorsStr + ')';
			}
			elements.btnDirection.$icon.css({background});
		},

		onGradientAngleChangeCommon: function(settingsType, field, newValue, oldValue, eOpts) {
			const {config} = this.getSettingsByType(settingsType);

			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_type(config.AscSettingType);
				setting.put_fill( new Asc.asc_CFillGrad());
				setting.get_fill().put_grad_type(config.gradFillType);
				setting.get_fill().put_linear_angle(field.getNumberValue() * 60000);
				setting.get_fill().put_linear_scale(true);
				props[config.AscShapeMethodName](setting);
				this.api.ShapeApply(props);
			}
		},

		gradientApplyFunc: function(settingsType) {
			const {config} = this.getSettingsByType(settingsType);

			if (config.sliderChanged) {
				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_type(config.AscSettingType);
				setting.put_fill( new Asc.asc_CFillGrad());
				setting.get_fill().put_grad_type(config.gradFillType);
				setting.get_fill().put_positions(
					config.gradColor.values.map(item => item*1000)
				);

				if (config.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
					setting.get_fill().put_linear_angle(config.gradLinearDirectionType * 60000);
					setting.get_fill().put_linear_scale(true);
				}
				setting.get_fill().put_colors(
					config.gradColor.colors.map(
						(item) => Common.Utils.ThemeColor.getRgbColor(item)
					)
				);

				props[config.AscShapeMethodName](setting);
				this.api.ShapeApply(props);
				config.sliderChanged = false;
			}
		},

		onGradientChangeCommon: function(settingsType, slider, newValue, oldValue) {
			const {config, elements} = this.getSettingsByType(settingsType);

			config.gradColor.values = slider.getValues();
			const curValue = config.gradColor.values[config.gradColor.currentIdx];
			elements.spnGradPosition.setValue(Common.UI.isRTL() ? elements.sliderGradient.maxValue - curValue : curValue, true);
			config.sliderChanged = true;
			if (this.api && !this._noApply) {
				if (this._sendUndoPoint)  {
					this.api.setStartPointHistory();
					this._sendUndoPoint = false;
					config.updateSliderId = setInterval(_.bind(this.gradientApplyFunc, this, settingsType), 100);
				}
			}
		},

		onGradientChangeCompleteCommon: function(settingsType, slider, newValue, oldValue) {
			const {config} = this.getSettingsByType(settingsType);

			clearInterval(config.updateSliderId);
			config.sliderChanged = true;
			if (!this._sendUndoPoint) { // start point was added
				this.api.setEndPointHistory();
				this.gradientApplyFunc(settingsType);
			}
			this._sendUndoPoint = true;
		},

		onPositionChangeCommon: function(settingsType, btn) {
			const {config, elements} = this.getSettingsByType(settingsType);

			let pos = btn.getNumberValue();
			if (Common.UI.isRTL()) {
				pos = elements.sliderGradient.maxValue - pos;
			}
			const index = config.gradColor.currentIdx;
			const minValue = (index - 1 < 0)
				? 0
				: config.gradColor.values[index - 1];
			const maxValue = (index + 1 < config.gradColor.values.length)
				? config.gradColor.values[index + 1]
				: 100;
			const needSort = pos < minValue || pos > maxValue;
			if (this.api) {
				config.gradColor.values[index] = pos;
				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_type(config.AscSettingType);
				setting.asc_putFill( new Asc.asc_CFillGrad());
				setting.asc_getFill().asc_putGradType(config.gradFillType);
				setting.asc_getFill().asc_putPositions(
					config.gradColor.values.map(item => item*1000)
				);
				props[config.AscShapeMethodName](setting);
				this.api.ShapeApply(props);

				if (needSort) {
					elements.sliderGradient.sortThumbs();
					elements.sliderGradient.trigger('change', elements.sliderGradient);
					elements.sliderGradient.trigger('changecomplete', elements.sliderGradient);
				}
			}
		},

		onAddGradientStepCommon: function(settingsType) {
			const {config, elements} = this.getSettingsByType(settingsType);

			const maxColors = 9;
			if (config.gradColor.colors.length > maxColors) {
				return;
			}
			const index = config.gradColor.currentIdx;
			const nearIndex = (index < config.gradColor.colors.length - 1)
				? index + 1
				: index - 1;
			const pos = (
				config.gradColor.values[index]
				+ config.gradColor.values[nearIndex]
			) / 2;

			config.gradColor.colors[config.gradColor.colors.length] = config.gradColor.colors[index];
			config.gradColor.currentIdx = config.gradColor.colors.length - 1;
			const color = elements.sliderGradient.addNewThumb(undefined, pos, index);
			config.gradColor.colors[config.gradColor.currentIdx] = color;

			elements.sliderGradient.trigger('change', elements.sliderGradient);
			elements.sliderGradient.trigger('changecomplete', elements.sliderGradient);
		},

		onRemoveGradientStepCommon: function(settingsType) {
			const {config, elements} = this.getSettingsByType(settingsType);

			const minColors = 3;
			if (config.gradColor.values.length < minColors) {
				return;
			}
			const index = config.gradColor.currentIdx;
			config.gradColor.values.splice(index, 1);
			elements.sliderGradient.removeThumb(index);
			if (_.isUndefined(config.gradColor.currentIdx) || config.gradColor.currentIdx >= config.gradColor.colors.length) {
				let newIndex = index > 0 ? index - 1 : index;
				newIndex = (newIndex === 0 && config.gradColor.values.length > 2)
					? config.gradColor.values.length - 2
					: newIndex;
				config.gradColor.currentIdx = newIndex;
			}
			elements.sliderGradient.setActiveThumb(config.gradColor.currentIdx);
			elements.sliderGradient.trigger('change', elements.sliderGradient);
			elements.sliderGradient.trigger('changecomplete', elements.sliderGradient);
		},

		transparencyApplyFunc: function(settingsType) {
			const {config} = this.getSettingsByType(settingsType);

			if (config.sliderChanged!==undefined) {
				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_transparent(config.sliderChanged * 2.55);
				props[config.AscShapeMethodName](setting);
				this.api.ShapeApply(props);
				config.sliderChanged = undefined;
			}
		},

		onTransparencyChangeCommon: function(settingsType, field, newValue, oldValue) {
			const {config, elements} = this.getSettingsByType(settingsType);

			config.sliderChanged = newValue;
			elements.numTransparency.setValue(newValue, true);

			if (this._sendUndoPoint) {
				this.api.setStartPointHistory();
				this._sendUndoPoint = false;
				config.updateSliderId = setInterval(_.bind(this.transparencyApplyFunc, this, settingsType), 100);
			}
		},

		onTransparencyChangeCompleteCommon: function(settingsType, field, newValue, oldValue) {
			const {config} = this.getSettingsByType(settingsType);

			clearInterval(config.updateSliderId);
			config.sliderChanged = newValue;
			if (!this._sendUndoPoint) { // start point was added
				this.api.setEndPointHistory();
				this.transparencyApplyFunc(settingsType);
			}
			this._sendUndoPoint = true;
		},

		onNumTransparencyChangeCommon: function(settingsType, field, newValue, oldValue, eOpts) {
			const {config, elements} = this.getSettingsByType(settingsType);

			elements.sliderTransparency.setValue(field.getNumberValue(), true);
			const additionalCondition = (settingsType === SETTINGS_TYPES.STROKE)
				? this.strokeConfig.borderSize > 0
				: true;
			if (this.api && additionalCondition && !this._noApply) {
				const num = field.getNumberValue();
				const props = new Asc.asc_CShapeProperty();
				const setting = new Asc[config.AscSettingName]();
				setting.put_transparent(num * 2.55);
				props[config.AscShapeMethodName](setting);
				this.api.ShapeApply(props);
			}
		},
	};

	const strokeMethods = {
		// функции-обработчики для контура

		onBorderFillSrcSelect: function (combo, record) {
			this.showHideElemBorder(record.value);
			const applyCommonStrokeProps = (stroke) => {
				stroke.asc_putPrstDash(this.strokeConfig.borderType);
				stroke.put_width(this._pt2mm(this.strokeConfig.borderSize || this.defaultBorderSize));

				stroke.put_transparent(this._state.LineTransparency);
			};
			switch (record.value) {
				case Asc.c_oAscFill.FILL_TYPE_SOLID: {
					this._state.StrokeFillType = Asc.c_oAscFill.FILL_TYPE_SOLID;
					if (!this._noApply) {
						const props = new Asc.asc_CShapeProperty();
						const stroke = new Asc.asc_CStroke();
						stroke.put_type(Asc.c_oAscStrokeType.STROKE_COLOR);
						stroke.put_fill(new Asc.asc_CFillSolid());

						const isColorTransparent =
							this.strokeConfig.color.Color == "transparent" ||
							this.strokeConfig.color.Color.color == "transparent";
						const color = Common.Utils.ThemeColor.getRgbColor(
							isColorTransparent ? { color: "000000", effectId: 29 } : this.strokeConfig.color.Color,
						);
						stroke.put_color(color);
						stroke.get_fill().put_color(color);

						applyCommonStrokeProps(stroke);
						props.put_stroke(stroke);
						this.api.ShapeApply(props);
					}

					break;
				}
				case Asc.c_oAscFill.FILL_TYPE_GRAD: {
					this._state.StrokeFillType = Asc.c_oAscFill.FILL_TYPE_GRAD;
					if (!this._noApply) {
						const props = new Asc.asc_CShapeProperty();
						const stroke = new Asc.asc_CStroke();
						stroke.put_type(Asc.c_oAscStrokeType.STROKE_GRADIENT);
						stroke.put_fill(new Asc.asc_CFillGrad());
						stroke.get_fill().put_grad_type(this.strokeConfig.gradFillType);

						if (this.strokeConfig.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
							stroke.get_fill().put_linear_angle(this.strokeConfig.gradLinearDirectionType * 60000);
							stroke.get_fill().put_linear_scale(true);
						}

						if (this.strokeConfig.originalFillType !== Asc.c_oAscFill.FILL_TYPE_GRAD) {
							this.strokeConfig.gradColor.values = [0, 100];
							this.strokeConfig.gradColor.colors = [
								this.strokeConfig.gradColor.colors[0],
								this.strokeConfig.gradColor.colors[this.strokeConfig.gradColor.colors.length - 1],
							];
							this.strokeConfig.gradColor.currentIdx = 0;
							let HexColor0 = Common.Utils.ThemeColor.getRgbColor(this.strokeConfig.gradColor.colors[0])
									.get_color()
									.get_hex(),
								HexColor1 = Common.Utils.ThemeColor.getRgbColor(this.strokeConfig.gradColor.colors[1])
									.get_color()
									.get_hex();

							if (HexColor0 === "ffffff" && HexColor1 === "ffffff") {
								HexColor0 = { color: "4f81bd", effectId: 24 }; // color accent1
							} else {
								HexColor0 = this.strokeConfig.gradColor.colors[0];
							}

							stroke
								.get_fill()
								.put_positions([
									this.strokeConfig.gradColor.values[0] * 1000,
									this.strokeConfig.gradColor.values[1] * 1000,
								]);
							stroke
								.get_fill()
								.put_colors([
									Common.Utils.ThemeColor.getRgbColor(HexColor0),
									Common.Utils.ThemeColor.getRgbColor(this.strokeConfig.gradColor.colors[1]),
								]);
						}

						applyCommonStrokeProps(stroke);
						props.put_stroke(stroke);
						this.api.ShapeApply(props);
					}

					break;
				}
				case Asc.c_oAscFill.FILL_TYPE_NOFILL: {
					this._state.StrokeFillType = Asc.c_oAscFill.FILL_TYPE_NOFILL;
					if (!this._noApply) {
						const props = new Asc.asc_CShapeProperty();
						const stroke = new Asc.asc_CStroke();
						stroke.put_type(Asc.c_oAscStrokeType.STROKE_NONE);
						stroke.put_fill(null);
						props.put_stroke(stroke);
						this.api.ShapeApply(props);
					}

					break;
				}
			}
			this.fireEvent("editcomplete", this);
		},

		onColorsBorderSelect: function(btn, color) {

			this.strokeConfig.color = {Value: 1, Color: color};
			if (this.api && this.strokeConfig.borderSize>0 && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const stroke = new Asc.asc_CStroke();
				if (this.strokeConfig.borderSize<0.00001) {
					stroke.asc_putType( Asc.c_oAscStrokeType.STROKE_NONE);
				} else {
					stroke.asc_putType(this._state.StrokeType);
					stroke.asc_putColor(Common.Utils.ThemeColor.getRgbColor(this.strokeConfig.color.Color));
					stroke.asc_putWidth(this._pt2mm(this.strokeConfig.borderSize));
					stroke.asc_putPrstDash(this.strokeConfig.borderType);
					stroke.asc_putTransparent(this._state.LineTransparency);
				}
				props.asc_putStroke(stroke);
				this.api.ShapeApply(props);
			}
			Common.NotificationCenter.trigger('edit:complete', this);
		},

		onBorderSizeSelect: function (combo, record) {
			this.applyBorderSize(record.value);
		},

		onBorderSizeChanged: function(before, combo, record, e) {
			if (before) {
				const value = parseFloat(record.value),
					expr = new RegExp('^\\s*(\\d*(\\.|,)?\\d+)\\s*(' + this.txtPt + ')?\\s*$');
				if (!(expr.exec(record.value)) || value<0 || value>1584) {
					this._state.StrokeType = this._state.StrokeWidth = -1;
					setTimeout( ()=> {
						Common.UI.error({
							msg: this.textBorderSizeErr,
							callback: function() {
								_.defer(function(btn) {
									Common.NotificationCenter.trigger('edit:complete', this);
								})
							}
						});
					}, 10);
				}
			} else
				this.applyBorderSize(record.value);
		},

		applyBorderSize: function (value) {
			value = Common.Utils.String.parseFloat(value);
			value = isNaN(value) ? 0 : Math.max(0, Math.min(1584, value));

			this.strokeConfig.borderSize = value;
			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const stroke = new Asc.asc_CStroke();
				if (this.strokeConfig.borderSize < 0.00001) {
					stroke.asc_putType(Asc.c_oAscStrokeType.STROKE_NONE);
					this._state.StrokeType = this._state.StrokeWidth = -1;
				} else {

					stroke.asc_putType(this._state.StrokeType);
					if (
						this.strokeConfig.color.Color == "transparent" ||
						this.strokeConfig.color.Color.color == "transparent"
					)
						stroke.asc_putColor(Common.Utils.ThemeColor.getRgbColor({ color: "000000", effectId: 29 }));
					else if (
						this._state.StrokeType == Asc.c_oAscStrokeType.STROKE_NONE ||
						this._state.StrokeType === null
					)
						stroke.asc_putColor(
							Common.Utils.ThemeColor.getRgbColor(
								Common.Utils.ThemeColor.colorValue2EffectId(this.strokeConfig.color.Color),
							),
						);
					stroke.asc_putPrstDash(this.strokeConfig.borderType);
					stroke.asc_putWidth(this._pt2mm(this.strokeConfig.borderSize));
					stroke.asc_putTransparent(this._state.LineTransparency);
				}
				props.asc_putStroke(stroke);
				this.api.ShapeApply(props);
				Common.NotificationCenter.trigger("edit:complete", this);
			}
		},

		onComboBlur: function() {
			this.fireEvent('editcomplete', this);
		},

		onBorderTypeSelect: function(combo, record) {
			this.strokeConfig.borderType = record.value;
			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const stroke = new Asc.asc_CStroke();
				if (this.strokeConfig.borderSize<0.00001) {
					stroke.put_type( Asc.c_oAscStrokeType.STROKE_NONE);
				} else {
					// stroke.put_type( Asc.c_oAscStrokeType.STROKE_COLOR);
					stroke.put_type(this._state.StrokeType);
					stroke.put_color(Common.Utils.ThemeColor.getRgbColor(this.strokeConfig.color.Color));
					stroke.put_width(this._pt2mm(this.strokeConfig.borderSize));
					stroke.asc_putPrstDash(this.strokeConfig.borderType);
					stroke.asc_putTransparent(this._state.LineTransparency);
				}
				props.put_stroke(stroke);
				this.api.ShapeApply(props);
			}
			Common.NotificationCenter.trigger('edit:complete', this);
		},
	};

	const fillMethods = {
		// функции-обработчики для заливки

		onFillSrcSelect: function(combo, record) {
			this.showHideElem(record.value);
			switch (record.value){
				case Asc.c_oAscFill.FILL_TYPE_SOLID:
					this._state.FillType = Asc.c_oAscFill.FILL_TYPE_SOLID;
					if (!this._noApply) {
						const props = new Asc.asc_CShapeProperty();
						const fill = new Asc.asc_CShapeFill();
						fill.put_type(Asc.c_oAscFill.FILL_TYPE_SOLID);
						fill.put_fill( new Asc.asc_CFillSolid());
						fill.get_fill().put_color(Common.Utils.ThemeColor.getRgbColor((this.fillConfig.color.Color=='transparent') ? {color: '4f81bd', effectId: 24} : this.fillConfig.color.Color));
						props.put_fill(fill);
						this.api.ShapeApply(props);
					}
					break;
				case Asc.c_oAscFill.FILL_TYPE_GRAD:
					this._state.FillType = Asc.c_oAscFill.FILL_TYPE_GRAD;
					if (!this._noApply) {
						const props = new Asc.asc_CShapeProperty();
						const fill = new Asc.asc_CShapeFill();
						fill.put_type(Asc.c_oAscFill.FILL_TYPE_GRAD);
						fill.put_fill( new Asc.asc_CFillGrad());
						fill.get_fill().put_grad_type(this.fillConfig.gradFillType);
						if (this.fillConfig.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
							fill.get_fill().put_linear_angle(this.fillConfig.gradLinearDirectionType * 60000);
							fill.get_fill().put_linear_scale(true);
						}
						if (this.fillConfig.originalFillType !== Asc.c_oAscFill.FILL_TYPE_GRAD) {
							this.fillConfig.gradColor.values = [0, 100];
							this.fillConfig.gradColor.colors = [this.fillConfig.gradColor.colors[0], this.fillConfig.gradColor.colors[this.fillConfig.gradColor.colors.length - 1]];
							this.fillConfig.gradColor.currentIdx = 0;
							let HexColor0 = Common.Utils.ThemeColor.getRgbColor(this.fillConfig.gradColor.colors[0]).get_color().get_hex(),
								HexColor1 = Common.Utils.ThemeColor.getRgbColor(this.fillConfig.gradColor.colors[1]).get_color().get_hex();

							if (HexColor0 === 'ffffff' && HexColor1 === 'ffffff') {
								HexColor0 = {color: '4f81bd', effectId: 24};    // color accent1
							} else {
								HexColor0 = this.fillConfig.gradColor.colors[0];
							}

							fill.get_fill().put_positions([this.fillConfig.gradColor.values[0]*1000, this.fillConfig.gradColor.values[1]*1000]);
							fill.get_fill().put_colors([Common.Utils.ThemeColor.getRgbColor(HexColor0), Common.Utils.ThemeColor.getRgbColor(this.fillConfig.gradColor.colors[1])]);
						}
						props.put_fill(fill);
						this.api.ShapeApply(props);
					}
					break;
				case Asc.c_oAscFill.FILL_TYPE_BLIP:
					this._state.FillType = Asc.c_oAscFill.FILL_TYPE_BLIP;
					break;
				case Asc.c_oAscFill.FILL_TYPE_PATT:
					this._state.FillType = Asc.c_oAscFill.FILL_TYPE_PATT;
					if (!this._noApply) {
						const props = new Asc.asc_CShapeProperty();
						const fill = new Asc.asc_CShapeFill();
						fill.put_type(Asc.c_oAscFill.FILL_TYPE_PATT);
						fill.put_fill( new Asc.asc_CFillHatch());
						fill.get_fill().put_pattern_type(this.fillConfig.patternFillType);

						let fHexColor = Common.Utils.ThemeColor.getRgbColor(this.fillConfig.FGColor.Color).get_color().get_hex();
						const bHexColor = Common.Utils.ThemeColor.getRgbColor(this.fillConfig.BGColor.Color).get_color().get_hex();

						if (bHexColor === 'ffffff' && fHexColor === 'ffffff') {
							fHexColor = {color: '4f81bd', effectId: 24};    // color accent1
						} else {
							fHexColor = this.fillConfig.FGColor.Color;
						}

						fill.get_fill().put_color_fg(Common.Utils.ThemeColor.getRgbColor(fHexColor));
						fill.get_fill().put_color_bg(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.BGColor.Color));

						props.put_fill(fill);
						this.api.ShapeApply(props);
					}
					break;
				case Asc.c_oAscFill.FILL_TYPE_NOFILL:
					this._state.FillType = Asc.c_oAscFill.FILL_TYPE_NOFILL;
					if (!this._noApply) {
						const props = new Asc.asc_CShapeProperty();
						const fill = new Asc.asc_CShapeFill();
						fill.put_type(Asc.c_oAscFill.FILL_TYPE_NOFILL);
						fill.put_fill(null);
						props.put_fill(fill);
						this.api.ShapeApply(props);
					}
					break;
			}
			this.fireEvent('editcomplete', this);
		},

		onColorsBackSelect: function(btn, color) {
			this.fillConfig.color = { Value: 1, Color: color };

			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const fill = new Asc.asc_CShapeFill();

				if (this.fillConfig.color.Color === "transparent") {
					fill.put_type(Asc.c_oAscFill.FILL_TYPE_NOFILL);
					fill.put_fill(null);
				} else {
					fill.put_type(Asc.c_oAscFill.FILL_TYPE_SOLID);
					fill.put_fill(new Asc.asc_CFillSolid());
					fill.get_fill().put_color(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.color.Color));
				}

				props.put_fill(fill);
				this.api.ShapeApply(props);
			}
			this.fireEvent("editcomplete", this);
		},

		onColorsFGSelect: function(btn, color) {
			this.fillConfig.FGColor = {Value: 1, Color: color};
			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const fill = new Asc.asc_CShapeFill();
				fill.put_type(Asc.c_oAscFill.FILL_TYPE_PATT);
				fill.put_fill( new Asc.asc_CFillHatch());
				fill.get_fill().put_color_fg(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.FGColor.Color));
				if (this.fillConfig.originalFillType !== Asc.c_oAscFill.FILL_TYPE_PATT) {
					fill.get_fill().put_pattern_type(this.fillConfig.patternFillType);
					fill.get_fill().put_color_bg(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.BGColor.Color));
				}
				props.put_fill(fill);
				this.api.ShapeApply(props);
			}
			this.fireEvent('editcomplete', this);
		},

		onColorsBGSelect: function(btn, color) {
			this.fillConfig.BGColor = {Value: 1, Color: color};
			if (this.api && !this._noApply) {
				const props = new Asc.asc_CShapeProperty();
				const fill = new Asc.asc_CShapeFill();
				fill.put_type(Asc.c_oAscFill.FILL_TYPE_PATT);
				fill.put_fill( new Asc.asc_CFillHatch());
				if (this.fillConfig.originalFillType !== Asc.c_oAscFill.FILL_TYPE_PATT) {
					fill.get_fill().put_pattern_type(this.fillConfig.patternFillType);
					fill.get_fill().put_color_fg(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.FGColor.Color));
				}
				fill.get_fill().put_color_bg(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.BGColor.Color));
				props.put_fill(fill);
				this.api.ShapeApply(props);
			}
			this.fireEvent('editcomplete', this);
		},

		onPatternSelect: function(combo, record){
			if (this.api && !this._noApply) {
				this.fillConfig.patternFillType = record.get('type');
				const props = new Asc.asc_CShapeProperty();
				const fill = new Asc.asc_CShapeFill();
				fill.put_type(Asc.c_oAscFill.FILL_TYPE_PATT);
				fill.put_fill( new Asc.asc_CFillHatch());
				fill.get_fill().put_pattern_type(this.fillConfig.patternFillType);
				if (this.fillConfig.originalFillType !== Asc.c_oAscFill.FILL_TYPE_PATT) {
					fill.get_fill().put_color_fg(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.FGColor.Color));
					fill.get_fill().put_color_bg(Common.Utils.ThemeColor.getRgbColor(this.fillConfig.BGColor.Color));
				}
				props.put_fill(fill);
				this.api.ShapeApply(props);
			}
			this.fireEvent('editcomplete', this);
		},

		onImageSelect: function(menu, item) {
			if (item.value===1) {
				(new Common.Views.ImageFromUrlDialog({
					handler: (result, value) => {
						if (result === 'ok') {
							if (this.api) {
								const checkUrl = value.replace(/ /g, '');
								if (!_.isEmpty(checkUrl)) {
									this.setImageUrl(checkUrl);
								}
							}
						}
						Common.NotificationCenter.trigger('edit:complete', this);
					}
				})).show();
			} else if (item.value === 2) {
				Common.NotificationCenter.trigger('storage:image-load', 'fill');
			} else {
				if (this.api) this.api.ChangeShapeImageFromFile(this.fillConfig.blipFillType);
				this.fireEvent('editcomplete', this);
			}
		},


		onFillTypeSelect: function(combo, record) {
			this.fillConfig.blipFillType = record.value;

			if (this.api && this._fromTextureCmb !== true && this.fillConfig.originalFillType == Asc.c_oAscFill.FILL_TYPE_BLIP) {
				const props = new Asc.asc_CShapeProperty();
				const fill = new Asc.asc_CShapeFill();
				fill.put_type(Asc.c_oAscFill.FILL_TYPE_BLIP);
				fill.put_fill( new Asc.asc_CFillBlip());

				fill.get_fill().put_type(this.fillConfig.blipFillType);

				props.put_fill(fill);
				this.api.ShapeApply(props);
			}
			this.fireEvent('editcomplete', this);
		},
	};

	const createControlsMethods = {
		// функции создания контролов
		buildFillControl: function(arrowFunction) {
			const control = arrowFunction.call(this); // call делаем на случай, если придёт обычная функция
			if (typeof(control) !== 'object') {
				throw new Error('ShapeSettings: cannot build fill control, function should return object');
			}
			this.fillControls.push(control);
		},

		buildLockedControl: function(arrowFunction) {
			const control = arrowFunction.call(this); // call делаем на случай, если придёт обычная функция
			if (typeof(control) !== 'object') {
				throw new Error('ShapeSettings: cannot build locked control, function should return object');
			}
			this.lockedControls.push(control);
		},

		createDelayedControls: function() {
			const me = this;

			this.createDelayedControlsForFill();
			
			//+-
			this.createDelayedControlsForStroke()

			this.buildLockedControl(() => {
				this.btnChangeShape = new Common.UI.Button({
					parentEl: $('#shape-btn-change'),
					cls: 'btn-icon-default btn-toolbar',
					iconCls: 'toolbar__icon btn-insertshape',
					menu        : new Common.UI.Menu({
						menuAlign: 'tr-br',
						cls: 'menu-shapes menu-change-shape',
						items: []
					}),
					scaling: false,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				return this.btnChangeShape;
			})

			this.buildLockedControl(() => {
				this.btnRotate270 = new Common.UI.Button({
					parentEl: $('#shape-button-270', me.$el),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-rotate-270',
					value: 0,
					hint: this.textHint270,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnRotate270.on('click', _.bind(this.onBtnRotateClick, this));
				return this.btnRotate270;
			})

			this.buildLockedControl(() => {
				this.btnRotate90 = new Common.UI.Button({
					parentEl: $('#shape-button-90', me.$el),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-rotate-90',
					value: 1,
					hint: this.textHint90,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnRotate90.on('click', _.bind(this.onBtnRotateClick, this));
				return this.btnRotate90;
			})

			this.buildLockedControl(() => {
				this.btnFlipV = new Common.UI.Button({
					parentEl: $('#shape-button-flipv', me.$el),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-flip-vert',
					value: 0,
					hint: this.textHintFlipV,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnFlipV.on('click', _.bind(this.onBtnFlipClick, this));
				return this.btnFlipV;
			})

			this.buildLockedControl(() => {
				this.btnFlipH = new Common.UI.Button({
					parentEl: $('#shape-button-fliph', me.$el),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-flip-hor',
					value: 1,
					hint: this.textHintFlipH,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnFlipH.on('click', _.bind(this.onBtnFlipClick, this));
				return this.btnFlipH;
			})

			this.buildLockedControl(() => {
				this.shadowMenu = new Common.Views.ShapeShadowMenu({
					parent: this,
					applyShapePropsWithShadow: (shapeProps) => {
						return this.api.ShapeApply(shapeProps);
					}
				});
				return this.shadowMenu.rootMenu;
			});

			$(this.el).on('click', '#shape-advanced-link', _.bind(this.openAdvancedSettings, this));
			this.linkAdvanced = $('#shape-advanced-link');
		},

		createDelayedControlsForFill: function() {
			const that = this;

			//+ селектбокс выбора типа заливки фигуры
			this.buildFillControl(() => {
				this._arrFillSrc = [
					{displayValue: this.textColor,          value: Asc.c_oAscFill.FILL_TYPE_SOLID},
					{displayValue: this.textGradientFill,   value: Asc.c_oAscFill.FILL_TYPE_GRAD},
					{displayValue: this.textImageTexture,   value: Asc.c_oAscFill.FILL_TYPE_BLIP},
					{displayValue: this.textPatternFill,    value: Asc.c_oAscFill.FILL_TYPE_PATT},
					{displayValue: this.textNoFill,         value: Asc.c_oAscFill.FILL_TYPE_NOFILL}
				];

				this.cmbFillSrc = new Common.UI.ComboBox({
					el: $('#shape-combo-fill-src'),
					cls: 'input-group-nr',
					style: 'width: 100%;',
					menuStyle: 'min-width: 100%;',
					editable: false,
					data: this._arrFillSrc,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.cmbFillSrc.setValue(this._arrFillSrc[0].value);
				this.cmbFillSrc.on('selected', _.bind(this.onFillSrcSelect, this));

				return this.cmbFillSrc;
			});

			//+ селектбокс выбора узора при заливке узором
			this.buildFillControl(() => {
				const itemWidth = 28,
					itemHeight = 28;
				this.cmbPattern = new Common.UI.ComboDataView({
					itemWidth: itemWidth,
					itemHeight: itemHeight,
					menuMaxHeight: 300,
					enableKeyEvents: true,
					cls: 'combo-pattern',
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big',
					itemTemplate: _.template([
						'<div class="style" id="<%= id %>">',
						'<img src="data:image/gif;base64,R0lGODlhAQABAID/AMDAwAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==" class="combo-pattern-item" ',
						'width="' + itemWidth + '" height="' + itemHeight + '" ',
						'style="background-position: -<%= offsetx %>px -<%= offsety %>px;"/>',
						'</div>'
					].join(''))
				});
				this.cmbPattern.render($('#shape-combo-pattern'));
				this.cmbPattern.openButton.menu.cmpEl.css({
					'min-width': 178,
					'max-width': 178
				});
				this.cmbPattern.on('click', _.bind(this.onPatternSelect, this));
				this.cmbPattern.openButton.menu.on('show:after', function () {
					that.cmbPattern.menuPicker.scroller.update({alwaysVisibleY: true});
				});

				return this.cmbPattern;
			});

			//+ селектбокс выбора изображения при заливке изображением или текстурой
			this.buildFillControl(() => {
				this.btnSelectImage = new Common.UI.Button({
					parentEl: $('#shape-button-replace'),
					cls: 'btn-text-menu-default',
					caption: this.textSelectImage,
					style: "width:100%;",
					menu: new Common.UI.Menu({
						style: 'min-width: 194px;',
						maxHeight: 200,
						items: [
							{caption: this.textFromFile, value: 0},
							{caption: this.textFromUrl, value: 1},
							{caption: this.textFromStorage, value: 2}
						]
					}),
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.btnSelectImage.menu.on('item:click', _.bind(this.onImageSelect, this));
				this.btnSelectImage.menu.items[2].setVisible(this.mode.canRequestInsertImage || this.mode.fileChoiceUrl && this.mode.fileChoiceUrl.indexOf("{documentType}")>-1);

				return this.btnSelectImage;
			});

			//+ растяжение или плитка (селектбокс) при заливке изображением или текстурой
			this.buildFillControl(() => {
				this._arrFillType = [
					{displayValue: this.textStretch, value: Asc.c_oAscFillBlipType.STRETCH},
					{displayValue: this.textTile,    value: Asc.c_oAscFillBlipType.TILE}
				];

				this.cmbFillType = new Common.UI.ComboBox({
					el: $('#shape-combo-fill-type'),
					cls: 'input-group-nr',
					menuStyle: 'min-width: 90px;',
					editable: false,
					data: this._arrFillType,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.cmbFillType.setValue(this._arrFillType[0].value);
				this.cmbFillType.on('selected', _.bind(this.onFillTypeSelect, this));

				return this.cmbFillType;
			});

			//+ селектбокс "Стиль" при заливке градиентом
			this.buildFillControl(() => {
				this._arrGradType = [
					{displayValue: this.textLinear, value: Asc.c_oAscFillGradType.GRAD_LINEAR},
					{displayValue: this.textRadial, value: Asc.c_oAscFillGradType.GRAD_PATH}
				];

				this.cmbGradType = new Common.UI.ComboBox({
					el: $('#shape-combo-grad-type'),
					cls: 'input-group-nr',
					menuStyle: 'min-width: 100%;',
					editable: false,
					data: this._arrGradType,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.cmbGradType.setValue(this._arrGradType[0].value);
				this.cmbGradType.on('selected', _.bind(this.onGradTypeSelectCommon, this, SETTINGS_TYPES.FILL));

				return this.cmbGradType;
			});

			//+ селектбокс "Направление" при заливке градиентом
			this.buildFillControl(() => {
				this.fillConfig.viewDataLinear = [
					{ type:45,  subtype:-1},
					{ type:90,  subtype:4},
					{ type:135, subtype:5},
					{ type:0,   subtype:6, cls: 'item-gradient-separator', selected: true},
					{ type:180, subtype:1},
					{ type:315, subtype:2},
					{ type:270, subtype:3},
					{ type:225, subtype:7}
				];
				_.each(this.fillConfig.viewDataLinear, function(item){
					item.gradientColorsStr = that.fillConfig.gradientColorsStr;
				});

				this.fillConfig.viewDataRadial = [
					{ type:2, subtype:5, gradientColorsStr: this.fillConfig.gradientColorsStr}
				];

				this.fillElements.btnDirection = new Common.UI.Button({
					cls         : 'btn-large-dataview',
					scaling     : false,
					iconCls     : 'item-gradient',
					menu        : new Common.UI.Menu({
						style: 'min-width: 60px;',
						menuAlign: 'tr-br',
						items: [
							{ template: _.template('<div id="id-shape-menu-direction" style="width: 175px; margin: 0 5px;"></div>') }
						]
					}),
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.fillElements.btnDirection.on('render:after', function(btn) {
					that.fillElements.menuDirectionPicker = new Common.UI.DataView({
						el: $('#id-shape-menu-direction'),
						parentMenu: btn.menu,
						restoreHeight: 174,
						allowScrollbar: false,
						store: new Common.UI.DataViewStore(that.fillConfig.viewDataLinear),
						itemTemplate: _.template('<div id="<%= id %>" class="item-gradient" style="background: '
							+'<% if(type!=2) {%>linear-gradient(<%= type + 90 %>deg,<%= gradientColorsStr %>)'
							+' <%} else {%> radial-gradient(<%= gradientColorsStr %>) <%}%>;"></div>')
					});
				});
				this.fillElements.btnDirection.render($('#shape-button-direction'));
				this.fillElements.menuDirectionPicker.on('item:click', _.bind(this.onSelectGradientCommon, this, SETTINGS_TYPES.FILL, this.fillElements.btnDirection));

				return this.fillElements.btnDirection;
			});

			//+ инпут "Угол" при заливке градиентом
			this.buildFillControl(() => {
				this.fillElements.numGradientAngle = new Common.UI.MetricSpinner({
					el: $('#shape-spin-gradient-angle'),
					step: 10,
					width: 60,
					defaultUnit : "°",
					value: '0 °',
					allowDecimal: true,
					maxValue: 359.9,
					minValue: 0,
					disabled: this._locked,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.fillElements.numGradientAngle.on('change', _.bind(this.onGradientAngleChangeCommon, this, SETTINGS_TYPES.FILL));
				this.fillElements.numGradientAngle.on('inputleave', function(){ that.fireEvent('editcomplete', that);});

				return this.fillElements.numGradientAngle;
			});

			//+ слайдер "Точки градиента" при заливке градиентом
			this.buildFillControl(() => {
				this.fillElements.sliderGradient = new Common.UI.MultiSliderGradient({
					el: $('#shape-slider-gradient'),
					width: 192,
					minValue: 0,
					maxValue: 100,
					values: [0, 100]
				});
				this.fillElements.sliderGradient.on('change', _.bind(this.onGradientChangeCommon, this, SETTINGS_TYPES.FILL));
				this.fillElements.sliderGradient.on('changecomplete', _.bind(this.onGradientChangeCompleteCommon, this, SETTINGS_TYPES.FILL));
				this.fillElements.sliderGradient.on('thumbclick', function(cmp, index){
					that.fillConfig.gradColor.currentIdx = index;
					const color = that.fillConfig.gradColor.colors[that.fillConfig.gradColor.currentIdx];
					that.btnGradColor.setColor(color);
					that.colorsGrad.select(color,false);
					const pos = that.fillConfig.gradColor.values[that.fillConfig.gradColor.currentIdx];
					that.fillElements.spnGradPosition.setValue(Common.UI.isRTL() ? that.fillElements.sliderGradient.maxValue - pos : pos, true);
				});
				this.fillElements.sliderGradient.on('thumbdblclick', function(cmp){
					that.btnGradColor.cmpEl.find('button').dropdown('toggle');
				});
				this.fillElements.sliderGradient.on('sortthumbs', function(cmp, recalc_indexes){
					const colors = [];
					let	currentIdx;
					_.each (recalc_indexes, function(recalc_index, index) {
						colors.push(that.fillConfig.gradColor.colors[recalc_index]);
						if (that.fillConfig.gradColor.currentIdx == recalc_index)
							currentIdx = index;
					});
					that.fillConfig.originalFillType = null;
					that.fillConfig.gradColor.colors = colors;
					that.fillConfig.gradColor.currentIdx = currentIdx;
				});
				this.fillElements.sliderGradient.on('addthumb', function(cmp, index, pos){
					that.fillConfig.gradColor.colors[index] = that.fillConfig.gradColor.colors[that.fillConfig.gradColor.currentIdx];
					that.fillConfig.gradColor.currentIdx = index;
					const color = that.fillElements.sliderGradient.addNewThumb(index, pos);
					that.fillConfig.gradColor.colors[that.fillConfig.gradColor.currentIdx] = color;
				});
				this.fillElements.sliderGradient.on('removethumb', function(cmp, index){
					that.fillElements.sliderGradient.removeThumb(index);
					that.fillConfig.gradColor.values.splice(index, 1);
					that.fillElements.sliderGradient.changeGradientStyle();
					if (_.isUndefined(that.fillConfig.gradColor.currentIdx) || that.fillConfig.gradColor.currentIdx >= that.fillConfig.gradColor.colors.length) {
						let newIndex = index > 0 ? index - 1 : index;
						newIndex = (newIndex === 0 && that.fillConfig.gradColor.values.length > 2) ? that.fillConfig.gradColor.values.length - 2 : newIndex;
						that.fillConfig.gradColor.currentIdx = newIndex;
					}
					that.fillElements.sliderGradient.setActiveThumb(that.fillConfig.gradColor.currentIdx);
				});

				return this.fillElements.sliderGradient;
			});

			//+ инпут "Положение" при заливке градиентом
			this.buildFillControl(() => {
				this.fillElements.spnGradPosition = new Common.UI.MetricSpinner({
					el: $('#shape-gradient-position'),
					step: 1,
					width: 60,
					defaultUnit : "%",
					value: '50 %',
					allowDecimal: false,
					maxValue: 100,
					minValue: 0,
					disabled: this._locked,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.fillElements.spnGradPosition.on('change', _.bind(this.onPositionChangeCommon, this, SETTINGS_TYPES.FILL));
				this.fillElements.spnGradPosition.on('inputleave', function(){ that.fireEvent('editcomplete', that);});

				return this.fillElements.spnGradPosition;
			});

			//+ кнопка "Добавить точку градиента" при заливке градиентом
			this.buildFillControl(() => {
				this.btnAddGradientStep = new Common.UI.Button({
					parentEl: $('#shape-gradient-add-step'),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-add-breakpoint',
					disabled: this._locked,
					hint: this.tipAddGradientPoint,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnAddGradientStep.on('click', _.bind(this.onAddGradientStepCommon, this, SETTINGS_TYPES.FILL));

				return this.btnAddGradientStep;
			});

			//+ кнопка "Удалить точку градиента" при заливке градиентом
			this.buildFillControl(() => {
				this.btnRemoveGradientStep = new Common.UI.Button({
					parentEl: $('#shape-gradient-remove-step'),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-remove-breakpoint',
					disabled: this._locked,
					hint: this.tipRemoveGradientPoint,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnRemoveGradientStep.on('click', _.bind(this.onRemoveGradientStepCommon, this, SETTINGS_TYPES.FILL));

				return this.btnRemoveGradientStep;
			});

			//+ непрозрачность заливки фигуры (слайдер)
			this.buildFillControl(() => {
				this.fillElements.sliderTransparency = new Common.UI.SingleSlider({
					el: $('#shape-slider-transparency'),
					width: 75,
					minValue: 0,
					maxValue: 100,
					value: 100
				});
				this.fillElements.sliderTransparency.on('change', _.bind(this.onTransparencyChangeCommon, this, SETTINGS_TYPES.FILL));
				this.fillElements.sliderTransparency.on('changecomplete', _.bind(this.onTransparencyChangeCompleteCommon, this, SETTINGS_TYPES.FILL));

				this.lblTransparencyStart = $(this.el).find('#shape-lbl-transparency-start');
				this.lblTransparencyEnd = $(this.el).find('#shape-lbl-transparency-end');

				return this.fillElements.sliderTransparency;
			});

			//+ непрозрачность заливки фигуры (инпут)
			this.buildFillControl(() => {
				this.fillElements.numTransparency = new Common.UI.MetricSpinner({
					el: $('#shape-spin-transparency'),
					step: 1,
					width: 62,
					value: '100 %',
					defaultUnit : "%",
					maxValue: 100,
					minValue: 0,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.fillElements.numTransparency.on('change', _.bind(this.onNumTransparencyChangeCommon, this, SETTINGS_TYPES.FILL));
				this.fillElements.numTransparency.on('inputleave', function(){ that.fireEvent('editcomplete', that);});

				return this.fillElements.numTransparency;
			});
		},

		//+-
		createDelayedControlsForStroke: function() {
			const that = this;

			// селектбокс выбора типа заливки контура
			this.buildLockedControl(() => {
				this._arrBorderFillSrc = [
					{displayValue: this.textColor,          value: Asc.c_oAscFill.FILL_TYPE_SOLID},
					{displayValue: this.textGradientFill,   value: Asc.c_oAscFill.FILL_TYPE_GRAD},
					{displayValue: this.textNoFill,         value: Asc.c_oAscFill.FILL_TYPE_NOFILL}
				];

				this.cmbBorderFillSrc = new Common.UI.ComboBox({
					el: $('#shape-border-fill-src'),
					cls: 'input-group-nr',
					style: 'width: 100%;',
					menuStyle: 'min-width: 100%;',
					editable: false,
					data: this._arrBorderFillSrc,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.cmbBorderFillSrc.setValue(this._arrBorderFillSrc[0].value);
				this.cmbBorderFillSrc.on('selected', _.bind(this.onBorderFillSrcSelect, this));

				return this.cmbBorderFillSrc;
			});

			//+ селектбокс "Толщина" для контура
			this.buildLockedControl(() => {
				this.cmbBorderSize = new Common.UI.ComboBorderSizeEditable({
					el: $('#shape-combo-border-size'),
					style: "width: 93px;",
					txtNoBorders: this.txtNoBorders,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				})
					.on('selected', _.bind(this.onBorderSizeSelect, this))
					.on('changed:before',_.bind(this.onBorderSizeChanged, this, true))
					.on('changed:after', _.bind(this.onBorderSizeChanged, this, false))
					.on('combo:blur',    _.bind(this.onComboBlur, this, false));
				this.strokeConfig.borderSize = this.defaultBorderSize = this.cmbBorderSize.store.at(2).get('value');
				this.cmbBorderSize.setValue(this.strokeConfig.borderSize);

				return this.cmbBorderSize;
			});

			//+ селектбокс "Тип" для контура
			this.buildLockedControl(() => {
				this.cmbBorderType = new Common.UI.ComboBorderType({
					el: $('#shape-combo-border-type'),
					style: "width: 93px;",
					menuStyle: 'min-width: 93px;',
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				}).on('selected', _.bind(this.onBorderTypeSelect, this))
					.on('combo:blur',    _.bind(this.onComboBlur, this, false));
				this.strokeConfig.borderType = Asc.c_oDashType.solid;
				this.cmbBorderType.setValue(this.strokeConfig.borderType);

				return this.cmbBorderType;
			});

			// shape-border-panel-gradient-fill селектбокс "Стиль" при градиентной заливке контура
			this.buildLockedControl(() => {
				this._arrBorderGradType = [
					{displayValue: this.textLinear, value: Asc.c_oAscFillGradType.GRAD_LINEAR},
					{displayValue: this.textRadial, value: Asc.c_oAscFillGradType.GRAD_PATH}
				];

				this.cmbGradTypeBorder = new Common.UI.ComboBox({
					el: $('#shape-border-combo-grad-type'),
					cls: 'input-group-nr',
					menuStyle: 'min-width: 100%;',
					editable: false,
					data: this._arrBorderGradType,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.cmbGradTypeBorder.setValue(this._arrBorderGradType[0].value);
				this.cmbGradTypeBorder.on('selected', _.bind(this.onGradTypeSelectCommon, this, SETTINGS_TYPES.STROKE));

				return this.cmbGradTypeBorder;
			});

			// shape-border-panel-gradient-fill селектбокс "Направление" при градиентной заливке контура
			this.buildLockedControl(() => {
				this.strokeConfig.viewDataLinear = [
					{ type:45,  subtype:-1},
					{ type:90,  subtype:4},
					{ type:135, subtype:5},
					{ type:0,   subtype:6, cls: 'item-gradient-separator', selected: true},
					{ type:180, subtype:1},
					{ type:315, subtype:2},
					{ type:270, subtype:3},
					{ type:225, subtype:7}
				];
				_.each(this.strokeConfig.viewDataLinear, function(item){
					item.gradientColorsStr = that.strokeConfig.gradientColorsStr;
				});

				this.strokeConfig.viewDataRadial = [
					{ type:2, subtype:5, gradientColorsStr: this.strokeConfig.gradientColorsStr}
				];

				this.strokeElements.btnDirection = new Common.UI.Button({
					cls         : 'btn-large-dataview',
					scaling     : false,
					iconCls     : 'item-gradient',
					menu        : new Common.UI.Menu({
						style: 'min-width: 60px;',
						menuAlign: 'tr-br',
						items: [
							{ template: _.template('<div id="id-shape-menu-direction-border" style="width: 175px; margin: 0 5px;"></div>') }
						]
					}),
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.strokeElements.btnDirection.on('render:after', function(btn) {
					that.strokeElements.menuDirectionPicker = new Common.UI.DataView({
						el: $('#id-shape-menu-direction-border'),
						parentMenu: btn.menu,
						restoreHeight: 174,
						allowScrollbar: false,
						store: new Common.UI.DataViewStore(that.strokeConfig.viewDataLinear),
						itemTemplate: _.template('<div id="<%= id %>" class="item-gradient" style="background: '
							+'<% if(type!=2) {%>linear-gradient(<%= type + 90 %>deg,<%= gradientColorsStr %>)'
							+' <%} else {%> radial-gradient(<%= gradientColorsStr %>) <%}%>;"></div>')
					});
				});
				this.strokeElements.btnDirection.render($('#shape-border-button-direction'));
				this.strokeElements.menuDirectionPicker.on('item:click', _.bind(this.onSelectGradientCommon, this, SETTINGS_TYPES.STROKE, this.strokeElements.btnDirection));

				return this.strokeElements.btnDirection;
			});

			// shape-border-spin-gradient-angle инпут "Угол" при градиентной заливке контура
			this.buildLockedControl(() => {
				this.strokeElements.numGradientAngle = new Common.UI.MetricSpinner({
					el: $('#shape-border-spin-gradient-angle'),
					step: 10,
					width: 65,
					defaultUnit : "°",
					value: '0 °',
					allowDecimal: true,
					maxValue: 359.9,
					minValue: 0,
					disabled: this._locked,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.strokeElements.numGradientAngle.on('change', _.bind(this.onGradientAngleChangeCommon, this, SETTINGS_TYPES.STROKE));
				this.strokeElements.numGradientAngle.on('inputleave', function(){ that.fireEvent('editcomplete', that);});

				return this.strokeElements.numGradientAngle;
			});

			// shape-border-slider-gradient слайдер "Точки градиента" при градиентной заливке контура
			this.buildLockedControl(() => {
				this.strokeElements.sliderGradient = new Common.UI.MultiSliderGradient({
					el: $('#shape-border-slider-gradient'),
					width: 192,
					minValue: 0,
					maxValue: 100,
					values: [0, 100]
				});
				this.strokeElements.sliderGradient.on('change', _.bind(this.onGradientChangeCommon, this, SETTINGS_TYPES.STROKE));
				this.strokeElements.sliderGradient.on('changecomplete', _.bind(this.onGradientChangeCompleteCommon, this, SETTINGS_TYPES.STROKE));
				this.strokeElements.sliderGradient.on('thumbclick', function(cmp, index){
					that.strokeConfig.gradColor.currentIdx = index;
					const color = that.strokeConfig.gradColor.colors[that.strokeConfig.gradColor.currentIdx];
					that.btnGradColorBorder.setColor(color);
					that.colorsGradBorder.select(color, false);
					const pos = that.strokeConfig.gradColor.values[that.strokeConfig.gradColor.currentIdx];
					that.strokeElements.spnGradPosition.setValue(Common.UI.isRTL() ? that.strokeElements.sliderGradient.maxValue - pos : pos, true);
				});
				this.strokeElements.sliderGradient.on('thumbdblclick', function(cmp){
					that.btnGradColorBorder.cmpEl.find('button').dropdown('toggle');
				});
				this.strokeElements.sliderGradient.on('sortthumbs', function(cmp, recalc_indexes){
					const colors = [];
					let	currentIdx;
					_.each (recalc_indexes, function(recalc_index, index) {
						colors.push(that.strokeConfig.gradColor.colors[recalc_index]);
						if (that.strokeConfig.gradColor.currentIdx == recalc_index)
							currentIdx = index;
					});
					that.strokeConfig.originalFillType = null;
					that.strokeConfig.gradColor.colors = colors;
					that.strokeConfig.gradColor.currentIdx = currentIdx;
				});
				this.strokeElements.sliderGradient.on('addthumb', function(cmp, index, pos){
					that.strokeConfig.gradColor.colors[index] = that.strokeConfig.gradColor.colors[that.strokeConfig.gradColor.currentIdx];
					that.strokeConfig.gradColor.currentIdx = index;
					const color = that.strokeElements.sliderGradient.addNewThumb(index, pos);
					that.strokeConfig.gradColor.colors[that.strokeConfig.gradColor.currentIdx] = color;
				});
				this.strokeElements.sliderGradient.on('removethumb', function(cmp, index){
					that.strokeElements.sliderGradient.removeThumb(index);
					that.strokeConfig.gradColor.values.splice(index, 1);
					that.strokeElements.sliderGradient.changeGradientStyle();
					if (_.isUndefined(that.strokeConfig.gradColor.currentIdx) || that.strokeConfig.gradColor.currentIdx >= that.strokeConfig.gradColor.colors.length) {
						let newIndex = index > 0 ? index - 1 : index;
						newIndex = (newIndex === 0 && that.strokeConfig.gradColor.values.length > 2) ? that.strokeConfig.gradColor.values.length - 2 : newIndex;
						that.strokeConfig.gradColor.currentIdx = newIndex;
					}
					that.strokeElements.sliderGradient.setActiveThumb(that.strokeConfig.gradColor.currentIdx);
				});

				return this.strokeElements.sliderGradient;
			});

			// shape-border-gradient-color-btn селектбокс цвета при градиентной заливке контура
			this.buildLockedControl(() => {
				this.btnGradColorBorder = new Common.UI.ColorButton({
					parentEl: $('#shape-border-gradient-color-btn'),
					color: '000000',
					eyeDropper: true,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.colorsGradBorder = this.btnGradColorBorder.getPicker();
				this.btnGradColorBorder.on('color:select', _.bind(this.onColorsGradientSelectCommon, this, SETTINGS_TYPES.STROKE));
				this.btnGradColorBorder.on('eyedropper:start', _.bind(this.onEyedropperStart, this));
				this.btnGradColorBorder.on('eyedropper:end', _.bind(this.onEyedropperEnd, this));

				return this.btnGradColorBorder;
			});

			// shape-border-gradient-position инпут "Положение" при градиентной заливке контура
			this.buildLockedControl(() => {
				this.strokeElements.spnGradPosition = new Common.UI.MetricSpinner({
					el: $('#shape-border-gradient-position'),
					step: 1,
					width: 60,
					defaultUnit : "%",
					value: '50 %',
					allowDecimal: false,
					maxValue: 100,
					minValue: 0,
					disabled: this._locked,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.strokeElements.spnGradPosition.on('change', _.bind(this.onPositionChangeCommon, this, SETTINGS_TYPES.STROKE));
				this.strokeElements.spnGradPosition.on('inputleave', function(){ that.fireEvent('editcomplete', that);});

				return this.strokeElements.spnGradPosition;
			});

			// shape-border-gradient-add-step кнопка "Добавить точку градиента" при градиентной заливке контура
			this.buildLockedControl(() => {
				this.btnAddGradientStepBorder = new Common.UI.Button({
					parentEl: $('#shape-border-gradient-add-step'),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-add-breakpoint',
					disabled: this._locked,
					hint: this.tipAddGradientPoint,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnAddGradientStepBorder.on('click', _.bind(this.onAddGradientStepCommon, this, SETTINGS_TYPES.STROKE));

				return this.btnAddGradientStepBorder;
			});

			// shape-border-gradient-remove-step кнопка "Удалить точку градиента" при градиентной заливке контура
			this.buildLockedControl(() => {
				this.btnRemoveGradientStepBorder = new Common.UI.Button({
					parentEl: $('#shape-border-gradient-remove-step'),
					cls: 'btn-toolbar',
					iconCls: 'toolbar__icon btn-remove-breakpoint',
					disabled: this._locked,
					hint: this.tipRemoveGradientPoint,
					dataHint: '1',
					dataHintDirection: 'bottom'
				});
				this.btnRemoveGradientStepBorder.on('click', _.bind(this.onRemoveGradientStepCommon, this, SETTINGS_TYPES.STROKE));

				return this.btnRemoveGradientStepBorder;
			});

			//+ непрозрачность контура фигуры (слайдер)
			this.buildLockedControl(() => {
				this.strokeElements.sliderTransparency = new Common.UI.SingleSlider({
					el: $('#shape-line-slider-transparency'),
					width: 75,
					minValue: 0,
					maxValue: 100,
					value: 100
				});
				this.strokeElements.sliderTransparency.on('change', _.bind(this.onTransparencyChangeCommon, this, SETTINGS_TYPES.STROKE));
				this.strokeElements.sliderTransparency.on('changecomplete', _.bind(this.onTransparencyChangeCompleteCommon, this, SETTINGS_TYPES.STROKE));/**/

				this.lblLineTransparencyStart = $(this.el).find('#shape-line-lbl-transparency-start');
				this.lblLineTransparencyEnd = $(this.el).find('#shape-line-lbl-transparency-end');

				return this.strokeElements.sliderTransparency;
			});

			//+ непрозрачность контура фигуры (инпут)
			this.buildLockedControl(() => {
				this.strokeElements.numTransparency = new Common.UI.MetricSpinner({
					el: $('#shape-line-spin-transparency'),
					step: 1,
					width: 62,
					value: '100 %',
					defaultUnit : "%",
					maxValue: 100,
					minValue: 0,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.strokeElements.numTransparency.on('change', _.bind(this.onNumTransparencyChangeCommon, this, SETTINGS_TYPES.STROKE));
				this.strokeElements.numTransparency.on('inputleave', function(){ that.fireEvent('editcomplete', that);});

				return this.strokeElements.numTransparency;
			});
		},

		createColorButtons: function() {
			//+ селектбокс цвета при заливке цветом
			this.buildFillControl(() => {
				this.btnBackColor = new Common.UI.ColorButton({
					parentEl: $('#shape-back-color-btn'),
					transparent: true,
					color: 'transparent',
					eyeDropper: true,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.colorsBack = this.btnBackColor.getPicker();
				this.btnBackColor.on('color:select', _.bind(this.onColorsBackSelect, this));
				this.btnBackColor.on('eyedropper:start', _.bind(this.onEyedropperStart, this));
				this.btnBackColor.on('eyedropper:end', _.bind(this.onEyedropperEnd, this));

				return this.btnBackColor;
			});

			//+ селектбокс цвета переднего плана при заливке узором
			this.buildFillControl(() => {
				this.btnFGColor = new Common.UI.ColorButton({
					parentEl: $('#shape-foreground-color-btn'),
					color: '000000',
					eyeDropper: true,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.colorsFG = this.btnFGColor.getPicker();
				this.btnFGColor.on('color:select', _.bind(this.onColorsFGSelect, this));
				this.btnFGColor.on('eyedropper:start', _.bind(this.onEyedropperStart, this));
				this.btnFGColor.on('eyedropper:end', _.bind(this.onEyedropperEnd, this));

				return this.btnFGColor;
			});

			//+ селектбокс цвета фона при заливке узором
			this.buildFillControl(() => {
				this.btnBGColor = new Common.UI.ColorButton({
					parentEl: $('#shape-background-color-btn'),
					color: 'ffffff',
					eyeDropper: true,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.colorsBG = this.btnBGColor.getPicker();
				this.btnBGColor.on('color:select', _.bind(this.onColorsBGSelect, this));
				this.btnBGColor.on('eyedropper:start', _.bind(this.onEyedropperStart, this));
				this.btnBGColor.on('eyedropper:end', _.bind(this.onEyedropperEnd, this));

				return this.btnBGColor;
			});

			//+ селектбокс цвета при заливке градиентом
			this.buildFillControl(() => {
				this.btnGradColor = new Common.UI.ColorButton({
					parentEl: $('#shape-gradient-color-btn'),
					color: '000000',
					eyeDropper: true,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.colorsGrad = this.btnGradColor.getPicker();
				this.btnGradColor.on('color:select', _.bind(this.onColorsGradientSelectCommon, this, SETTINGS_TYPES.FILL));
				this.btnGradColor.on('eyedropper:start', _.bind(this.onEyedropperStart, this));
				this.btnGradColor.on('eyedropper:end', _.bind(this.onEyedropperEnd, this));

				return this.btnGradColor;
			});

			//+ селектбокс цвета при заливке контура цветом
			this.buildLockedControl(() => {
				this.btnBorderColor = new Common.UI.ColorButton({
					parentEl: $('#shape-border-color-btn'),
					color: '000000',
					eyeDropper: true,
					dataHint: '1',
					dataHintDirection: 'bottom',
					dataHintOffset: 'big'
				});
				this.colorsBorder = this.btnBorderColor.getPicker();
				this.btnBorderColor.on('color:select', _.bind(this.onColorsBorderSelect, this));
				this.btnBorderColor.on('eyedropper:start', _.bind(this.onEyedropperStart, this));
				this.btnBorderColor.on('eyedropper:end', _.bind(this.onEyedropperEnd, this));

				return this.btnBorderColor;
			});
		},
	}

	const staticText = {
		txtNoBorders            : 'No Line',
		strStroke               : 'Stroke',
		strColor                : 'Color',
		strSize                 : 'Size',
		strChange               : 'Change Autoshape',
		strFill                 : 'Fill',
		textColor               : 'Color Fill',
		textImageTexture        : 'Picture or Texture',
		textTexture             : 'From Texture',
		textFromUrl             : 'From URL',
		textFromFile            : 'From File',
		textStretch             : 'Stretch',
		textTile                : 'Tile',
		txtCanvas               : 'Canvas',
		txtCarton               : 'Carton',
		txtDarkFabric           : 'Dark Fabric',
		txtGrain                : 'Grain',
		txtGranite              : 'Granite',
		txtGreyPaper            : 'Grey Paper',
		txtKnit                 : 'Knit',
		txtLeather              : 'Leather',
		txtBrownPaper           : 'Brown Paper',
		txtPapyrus              : 'Papyrus',
		txtWood                 : 'Wood',
		textAdvanced            : 'Show advanced settings',
		strTransparency         : 'Opacity',
		textNoFill              : 'No Fill',
		textSelectTexture       : 'Select',
		textGradientFill: 'Gradient Fill',
		textPatternFill: 'Pattern',
		strBackground: 'Background color',
		strForeground: 'Foreground color',
		strPattern: 'Pattern',
		textEmptyPattern: 'No Pattern',
		textLinear: 'Linear',
		textRadial: 'Radial',
		textDirection: 'Direction',
		textStyle: 'Style',
		textGradient: 'Gradient Points',
		textBorderSizeErr: 'The entered value is incorrect.<br>Please enter a value between 0 pt and 1584 pt.',
		strType: 'Type',
		textRotation: 'Rotation',
		textRotate90: 'Rotate 90°',
		textFlip: 'Flip',
		textHint270: 'Rotate 90° Counterclockwise',
		textHint90: 'Rotate 90° Clockwise',
		textHintFlipV: 'Flip Vertically',
		textHintFlipH: 'Flip Horizontally',
		strShadow: 'Show shadow',
		textFromStorage: 'From Storage',
		textSelectImage: 'Select Picture',
		textPosition: 'Position',
		tipAddGradientPoint: 'Add gradient point',
		tipRemoveGradientPoint: 'Remove gradient point',
		textAngle: 'Angle',
		textRecentlyUsed: 'Recently Used'
	}

    PE.Views.ShapeSettings = Backbone.View.extend(_.extend(
		commonMethods, fillMethods, strokeMethods, createControlsMethods, staticText, {
        el: '#id-shape-settings',

        // Compile our stats template
        template: _.template(menuTemplate),

        // Delegated events for creating new items, and clearing completed ones.
        events: {},

        options: {
            alias: 'ShapeSettings'
        },

        initialize: function () {
            this._initSettings = true;
            this._originalProps = null;
            this._noApply = true;
            this._sendUndoPoint = true;
            this._texturearray = null;

            this.txtPt = Common.Utils.Metric.getMetricName(Common.Utils.Metric.c_MetricUnits.pt);
			this.defaultBorderSize = 1;
			this.lockedControls = [];
			this.fillControls = [];
			this.textureNames = [
				this.txtCanvas, this.txtCarton, this.txtDarkFabric, this.txtGrain, this.txtGranite, this.txtGreyPaper,
				this.txtKnit, this.txtLeather, this.txtBrownPaper, this.txtPapyrus, this.txtWood];
            this._locked = false;

			this.fillConfig = {
				// common fields
				AscSettingName: 'asc_CShapeFill',
				AscSettingType: Asc.c_oAscFill.FILL_TYPE_GRAD,
				AscShapeMethodName: 'put_fill',
				color: {Value: 1, Color: 'transparent'},  //+ value=1 - цвет определен - прозрачный или другой, value=0 - цвет не определен, рисуем прозрачным
				sliderChanged: false,
				gradientColorsStr: "#000, #fff",
				typeGradient: 90,
				originalFillType: Asc.c_oAscFill.FILL_TYPE_SOLID,
				gradFillType: Asc.c_oAscFillGradType.GRAD_LINEAR,
				gradColor: { values: [0, 100], colors: ['000000', 'ffffff'], currentIdx: 0},
				gradRadialDirectionIdx: 0,
				gradLinearDirectionType: 0,
				viewDataLinear: [],
				viewDataRadial: [],
				updateSliderId: null,

				// only for fill
				blipFillType: Asc.c_oAscFillBlipType.STRETCH,
				FGColor: {Value: 1, Color: '000000'},  //+ value=1 - цвет определен - прозрачный или другой, value=0 - цвет не определен, рисуем прозрачным
				BGColor: {Value: 1, Color: 'ffffff'},  //+ value=1 - цвет определен - прозрачный или другой, value=0 - цвет не определен, рисуем прозрачным
				patternFillType: 0,
			};

			this.strokeConfig = {
				// common fields
				AscSettingName: 'asc_CStroke',
				AscSettingType: Asc.c_oAscStrokeType.STROKE_GRADIENT,
				AscShapeMethodName: 'put_stroke',
				color: {Value: 1, Color: 'transparent'},  //+ value=1 - цвет определен - прозрачный или другой, value=0 - цвет не определен, рисуем прозрачным
				sliderChanged: false,
				gradientColorsStr: "#000, #fff",
				typeGradient: 90,
				originalFillType: Asc.c_oAscFill.FILL_TYPE_SOLID,
				gradFillType: Asc.c_oAscFillGradType.GRAD_LINEAR,
				gradColor: { values: [0, 100], colors: ['000000', 'ffffff'], currentIdx: 0},
				gradRadialDirectionIdx: 0,
				gradLinearDirectionType: 0,
				viewDataLinear: [], //
				viewDataRadial: [],
				updateSliderId: null,

				// only for stroke
				borderSize: 0,
				borderType: Asc.c_oDashType.solid,
			};

			this.fillElements = {
				menuDirectionPicker: null,
				numGradientAngle: null,
				sliderGradient: null,
				btnDirection: null,
				spnGradPosition: null,
				numTransparency: null,
				sliderTransparency: null,

			};

			this.strokeElements = {
				menuDirectionPicker: null,
				numGradientAngle: null,
				sliderGradient: null,
				btnDirection: null,
				spnGradPosition: null,
				numTransparency: null,
				sliderTransparency: null,
			};

			this._state = {
				Transparency: null,
				FillType: Asc.c_oAscFill.FILL_TYPE_SOLID,
				ShapeColor: 'transparent',
				BlipFillType: Asc.c_oAscFillBlipType.STRETCH,
				StrokeType: Asc.c_oAscStrokeType.STROKE_COLOR,
				StrokeWidth: this._pt2mm(1),
				StrokeColor: '000000',
				FGColor: '000000',
				BGColor: 'ffffff',
				GradColor: '000000',
				GradFillType: Asc.c_oAscFillGradType.GRAD_LINEAR,
				ShadowColor: "transparent",
				ShadowPreset: null,
				DisabledFillPanels: false,
				DisabledControls: false,
				HideShapeOnlySettings: false,
				HideChangeTypeSettings: false,
				HideRotationSettings: false,
				isFromImage: false,
				isFromSmartArtInternal: false
			};

            this.ShadowColor = { Value: 1, Color: "transparent" }; // value=1 - цвет определен - прозрачный или другой, value=0 - цвет не определен, рисуем прозрачным

            this.render();

            this.FillColorContainer = $('#shape-panel-color-fill');
            this.FillImageContainer = $('#shape-panel-image-fill');
            this.FillPatternContainer = $('#shape-panel-pattern-fill');
            this.FillGradientContainer = $('#shape-panel-gradient-fill');
            this.TransparencyContainer = $('#shape-panel-transparent-fill');

			this.BorderFillColorContainer = $('#shape-border-color-btn-wrapper');
			this.BorderSizeContainer = $('#shape-combo-border-size-wrapper');
			this.BorderTypeContainer = $('#shape-combo-border-type-wrapper');
			this.BorderFillGradientContainer = $('#shape-border-panel-gradient-fill');
			this.BorderTransparencyContainer = $('#shape-line-panel-transparent');

            this.ShapeOnlySettings = $('.shape-only');
            this.CanChangeType = $('.change-type');
            this.RotationSettings = $('.shape-rotation');
        },

        render: function () {
			const el = $(this.el);
            el.html(this.template({
                scope: this
            }));
        },

        setApi: function(api) {
            this.api = api;
            if (this.api) {
                this.api.asc_setInterfaceDrawImagePlaceShape('shape-texture-img');
                this.api.asc_registerCallback('asc_onInitStandartTextures', _.bind(this.onInitStandartTextures, this));
            }
            Common.NotificationCenter.on('storage:image-insert', _.bind(this.insertImageFromStorage, this));
            return this;
        },

        setMode: function(mode) {
            this.mode = mode;
        },

        setImageUrl: function(url, token) {
            if (this.fillConfig.blipFillType !== null) {
				const props = new Asc.asc_CShapeProperty();
				const fill = new Asc.asc_CShapeFill();
                fill.put_type(Asc.c_oAscFill.FILL_TYPE_BLIP);
                fill.put_fill( new Asc.asc_CFillBlip());
                fill.get_fill().put_type(this.fillConfig.blipFillType);
                fill.get_fill().put_url(url, token);

                props.put_fill(fill);
                this.api.ShapeApply(props);
            }
        },

        insertImageFromStorage: function(data) {
            if (data && data._urls && data.c=='fill') {
                this.setImageUrl(data._urls[0], data.token);
            }
        },

        openAdvancedSettings: function(e) {
            if (this.linkAdvanced.hasClass('disabled')) return;

            if (this.api && !this._locked){
				const selectedElements = this.api.getSelectedElements();
                if (selectedElements && selectedElements.length>0){
                    let elType, elValue;
                    for (let i = selectedElements.length - 1; i >= 0; i--) {
                        elType = selectedElements[i].get_ObjectType();
                        elValue = selectedElements[i].get_ObjectValue();
                        if (Asc.c_oAscTypeSelectElement.Shape == elType) {
                            (new PE.Views.ShapeSettingsAdvanced(
                                {
                                    shapeProps: elValue,
                                    slideSize: PE.getController('Toolbar').currentPageSize,
                                    handler:  (result, value) => {
                                        if (result == 'ok') {
                                            if (this.api) {
                                                this.api.ShapeApply(value.shapeProps);
                                            }
                                        }
                                        this.fireEvent('editcomplete', this);
                                    }
                            })).show();
                            break;
                        }
                    }
                }
            }
        },
		
		_changeSettingsStroke: function(shapeprops) {
				let stroke = shapeprops.asc_getStroke(),
					borderType,
					update = (this._state.StrokeColor == 'transparent' && this.strokeConfig.color.Color !== 'transparent'); // border color was changed for shape without line and then shape was reselected (or apply other settings)

				const strokeType = stroke ? stroke.asc_getType() : null;

				if (stroke) {
					const transparency = stroke.asc_getTransparent();
					borderType = stroke.asc_getPrstDash();
					if ( Math.abs(this._state.LineTransparency-transparency)>0.001
						|| Math.abs(this.strokeElements.numTransparency.getNumberValue()-transparency)>0.001
						|| (this._state.LineTransparency === null || transparency===null)
						&& (this._state.LineTransparency!==transparency
							|| this.strokeElements.numTransparency.getNumberValue()!==transparency
						)
					) {
						if (transparency !== undefined) {
							this.strokeElements.sliderTransparency.setValue((transparency===null) ? 100 : transparency/255*100, true);
							this.strokeElements.numTransparency.setValue(this.strokeElements.sliderTransparency.getValue(), true);
						}
						this._state.LineTransparency=transparency;
					}
					if ( strokeType === Asc.c_oAscStrokeType.STROKE_COLOR ) {
						const color = stroke.asc_getColor();
						if (color) {
							const hexColor = Common.Utils.ThemeColor.getHexColor(color.asc_getR(), color.asc_getG(), color.asc_getB())
							this.strokeConfig.color = {Value: 1, Color:  hexColor};
							if (color.asc_getType() === Asc.c_oAscColor.COLOR_TYPE_SCHEME) {
								this.strokeConfig.color = {Value: 1, Color: {color: hexColor, effectValue: color.asc_getValue() }};
							}
						}
						else
							this.strokeConfig.color = {Value: 1, Color: 'transparent'};
						this.strokeConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_SOLID;
						this.strokeConfig.gradColor.colors[0] = (this.strokeConfig.color.Color!=='transparent') ? Common.Utils.ThemeColor.colorValue2EffectId(this.strokeConfig.color.Color) : '000000';
						this.strokeConfig.gradColor.colors[this.strokeConfig.gradColor.colors.length-1] = 'ffffff';
					} else if (strokeType === Asc.c_oAscStrokeType.STROKE_GRADIENT) {
						const fill = stroke.get_fill();
						const gradFillType = fill.get_grad_type();  // null - не совпадают у нескольких фигур
						if (this._state.GradFillTypeBorder !== gradFillType || this.strokeConfig.gradFillType !== gradFillType) {
							this.strokeConfig.gradFillType = gradFillType;
							this._state.GradFillTypeBorder = gradFillType;

							if (this.strokeConfig.gradFillType === Asc.c_oAscFillGradType.GRAD_LINEAR
								|| this.strokeConfig.gradFillType === Asc.c_oAscFillGradType.GRAD_PATH)
							{
								this.cmbGradTypeBorder.setValue(this.strokeConfig.gradFillType);
								const rec = this.cmbGradTypeBorder.store.findWhere({value: this.strokeConfig.gradFillType});
								this.onGradTypeSelectCommon(SETTINGS_TYPES.STROKE, this.cmbGradTypeBorder, rec.attributes);
							} else {
								this.cmbGradTypeBorder.setValue('');
								this.strokeElements.btnDirection.setIconCls('');
							}

						}
						if (this.strokeConfig.gradFillType === Asc.c_oAscFillGradType.GRAD_LINEAR ) {
							const value = Math.floor(fill.get_linear_angle()/60000);
							if (Math.abs(this.strokeConfig.gradLinearDirectionType-value)>0.001) {
								this.strokeConfig.gradLinearDirectionType=value;
								const record = this.strokeElements.menuDirectionPicker.store.findWhere({type: value});
								this.strokeElements.menuDirectionPicker.selectRecord(record, true);
								if (record)
									this.strokeConfig.typeGradient = value + 90;
								else
									this.strokeConfig.typeGradient = -1;

								this.strokeElements.numGradientAngle.setValue(value, true);
							}
						} else
							this.strokeElements.numGradientAngle.setValue(0, true);

						const gradColor = this.strokeConfig.gradColor
						let colors = fill.get_colors(),
							positions = fill.get_positions(),
							length = colors ? colors.length : gradColor.colors.length;
						this.strokeElements.sliderGradient.setThumbs(length);

						if (gradColor.colors.length>length) {
							gradColor.colors.splice(length, gradColor.colors.length - length);
							gradColor.values.splice(length, gradColor.colors.length - length);
							gradColor.currentIdx = 0;
						}
						colors && colors.forEach((color, index)=> {
							if (color) {
								const hexColor = Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b())
								if (color.get_type() === Asc.c_oAscColor.COLOR_TYPE_SCHEME) {
									gradColor.colors[index] = {color: hexColor, effectValue: color.get_value()};
									Common.Utils.ThemeColor.colorValue2EffectId(gradColor.colors[index]);
								} else {
									gradColor.colors[index] = hexColor;
								}
							} else
								gradColor.colors[index] = '000000';

							let position = positions[index];
							if (position !== null) {
								position = position / 1000;
								gradColor.values[index] = position;
							}
						});
						const arrGrCollors=[];
						const scale = this.strokeConfig.gradFillType === Asc.c_oAscFillGradType.GRAD_LINEAR ? 1 : 0.7;
						const sliderGradient = this.strokeElements.sliderGradient

						for (let index = 0; index < length; index++) {
							const color = typeof gradColor.colors[index] == "object"
								? gradColor.colors[index].color
								: gradColor.colors[index]
							sliderGradient.setColorValue(Common.Utils.String.format("#{0}",color), index,);
							sliderGradient.setValue(index, gradColor.values[index]);
							arrGrCollors.push(sliderGradient.getColorValue(index) + " " + sliderGradient.getValue(index) * scale + "%",);
						}
						this.btnDirectionRedrawCommon(SETTINGS_TYPES.STROKE, sliderGradient, arrGrCollors.join(', '));

						if (_.isUndefined(gradColor.currentIdx) || gradColor.currentIdx >= gradColor.colors.length) {
							gradColor.currentIdx = 0;
						}
						sliderGradient.setActiveThumb(gradColor.currentIdx);
						const curValue = gradColor.values[gradColor.currentIdx];
						this.strokeElements.spnGradPosition.setValue(
							Common.UI.isRTL() ? this.strokeElements.sliderGradient.maxValue - curValue : curValue
						);
						this.strokeConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_GRAD;
						this.strokeConfig.color = {Value: 1, Color: gradColor.colors[0]};
					} else {
						this.strokeConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_NOFILL;
					}

				} else  { // no stroke
					this.strokeConfig.color = {Value: 0, Color: 'transparent'};
				}

				if (this._state.StrokeFillType !== this.strokeConfig.originalFillType) {
					this.cmbBorderFillSrc.setValue(
						this.strokeConfig.originalFillType === null ? "" : this.strokeConfig.originalFillType,
					);
					this._state.StrokeFillType = this.strokeConfig.originalFillType;
					this.showHideElemBorder(this.strokeConfig.originalFillType);
				}

				const configColor = this.strokeConfig.color.Color
				const type1 = typeof(configColor);
				const type2 = typeof(this._state.StrokeColor);

				if (
					update
					|| (type1 !== type2)
					|| (
						type1 == 'object'
						&& (
							configColor.effectValue!==this._state.StrokeColor.effectValue
							|| this._state.StrokeColor.color.indexOf(configColor.color)<0
						)
					)
					|| (
						type1!='object' &&
						(this._state.StrokeColor.indexOf(configColor)<0 || typeof(this.btnBorderColor.color)=='object')
					)
				)
				{
					this.btnBorderColor.setColor(configColor);
					if ( type1 === 'object' ) {
						let isSelected = false;
						for (let i = 0; i < 10; i++) {
							if (Common.Utils.ThemeColor.ThemeValues[i] === configColor.effectValue) {
								this.colorsBorder.select(configColor, true);
								isSelected = true;
								break;
							}
						}
						if (!isSelected) this.colorsBorder.clearSelection();
					} else
						this.colorsBorder.select(configColor, true);

					this._state.StrokeColor = configColor;
				}

				if (this._state.StrokeType !== strokeType
					|| strokeType === Asc.c_oAscStrokeType.STROKE_COLOR
					|| strokeType === Asc.c_oAscStrokeType.STROKE_GRADIENT)
				{
					this._state.StrokeType = strokeType;
					if ( strokeType === Asc.c_oAscStrokeType.STROKE_COLOR || strokeType === Asc.c_oAscStrokeType.STROKE_GRADIENT) {
						let strokeWidth = stroke.asc_getWidth();
						const checkValue = (Math.abs(this._state.StrokeWidth-strokeWidth)<0.00001) && !((new RegExp(this.txtPt + '\\s*$')).test(this.cmbBorderSize.getRawValue()));
						if (
							Math.abs(this._state.StrokeWidth - strokeWidth) > 0.00001 ||
							checkValue ||
							((this._state.StrokeWidth === null || strokeWidth === null) && this._state.StrokeWidth !== strokeWidth)
						) {
							this._state.StrokeWidth = strokeWidth;

							if (strokeWidth !== null) strokeWidth = this._mm2pt(strokeWidth);
							const _selectedItem =
								strokeWidth === null
									? strokeWidth
									: _.find(this.cmbBorderSize.store.models, (item) => {
										if (strokeWidth < item.attributes.value + 0.0001 && strokeWidth > item.attributes.value - 0.0001) {
											return true;
										}
									});
							if (_selectedItem) this.cmbBorderSize.selectRecord(_selectedItem);
							else {
								this.cmbBorderSize.setValue(strokeWidth !== null ? parseFloat(strokeWidth.toFixed(2)) + " " + this.txtPt : "");
							}
							this.strokeConfig.borderSize = strokeWidth;
						}
					} else if (strokeType === Asc.c_oAscStrokeType.STROKE_NONE) {
						this._state.StrokeWidth = 0;
						this.strokeConfig.borderSize = this.cmbBorderSize.store.at(0).get('value');
						this.cmbBorderSize.setValue(this.strokeConfig.borderSize);
					} else {
						this._state.StrokeWidth = null;
						this.strokeConfig.borderSize = 0;
						this.cmbBorderSize.setValue(null);
					}

				}

				if (this.strokeConfig.borderType !== borderType) {
					this.strokeConfig.borderType = borderType;
					this.cmbBorderType.setValue(borderType);
				}
			},

		ChangeSettings: function(props) {
            if (this._initSettings)
                this.createDelayedElements();

            if (props)
            {
                this._originalProps = props;
                this._noApply = true;
                this._state.isFromImage = !!props.get_FromImage();
                this._state.isFromSmartArtInternal = !!props.get_FromSmartArtInternal();

				const shapeType = props.asc_getType();

                this.disableControls(this._locked==true, props.get_CanFill() !== true);
                this.hideShapeOnlySettings(props.get_FromChart() || !!props.get_FromImage());
                this.hideRotationSettings(props.get_FromChart() || !!props.get_FromImage() || props.get_FromSmartArt());

				const hidechangetype = props.get_FromChart() || props.get_FromSmartArt() || shapeType=='line' || shapeType=='bentConnector2' || shapeType=='bentConnector3'
                    || shapeType=='bentConnector4' || shapeType=='bentConnector5' || shapeType=='curvedConnector2'
                    || shapeType=='curvedConnector3' || shapeType=='curvedConnector4' || shapeType=='curvedConnector5'
                    || shapeType=='straightConnector1';
                this.hideChangeTypeSettings(hidechangetype);
                if (!hidechangetype && this.btnChangeShape.menu.items.length) {
                    this.btnChangeShape.shapePicker.hideTextRect(props.get_FromImage() || this._state.isFromSmartArtInternal);
                }

                // background colors

                let fill = props.get_fill();
				let color = null;
                const fill_type = fill.get_type();
                const transparency = fill.get_transparent();
                if ( Math.abs(this._state.Transparency-transparency)>0.001 || Math.abs(this.fillElements.numTransparency.getNumberValue()-transparency)>0.001 ||
                    (this._state.Transparency===null || transparency===null)&&(this._state.Transparency!==transparency || this.fillElements.numTransparency.getNumberValue()!==transparency)) {

					if (transparency !== undefined) {
						this.fillElements.sliderTransparency.setValue((transparency===null) ? 100 : transparency/255*100, true);
						this.fillElements.numTransparency.setValue(this.fillElements.sliderTransparency.getValue(), true);
					}
                    this._state.Transparency=transparency;
                }

                if (fill === null || fill_type === null)
				{
					// заливка не совпадает у неск. фигур
					this.fillConfig.originalFillType = null;
				} else if (fill_type == Asc.c_oAscFill.FILL_TYPE_NOFILL)
				{
					// заливки нет
					this.fillConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_NOFILL;
				} else if (fill_type == Asc.c_oAscFill.FILL_TYPE_SOLID)
				{
					fill = fill.get_fill();
					color = fill.get_color();
					if (color) {
						if (color.get_type() == Asc.c_oAscColor.COLOR_TYPE_SCHEME) {
							this.fillConfig.color = {
								Value: 1,
								Color: {
									color: Common.Utils.ThemeColor.getHexColor(
										color.get_r(),
										color.get_g(),
										color.get_b(),
									),
									effectValue: color.get_value(),
								},
							};
						} else {
							this.fillConfig.color = {
								Value: 1,
								Color: Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b()),
							};
						}
					} else this.fillConfig.color = { Value: 0, Color: "transparent" };
					this.fillConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_SOLID;
					this.fillConfig.FGColor =
						this.fillConfig.color.Color !== "transparent"
							? {
									Value: 1,
									Color: Common.Utils.ThemeColor.colorValue2EffectId(this.fillConfig.color.Color),
								}
							: { Value: 1, Color: "000000" };
					this.fillConfig.BGColor = { Value: 1, Color: "ffffff" };
					this.fillConfig.gradColor.colors[0] =
						this.fillConfig.color.Color !== "transparent"
							? Common.Utils.ThemeColor.colorValue2EffectId(this.fillConfig.color.Color)
							: "000000";
					this.fillConfig.gradColor.colors[this.fillConfig.gradColor.colors.length - 1] = "ffffff";
				} else if (fill_type == Asc.c_oAscFill.FILL_TYPE_BLIP)
				{
					fill = fill.get_fill();
					this.fillConfig.blipFillType = fill.get_type(); // null - не совпадают у нескольких фигур
					if (this._state.BlipFillType !== this.fillConfig.blipFillType) {
						if (
							this.fillConfig.blipFillType == Asc.c_oAscFillBlipType.STRETCH ||
							this.fillConfig.blipFillType == Asc.c_oAscFillBlipType.TILE
						) {
							this.cmbFillType.setValue(this.fillConfig.blipFillType);
						} else this.cmbFillType.setValue("");
						this._state.BlipFillType = this.fillConfig.blipFillType;
					}
					this.fillConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_BLIP;
				} else if (fill_type == Asc.c_oAscFill.FILL_TYPE_PATT)
				{
					fill = fill.get_fill();
					this.fillConfig.patternFillType = fill.get_pattern_type(); // null - не совпадают у нескольких фигур
					if (this._state.PatternFillType !== this.fillConfig.patternFillType) {
						this.cmbPattern.suspendEvents();
						const rec = this.cmbPattern.menuPicker.store.findWhere({
							type: this.fillConfig.patternFillType,
						});
						this.cmbPattern.menuPicker.selectRecord(rec);
						this.cmbPattern.resumeEvents();
						this._state.PatternFillType = this.fillConfig.patternFillType;
					}

					color = fill.get_color_fg();
					if (color) {
						if (color.get_type() == Asc.c_oAscColor.COLOR_TYPE_SCHEME) {
							this.fillConfig.FGColor = {
								Value: 1,
								Color: {
									color: Common.Utils.ThemeColor.getHexColor(
										color.get_r(),
										color.get_g(),
										color.get_b(),
									),
									effectValue: color.get_value(),
								},
							};
						} else {
							this.fillConfig.FGColor = {
								Value: 1,
								Color: Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b()),
							};
						}
					} else this.fillConfig.FGColor = { Value: 1, Color: "000000" };

					color = fill.get_color_bg();
					if (color) {
						if (color.get_type() == Asc.c_oAscColor.COLOR_TYPE_SCHEME) {
							this.fillConfig.BGColor = {
								Value: 1,
								Color: {
									color: Common.Utils.ThemeColor.getHexColor(
										color.get_r(),
										color.get_g(),
										color.get_b(),
									),
									effectValue: color.get_value(),
								},
							};
						} else {
							this.fillConfig.BGColor = {
								Value: 1,
								Color: Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b()),
							};
						}
					} else this.fillConfig.BGColor = { Value: 1, Color: "ffffff" };

					this.fillConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_PATT;
					this.fillConfig.color = {
						Value: 1,
						Color: Common.Utils.ThemeColor.colorValue2EffectId(this.fillConfig.FGColor.Color),
					};
					this.fillConfig.gradColor.colors[0] = Common.Utils.ThemeColor.colorValue2EffectId(
						this.fillConfig.FGColor.Color,
					);
					this.fillConfig.gradColor.colors[this.fillConfig.gradColor.colors.length - 1] = "ffffff";
				} else if (fill_type === Asc.c_oAscFill.FILL_TYPE_GRAD)
				{
					fill = fill.get_fill();
					const gradFillType = fill.get_grad_type(); // null - не совпадают у нескольких фигур
					if (this._state.GradFillType !== gradFillType || this.fillConfig.gradFillType !== gradFillType) {
						this.fillConfig.gradFillType = gradFillType;
						let rec = undefined;
						if (
							this.fillConfig.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR ||
							this.fillConfig.gradFillType == Asc.c_oAscFillGradType.GRAD_PATH
						) {
							this.cmbGradType.setValue(this.fillConfig.gradFillType);
							rec = this.cmbGradType.store.findWhere({ value: this.fillConfig.gradFillType });
							this.onGradTypeSelectCommon(SETTINGS_TYPES.FILL, this.cmbGradType, rec.attributes);
						} else {
							this.cmbGradType.setValue("");
							this.fillConfig.typeGradient = -1;
						}
						this._state.GradFillType = this.fillConfig.gradFillType;
					}

					if (this.fillConfig.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR) {
						const value = Math.floor(fill.get_linear_angle() / 60000);
						if (Math.abs(this.fillConfig.gradLinearDirectionType - value) > 0.001) {
							this.fillConfig.gradLinearDirectionType = value;
							const record = this.fillElements.menuDirectionPicker.store.findWhere({ type: value });
							this.fillElements.menuDirectionPicker.selectRecord(record, true);
							if (record) this.fillConfig.typeGradient = value + 90;
							else this.fillConfig.typeGradient = -1;
							this.fillElements.numGradientAngle.setValue(value, true);
						}
					} else this.fillElements.numGradientAngle.setValue(0, true);

					const colors = fill.get_colors();
					let	positions = fill.get_positions(),
						length = colors ? colors.length : this.fillConfig.gradColor.colors.length;
					this.fillElements.sliderGradient.setThumbs(length);
					if (this.fillConfig.gradColor.colors.length > length) {
						this.fillConfig.gradColor.colors.splice(
							length,
							this.fillConfig.gradColor.colors.length - length,
						);
						this.fillConfig.gradColor.values.splice(
							length,
							this.fillConfig.gradColor.colors.length - length,
						);
						this.fillConfig.gradColor.currentIdx = 0;
					}
					colors &&
						colors.forEach((color, index) => {
							if (color) {
								const hexColor = Common.Utils.ThemeColor.getHexColor(
									color.get_r(),
									color.get_g(),
									color.get_b(),
								)
								if (color.get_type() === Asc.c_oAscColor.COLOR_TYPE_SCHEME) {
									this.fillConfig.gradColor.colors[index] = {
										color: hexColor,
										effectValue: color.get_value(),
									};
									Common.Utils.ThemeColor.colorValue2EffectId(
										this.fillConfig.gradColor.colors[index],
									);
								} else {
									this.fillConfig.gradColor.colors[index] = hexColor;
								}
							} else this.fillConfig.gradColor.colors[index] = "000000";

							let position = positions[index];
							if (position !== null) {
								position = position / 1000;
								this.fillConfig.gradColor.values[index] = position;
							}
						});

					const arrGrColors = [];
					const scale = this.fillConfig.gradFillType == Asc.c_oAscFillGradType.GRAD_LINEAR ? 1 : 0.7;
					for (let index = 0; index < length; index++) {
						this.fillElements.sliderGradient.setColorValue(
							Common.Utils.String.format(
								"#{0}",
								typeof this.fillConfig.gradColor.colors[index] == "object"
									? this.fillConfig.gradColor.colors[index].color
									: this.fillConfig.gradColor.colors[index],
							),
							index,
						);
						this.fillElements.sliderGradient.setValue(index, this.fillConfig.gradColor.values[index]);
						arrGrColors.push(
							this.fillElements.sliderGradient.getColorValue(index) +
								" " +
								this.fillElements.sliderGradient.getValue(index) * scale +
								"%",
						);
					}
					this.btnDirectionRedrawCommon(
						SETTINGS_TYPES.FILL,
						this.fillElements.sliderGradient,
						arrGrColors.join(", "),
					);

					if (
						_.isUndefined(this.fillConfig.gradColor.currentIdx) ||
						this.fillConfig.gradColor.currentIdx >= this.fillConfig.gradColor.colors.length
					) {
						this.fillConfig.gradColor.currentIdx = 0;
					}
					this.fillElements.sliderGradient.setActiveThumb(this.fillConfig.gradColor.currentIdx);
					const curValue = this.fillConfig.gradColor.values[this.fillConfig.gradColor.currentIdx];
					this.fillElements.spnGradPosition.setValue(
						Common.UI.isRTL() ? this.fillElements.sliderGradient.maxValue - curValue : curValue,
					);
					this.fillConfig.originalFillType = Asc.c_oAscFill.FILL_TYPE_GRAD;
					this.fillConfig.FGColor = { Value: 1, Color: this.fillConfig.gradColor.colors[0] };
					this.fillConfig.BGColor = { Value: 1, Color: "ffffff" };
					this.fillConfig.color = { Value: 1, Color: this.fillConfig.gradColor.colors[0] };
				}

				if (this._state.FillType !== this.fillConfig.originalFillType) {
					this.cmbFillSrc.setValue(
						this.fillConfig.originalFillType === null ? "" : this.fillConfig.originalFillType,
					);
					this._state.FillType = this.fillConfig.originalFillType;
					this.showHideElem(this.fillConfig.originalFillType);
				}

				$(this.btnTexture.el).find(".form-control").prop("innerHTML", this.textSelectTexture);

				let type1 = typeof this.fillConfig.color.Color,
					type2 = typeof this._state.ShapeColor;

				if (
					type1 !== type2 ||
					(type1 == "object" &&
						(this.fillConfig.color.Color.effectValue !== this._state.ShapeColor.effectValue ||
							this._state.ShapeColor.color.indexOf(this.fillConfig.color.Color.color) < 0)) ||
					(type1 != "object" && this._state.ShapeColor.indexOf(this.fillConfig.color.Color) < 0)
				) {
					this.btnBackColor.setColor(this.fillConfig.color.Color);
					if (typeof this.fillConfig.color.Color == "object") {
						let isSelected = false;
						for (let i = 0; i < 10; i++) {
							if (Common.Utils.ThemeColor.ThemeValues[i] == this.fillConfig.color.Color.effectValue) {
								this.colorsBack.select(this.fillConfig.color.Color, true);
								isSelected = true;
								break;
							}
						}
						if (!isSelected) this.colorsBack.clearSelection();
					} else this.colorsBack.select(this.fillConfig.color.Color, true);

					this._state.ShapeColor = this.fillConfig.color.Color;
				}

				this._changeSettingsStroke(props);
                
                // pattern colors
                type1 = typeof(this.fillConfig.FGColor.Color);
                type2 = typeof(this._state.FGColor);

                if ( (type1 !== type2) || (type1=='object' &&
                    (this.fillConfig.FGColor.Color.effectValue!==this._state.FGColor.effectValue || this._state.FGColor.color.indexOf(this.fillConfig.FGColor.Color.color)<0)) ||
                    (type1!='object' && this._state.FGColor.indexOf(this.fillConfig.FGColor.Color)<0 )) {

                    this.btnFGColor.setColor(this.fillConfig.FGColor.Color);
                    if ( typeof(this.fillConfig.FGColor.Color) == 'object' ) {
                        let isSelected = false;
                        for (let i=0; i<10; i++) {
                            if ( Common.Utils.ThemeColor.ThemeValues[i] == this.fillConfig.FGColor.Color.effectValue ) {
                                this.colorsFG.select(this.fillConfig.FGColor.Color,true);
                                isSelected = true;
                                break;
                            }
                        }
                        if (!isSelected) this.colorsFG.clearSelection();
                    } else
                        this.colorsFG.select(this.fillConfig.FGColor.Color,true);

                    this._state.FGColor = this.fillConfig.FGColor.Color;
                }

                type1 = typeof(this.fillConfig.BGColor.Color);
                type2 = typeof(this._state.BGColor);

                if ( (type1 !== type2) || (type1=='object' &&
                    (this.fillConfig.BGColor.Color.effectValue!==this._state.BGColor.effectValue || this._state.BGColor.color.indexOf(this.fillConfig.BGColor.Color.color)<0)) ||
                    (type1!='object' && this._state.BGColor.indexOf(this.fillConfig.BGColor.Color)<0 )) {

                    this.btnBGColor.setColor(this.fillConfig.BGColor.Color);
                    if ( typeof(this.fillConfig.BGColor.Color) == 'object' ) {
                        let isSelected = false;
                        for (let i=0; i<10; i++) {
                            if ( Common.Utils.ThemeColor.ThemeValues[i] == this.fillConfig.BGColor.Color.effectValue ) {
                                this.colorsBG.select(this.fillConfig.BGColor.Color,true);
                                isSelected = true;
                                break;
                            }
                        }
                        if (!isSelected) this.colorsBG.clearSelection();
                    } else
                        this.colorsBG.select(this.fillConfig.BGColor.Color,true);

                    this._state.BGColor = this.fillConfig.BGColor.Color;
                }

                color = this.fillConfig.gradColor.colors[this.fillConfig.gradColor.currentIdx];
                type1 = typeof(color);
                type2 = typeof(this._state.GradColor);

                if ( (type1 !== type2) || (type1=='object' &&
                    (color.effectValue!==this._state.GradColor.effectValue || this._state.GradColor.color.indexOf(color.color)<0)) ||
                    (type1!='object' && this._state.GradColor.indexOf(color)<0 )) {

                    this.btnGradColor.setColor(color);
                    if ( typeof(color) == 'object' ) {
                        let isSelected = false;
                        for (let i= 0; i < 10; i++) {
                            if ( Common.Utils.ThemeColor.ThemeValues[i] == color.effectValue ) {
                                this.colorsGrad.select(color,true);
                                isSelected = true;
                                break;
                            }
                        }
                        if (!isSelected) this.colorsGrad.clearSelection();
                    } else
                        this.colorsGrad.select(color,true);

                    this._state.GradColor = color;
                }

                const { shadowPreset, changedShadowColor, changedStateShadowColor } = this.shadowMenu.onChangeShadow(props.asc_getShadow());
                this.ShadowColor = changedShadowColor;
                if (changedStateShadowColor) {
                    this._state.ShadowColor = changedStateShadowColor;
                }
                this._state.ShadowPreset = shadowPreset;

                this._noApply = false;
            }
        },

        createDelayedElements: function() {
            this._initSettings = false;
            this.createDelayedControls();

            const global_hatch_menu_map = [
                0,1,3,2,4,
                53,5,6,7,8,
                9,10,11,12,13,
                14,15,16,17,18,
                19,20,22,23,24,
                25,27,28,29,30,
                31,32,33,34,35,
                36,37,38,39,40,
                41,42,43,44,45,
                46,49,50,51,52
            ];

            this.patternViewData = [];
            for (let i=0; i<13; i++) {
                for (let j=0; j<4; j++) {
                    const num = i*4+j;
                    this.patternViewData[num] = {offsetx: j*28, offsety: i*28, type: global_hatch_menu_map[num]};
                }
            }
            this.patternViewData.splice(this.patternViewData.length-2, 2);

            for ( let i=0; i<this.patternViewData.length; i++ ) {
                this.patternViewData[i].id = Common.UI.getId();
            }
            this.cmbPattern.menuPicker.store.add(this.patternViewData);
            if (this.cmbPattern.menuPicker.store.length > 0) {
                this.cmbPattern.fillComboView(this.cmbPattern.menuPicker.store.at(0),true);
                this.fillConfig.patternFillType = this.patternViewData[0].type;
            }

            this.onInitStandartTextures();
            this.onApiAutoShapes();
            this.UpdateThemeColors();
        },

        onInitStandartTextures: function(texture) {
            if (texture && texture.length>0){
                this._texturearray = [];
                _.each(texture, (item) =>{
                    this._texturearray.push({
                        imageUrl: item.get_image(),
                        name   : this.textureNames[item.get_id()],
                        type    : item.get_id(),
//                        allowSelected : false,
                        selected: false
                    });
                });
            }

            if (!this._texturearray || this._texturearray.length<1) return;
            if (!this._initSettings && !this.btnTexture) {
                this.btnTexture = new Common.UI.ComboBox({
                    el: $('#shape-combo-fill-texture'),
                    template: _.template([
                        '<div class="input-group combobox combo-dataview-menu input-group-nr dropdown-toggle" tabindex="0" data-toggle="dropdown">',
                            '<div class="form-control text" style="width: 90px;" data-hint="1" data-hint-direction="bottom" data-hint-offset="big">' + this.textSelectTexture + '</div>',
                            '<div style="display: table-cell;"></div>',
                            '<button type="button" class="btn btn-default">',
                                '<span class="caret"></span>',
                            '</button>',
                        '</div>'
                    ].join(''))
                });
                this.textureMenu = new Common.UI.Menu({
                    items: [
                        { template: _.template('<div id="id-shape-menu-texture" style="width: 233px; margin: 0 5px;"></div>') }
                    ]
                });
                this.textureMenu.render($('#shape-combo-fill-texture'));
                this.fillControls.push(this.btnTexture);

                const onShowBefore = (menu) => {
                    const mnuTexturePicker = new Common.UI.DataView({
                        el: $('#id-shape-menu-texture'),
                        restoreHeight: 174,
                        parentMenu: menu,
                        showLast: false,
                        store: new Common.UI.DataViewStore(this._texturearray || []),
                        itemTemplate: _.template('<div class="item-texture"><img src="<%= imageUrl %>" id="<%= id %>"></div>')
                    });
                    mnuTexturePicker.on('item:click', _.bind(this.onSelectTexture, this));
                    menu.off('show:before', onShowBefore);
                };
                this.textureMenu.on('show:before', onShowBefore);
            }
        },

        onSelectTexture: function(picker, view, record){
            this._fromTextureCmb = true;
            this.cmbFillType.setValue(this._arrFillType[1].value);
            this._fromTextureCmb = false;

            if (this.api) {
                const props = new Asc.asc_CShapeProperty();
				const fill = new Asc.asc_CShapeFill();
                fill.put_type(Asc.c_oAscFill.FILL_TYPE_BLIP);
                fill.put_fill( new Asc.asc_CFillBlip());
                fill.get_fill().put_type(Asc.c_oAscFillBlipType.TILE);
                fill.get_fill().put_texture_id(record.get('type'));
                props.put_fill(fill);
                this.api.ShapeApply(props);
            }
            $(this.btnTexture.el).find('.form-control').prop('innerHTML', record.get('name'));
            this.fireEvent('editcomplete', this);
        },

        onApiAutoShapes: function() {
            const onShowBefore = (menu) => {
                this.fillAutoShapes();
                menu.off('show:before', onShowBefore);
            };
            this.btnChangeShape.menu.on('show:before', onShowBefore);
        },

        fillAutoShapes: function() {
            const recents = Common.localStorage.getItem('pe-recent-shapes');

            const menuitem = new Common.UI.MenuItem({
                template: _.template('<div id="id-change-shape-menu" class="menu-insertshape"></div>'),
                });
            this.btnChangeShape.menu.addItem(menuitem);

            this.btnChangeShape.shapePicker = new Common.UI.DataViewShape({
                el: $('#id-change-shape-menu'),
                itemTemplate: _.template('<div class="item-shape" id="<%= id %>"><svg width="20" height="20" class=\"icon\"><use xlink:href=\"#svg-icon-<%= data.shapeType %>\"></use></svg></div>'),
                groups: this.application.getCollection('ShapeGroups'),
                parentMenu: this.btnChangeShape.menu,
                restoreHeight: 652,
                textRecentlyUsed: this.textRecentlyUsed,
                recentShapes: recents ? JSON.parse(recents) : null,
                hideTextRect: this._state.isFromImage || this._state.isFromSmartArtInternal,
                hideLines: true
            });
            this.btnChangeShape.shapePicker.on('item:click', (picker, item, record, e) => {
                if (this.api) {
                    PE.getController('Toolbar').toolbar.cmbInsertShape.updateComboView(record);
                    this.api.ChangeShapeType(record.get('data').shapeType);
                    this.fireEvent('editcomplete', this);
                }
                if (e.type !== 'click')
                    this.btnChangeShape.menu.hide();
            });
        },

        UpdateThemeColors: function() {
            if (this._initSettings) return;
            if (!this.btnBackColor) {
				this.createColorButtons()
            }

            this.colorsBorder.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
            this.colorsBack.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
            this.colorsFG.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
            this.colorsBG.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
            this.colorsGrad.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
			this.colorsGradBorder.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
        },

        onBtnRotateClick: function(btn) {
			const properties = new Asc.asc_CShapeProperty();
            properties.asc_putRotAdd((btn.options.value==1 ? 90 : 270) * 3.14159265358979 / 180);
            this.api.ShapeApply(properties);
            this.fireEvent('editcomplete', this);
        },

        onBtnFlipClick: function(btn) {
			const properties = new Asc.asc_CShapeProperty();
            if (btn.options.value==1)
                properties.asc_putFlipHInvert(true);
            else
                properties.asc_putFlipVInvert(true);
            this.api.ShapeApply(properties);
            this.fireEvent('editcomplete', this);
        },

        _pt2mm: function(value) {
            return (value * 25.4 / 72.0);
        },

        _mm2pt: function(value) {
            return (value * 72.0 / 25.4);
        },

        disableFillPanels: function(disable) {
            if (this._state.DisabledFillPanels!==disable) {
                this._state.DisabledFillPanels = disable;
                _.each(this.fillControls, function(item) {
                    item.setDisabled(disable);
                });
                this.lblTransparencyStart.toggleClass('disabled', disable);
                this.lblTransparencyEnd.toggleClass('disabled', disable);
                this.fillElements.numGradientAngle.setDisabled(disable || this.fillConfig.gradFillType !== Asc.c_oAscFillGradType.GRAD_LINEAR);
            }
        },

        showHideElem: function(value) {
            this.FillColorContainer.toggleClass('settings-hidden', value !== Asc.c_oAscFill.FILL_TYPE_SOLID);
            this.FillImageContainer.toggleClass('settings-hidden', value !== Asc.c_oAscFill.FILL_TYPE_BLIP);
            this.FillPatternContainer.toggleClass('settings-hidden', value !== Asc.c_oAscFill.FILL_TYPE_PATT);
            this.FillGradientContainer.toggleClass('settings-hidden', value !== Asc.c_oAscFill.FILL_TYPE_GRAD);
            this.TransparencyContainer.toggleClass('settings-hidden', (value === Asc.c_oAscFill.FILL_TYPE_NOFILL || value === null));
        },
			
		showHideElemBorder: function(value) {
			this.BorderFillColorContainer.toggleClass('settings-hidden', value !== Asc.c_oAscFill.FILL_TYPE_SOLID);
			this.BorderSizeContainer.toggleClass('settings-hidden', (value === Asc.c_oAscFill.FILL_TYPE_NOFILL || value === null));
			this.BorderTypeContainer.toggleClass('settings-hidden', (value === Asc.c_oAscFill.FILL_TYPE_NOFILL || value === null));
			this.BorderFillGradientContainer.toggleClass('settings-hidden', value !== Asc.c_oAscFill.FILL_TYPE_GRAD);
			this.BorderTransparencyContainer.toggleClass('settings-hidden', (value === Asc.c_oAscFill.FILL_TYPE_NOFILL || value === null));
		},
			
        setLocked: function (locked) {
            this._locked = locked;
        },

        disableControls: function(disable, disableFill) {
            if (this._initSettings) return;
            
            this.disableFillPanels(disable || disableFill);
            if (this._state.DisabledControls!==disable) {
                this._state.DisabledControls = disable;
                _.each(this.lockedControls, function(item) {
                    item.setDisabled(disable);
                });
                this.linkAdvanced.toggleClass('disabled', disable);
                this.lblLineTransparencyStart.toggleClass('disabled', disable);
                this.lblLineTransparencyEnd.toggleClass('disabled', disable);
            }
            this.btnFlipV.setDisabled(disable || this._state.isFromSmartArtInternal);
            this.btnFlipH.setDisabled(disable || this._state.isFromSmartArtInternal);
        },

        hideShapeOnlySettings: function(value) {
            if (this._state.HideShapeOnlySettings !== value) {
                this._state.HideShapeOnlySettings = value;
                this.ShapeOnlySettings.toggleClass('hidden', value==true);
            }
        },

        hideChangeTypeSettings: function(value) {
            if (this._state.HideChangeTypeSettings !== value) {
                this._state.HideChangeTypeSettings = value;
                this.CanChangeType.toggleClass('hidden', value==true);
            }
        },

        hideRotationSettings: function(value) {
            if (this._state.HideRotationSettings !== value) {
                this._state.HideRotationSettings = value;
                this.RotationSettings.toggleClass('hidden', value==true);
            }
        },

        onEyedropperStart: function (btn) {
            this.api.asc_startEyedropper(_.bind(btn.eyedropperEnd, btn));
            this.fireEvent('eyedropper', true);
        },

        onEyedropperEnd: function () {
            this.fireEvent('eyedropper', false);
        },


    }, PE.Views.ShapeSettings || {}));


});
