/**
 * ControlElementSettings.js
 * Модальное окно для элементов управления.
 * Содержимое вкладок зависит от типа элемента управления.
 */

define('spreadsheeteditor/main/app/view/ControlElementSettings',[
    'text!spreadsheeteditor/main/app/template/ControlElementSettings.template',
    'common/main/lib/collection/Fonts',
    'common/main/lib/view/AdvancedSettingsWindow',
    'common/main/lib/component/TextDirection',
    'common/main/lib/component/ComboBoxFonts',
], function (contentTemplate) {
    'use strict';

    const ElementType = {
        Button: "Button", // кнопка
        Scroll: "Scroll", //полоса прокрутки
        Spin: "Spin", // счётчик
        Checkbox: "Checkbox", // флажок
        Drop: "Drop", //поле со списком

        // DummyClick: "DummyClick",    // === Spin, в рамках тестирования
        // DummyRotate: "DummyRotate", // === Drop , в рамках тестирования
    };

    SSE.Views.ControlElementSettings = Common.Views.AdvancedSettingsWindow.extend(_.extend({
        options: {
            contentWidth: 350,
            height: 342,
            sizeOriginal: {width: 0, height: 0},
            sizeMax: {width: 55.88, height: 55.88},
            properties: null,
        },

        _getIsSpinOrScroll: function(controlType) {
            return [ElementType.Scroll, ElementType.Spin, ElementType.DummyClick].includes(controlType);
        },

        _getIsDrop: function(controlType) {
            return [ElementType.Drop, ElementType.DummyRotate].includes(controlType);
        },

        _getElementSpecificSettingTabData: function(type) {
            switch (true) {
                case this._getIsSpinOrScroll(type):
                    return [
                        { panelId: 'id-control-element-snap', panelCaption: this.controlElement},
                        { panelId: 'control-element-panel-spin-or-scroll', panelCaption: this.cellConnection},
                    ];
                case this._getIsDrop(type): 
                    return [
                        { panelId: 'id-control-element-snap', panelCaption: this.controlElement},
                        { panelId: 'control-element-panel-drop', panelCaption: this.cellConnection},
                    ];
                case type === ElementType.Checkbox: 
                    return [
                        { panelId: 'id-control-element-snap', panelCaption: this.controlElement},
                        { panelId: 'control-element-panel-checkbox', panelCaption: this.cellConnection},
                        { panelId: 'control-element-font', panelCaption: this.font },
                        { panelId: 'control-element-align', panelCaption: this.alignment },
                    ];
                case type === ElementType.Button:
                    return [
                        { panelId: 'id-control-element-snap', panelCaption: this.controlElement },
                        { panelId: 'control-element-font', panelCaption: this.font },
                        { panelId: 'control-element-align', panelCaption: this.alignment },
                    ];
                default:
                    return [];
            }
        },

        initialize : function(options) {
            const items = this._getElementSpecificSettingTabData(options.data.type);

            _.extend(this.options, {
                title: this.elementFormat,
                items,
                contentTemplate: _.template(contentTemplate)({
                    scope: this
                })
            }, options);


            this.options.handler = function(result, value) {
                const isAllRangeInputsValid = this._isRangeInputValid(this.cellConnectionInput) && this._isRangeInputValid(this.cellsRangeInput);


                if(result === 'ok' && !isAllRangeInputsValid) {
                    return true;
                }

                if(options.handler) {
                    options.handler.call(this, result, value);
                }
            };

            Common.Views.AdvancedSettingsWindow.prototype.initialize.call(this, this.options);

            this._originalProps = this.options.data;
            this.api = this.options.api;

            this._elementType = this._originalProps.type;
            this._isSpinOrScroll = this._getIsSpinOrScroll(this._elementType);
            this._isDrop = this._getIsDrop(this._elementType);
            this._isCheckbox = this._elementType === ElementType.Checkbox;
            this._isScroll = this._elementType === ElementType.Scroll;
            this._isButton = this._elementType === ElementType.Button;

            this.numberOfListLines = this._originalProps.DropLines || 10;
            this.step = this._originalProps.Inc || 1;
            this.stepByPages = this._originalProps.Page || 10;
            this.minValue = this._originalProps.Min ?? 0;
            this.maxValue = this._originalProps.Max || 20;
            this.currentValue = this._originalProps.Val ?? this.minValue;
            this.connectedCell = this._originalProps.subject || this._originalProps.FmlaLink || '';
            this.cellRange = this._originalProps.domain || this._originalProps.FmlaRange || '';
            this.cellAnchorType = this._originalProps.cellAnchorType ?? AscCommon.c_oAscCellAnchorType.cellanchorTwoCell;
            this.checkBoxStateValue = this._originalProps.Checked;

            this.isShadowingEnabled = !this._originalProps.NoThreeD;
            this.TextHAlign = this._originalProps.TextHAlign || 'Center';
            this.TextVAlign = this._originalProps.TextVAlign || 'Center';
            this.textSettings = this._originalProps.TextSettings || {};
            this._changedProps = new Asc.asc_CParagraphProperty();
            this._optionalProps = {};
        },

        renderSnapping: function() {
            // Snapping
            this.radioTwoCell = new Common.UI.RadioBox({
                el: $('#control-element-radio-twocell'),
                name: 'control-element-radio-snap',
                labelText: this.moveAndResizeWithCells,
                value: AscCommon.c_oAscCellAnchorType.cellanchorTwoCell
            });

            this.radioOneCell = new Common.UI.RadioBox({
                el: $('#control-element-radio-onecell'),
                name: 'control-element-radio-snap',
                labelText: this.moveWithCells,
                value: AscCommon.c_oAscCellAnchorType.cellanchorOneCell
            });

            this.radioAbsolute = new Common.UI.RadioBox({
                el: $('#control-element-radio-absolute'),
                name: 'control-element-radio-snap',
                labelText: this.notMoveAndNotResizeWithCells,
                value: AscCommon.c_oAscCellAnchorType.cellanchorAbsolute
            });

            const wrappedOnRadioSnapChange = _.bind(this.onRadioSnapChange, this);

            [this.radioTwoCell, this.radioOneCell, this.radioAbsolute].forEach(function(elem) {
                elem.on('change', wrappedOnRadioSnapChange);
            });
        },

        
        renderCellConnectionInput: function(id) {
            this.cellConnectionInput = new Common.UI.InputFieldBtn({
                el               : $(id),
                name             : 'range',
                style            : 'width: 100%;',
                btnHint          : this.textSelectData,
                allowBlank       : true,
                validateOnChange : true,
                style            : 'width: 150px;',
                value            : this.connectedCell,
            });
            this.cellConnectionInput.on('button:click', _.bind(this.onSelectData, this));
        },

        renderShadowingCheckbox: function(id) {
            this.shadowingCheckbox = new Common.UI.CheckBox({
                el: $(id),
                labelText: this.shadowingCheckboxLabel,
                value: this.isShadowingEnabled
            });

            this.shadowingCheckbox.on('change', _.bind(this.onShadowingCheckboxChange, this))
        },

        renderSteps: function() {
            // Steps (Scroll and Spin)
            this.renderCellConnectionInput('#control-element-steps-cell-selection');
             
            this.inputCurrentValue = new Common.UI.MetricSpinner({
                    el           : $('#control-element-current-value'),
                    step         : this.step,
                    allowDecimal : false,
                    width        : 150,
                    defaultUnit  : '',
                    minValue     : 0,
                    maxValue     : 30000,
                    value        : String(this.currentValue),
            });
            this.inputCurrentValue.on('change', _.bind(this.onCurrentValueChange, this));
 
            this.inputMinValue = new Common.UI.MetricSpinner({
                el           : $('#control-element-min-value'),
                step         : 1,
                allowDecimal : false,
                width        : 150,
                defaultUnit  : '',
                maxValue     : 30000,
                minValue     : 0,
                value        : String(this.minValue),
            });
            this.inputMinValue.on('change', _.bind(this.onMinValueChange, this));

            this.inputMaxValue = new Common.UI.MetricSpinner({
                el          : $('#control-element-max-value'),
                step        : 1,
                allowDecimal: false,
                width       : 150,
                defaultUnit : '',
                minValue    : 1,
                maxValue    : 30000,
                value       : String(this.maxValue),
            });
            this.inputMaxValue.on('change', _.bind(this.onMaxValueChange, this));

            this.inputStep = new Common.UI.MetricSpinner({
                el           : $('#control-element-step'),
                step         : 1,
                allowDecimal : false,
                width        : 150,
                maxValue     : 30000,
                defaultUnit  : '',
                value        : String(this.step),
            });
            this.inputStep.on('change', _.bind(this.onStepChange, this));

            this.stepByPagesInput = new Common.UI.MetricSpinner({
                el          : $('#control-element-step-by-pages'),
                step        : 1,
                allowDecimal: false,
                maxValue     : 30000,
                width       : 150,
                defaultUnit : '',
                value       : String(this.stepByPages),
            });             

            if (this._isScroll) {
                this.stepByPagesInput.on('change', _.bind(this.onStepByPagesChange, this));    
            } else {
                this.stepByPagesInput.setDisabled(true);
                this.stepByPagesInput.setValue('');
                $('#control-element-step-by-pages-label').addClass('disabled');
            }

            this.renderShadowingCheckbox('#control-element-spin-or-scroll-drop-shadowing-checkbox');
        },

        renderCheckBoxSelectionRadio: function() {
            this.radioSelectionUnchecked = new Common.UI.RadioBox({
                el: $('#control-element-radio-checkbox-state-unchecked'),
                name: 'radio-checkbox-state',
                labelText: this.unChecked,
                value: AscCommonExcel.ControlElementCheckboxSelectionOption.Unchecked
            });

            this.radioSelectionChecked = new Common.UI.RadioBox({
                el: $('#control-element-radio-checkbox-state-checked'),
                name: 'radio-checkbox-state',
                labelText: this.checked,
                value: AscCommonExcel.ControlElementCheckboxSelectionOption.Checked
            });

            this.radioSelectionMixed = new Common.UI.RadioBox({
                el: $('#control-element-radio-checkbox-state-mixed'),
                name: 'radio-checkbox-state',
                labelText: this.indeterminate,
                value: AscCommonExcel.ControlElementCheckboxSelectionOption.Mixed
            });

            const wrappedOnRadioSelectionChange = _.bind(this.onRadioSelectionChange, this);

            [this.radioSelectionUnchecked, this.radioSelectionChecked, this.radioSelectionMixed].forEach(function(radioButton) {
                radioButton.on('change', wrappedOnRadioSelectionChange);
            });
       },

        renderDropTab: function() {
            this.renderCellConnectionInput('#control-element-drop-cell-selection');

            this.cellsRangeInput = new Common.UI.InputFieldBtn({
                    el: $('#control-element-drop-cells-range-selection'),
                    name: 'range',
                    btnHint: this.textSelectData,
                    allowBlank: true,
                    style: 'width: 150px;',
                    value: this.cellRange,
                    validateOnChange: true,
            });
            this.cellsRangeInput.on('button:click', _.bind(this.onSelectData, this));

            this.numberOfListLinesInput = new Common.UI.InputField({
                el            : $('#control-element-drop-number-of-list-lines'),
                allowBlank    : true,
                validateOnBlur: false,
                style         : 'width: 150px;',
                value         : String(this.numberOfListLines),
            });
            this.numberOfListLinesInput.on('changed:after', _.bind(this.onNumberOfListLinesChange, this));

            this.renderShadowingCheckbox('#control-element-drop-shadowing-checkbox');
        },

        onStrikeChange: function(field) {
            if (this._changedProps) {
                this._changedProps.asc_putStrikeout(field.getValue() === 'checked');
            }

            if (!this.textSettings.formatting) {
                this.textSettings.formatting = [];
            }

            if (field.getValue() !== 'checked' && Array.isArray(this.textSettings.formatting)) {
                this.textSettings.formatting = this.textSettings.formatting.filter(item => item !== 'CROSSED_OUT');
            }

            if (!this.textSettings.formatting.includes('CROSSED_OUT') && field.getValue() === 'checked') {
                this.textSettings.formatting.push('CROSSED_OUT');
            }

            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);
        },

        onSubChange: function(field) {
            if (this._changedProps) {
                this._changedProps.asc_putSuperscript(field.getValue() === 'checked');
            }
            
            if (field.getValue() === 'checked') {
                this.checkboxSup.setValue(0);
            }

            if (field.getValue() !== 'checked' && Array.isArray(this.textSettings.formatting)) {
                this.textSettings.formatting = this.textSettings.formatting.filter(item => item !== 'SUBSCRIPT');
            }

            if (!this.textSettings.formatting) {
                this.textSettings.formatting = [];
            }

            if (!this.textSettings.formatting.includes('SUBSCRIPT') && field.getValue() === 'checked') {
                this.textSettings.formatting.push('SUBSCRIPT');
            }

            if (this.textSettings.formatting.includes('SUPERSCRIPT')) {
                this.textSettings.formatting = this.textSettings.formatting.filter(item => item !== 'SUPERSCRIPT');
            }

            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);
        },

        onSupChange: function(field) {
            if (this._changedProps) {
                this._changedProps.asc_putSubscript(field.getValue() === 'checked');
            }

            if (field.getValue() === 'checked') {
                this.checkboxSub.setValue(0);
            }

            if (field.getValue() !== 'checked' && Array.isArray(this.textSettings.formatting)) {
                this.textSettings.formatting = this.textSettings.formatting.filter(item => item !== 'SUPERSCRIPT');
            }

            if (!this.textSettings.formatting) {
                this.textSettings.formatting = [];
            }

            if (!this.textSettings.formatting.includes('SUPERSCRIPT') && field.getValue() === 'checked') {
                this.textSettings.formatting.push('SUPERSCRIPT');
            }

            if (this.textSettings.formatting.includes('SUBSCRIPT')) {
                this.textSettings.formatting = this.textSettings.formatting.filter(item => item !== 'SUBSCRIPT');
            }

            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);
        },

        onFontStyleChange: function(field, { value }) {
            this.textSettings.fontStyle = value;
            this._optionalProps = {...this._optionalProps};

            switch (value) {
                case 'BOLD':
                    this._optionalProps.Bold = true;
                    this._optionalProps.Italic = false;
                    break;
                case 'ITALIC':
                    this._optionalProps.Bold = false;
                    this._optionalProps.Italic = true;
                    break;
                case 'BOLD_ITALIC':
                    this._optionalProps.Bold = true;
                    this._optionalProps.Italic = true;
                    break;
                default:
                    this._optionalProps.Bold = false;
                    this._optionalProps.Italic = false;
            }

            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);
        },

        onFontSizeChange: function(field, newValue) {
            this.textSettings.fontSize = newValue.value;
            this._optionalProps = {...this._optionalProps, fontSize: newValue.value };

            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);
        },

        onColorChange: function(btn, color) {
            const nextColor = Common.Utils.ThemeColor.getRgbColor(color);

            this.textColor.menu.items[0].setChecked(false, true);
            this.textColor.menu.items[1].setChecked(false, true);
            this.textSettings.color = _.isString(color) ? `#${color}` : color.color;
            this._optionalProps = {...this._optionalProps, fontColor: new CDocumentColor(nextColor.r, nextColor.g, nextColor.b) };
            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);
        },

        onFontFamilyChanged: function(combo, record) {
            this._optionalProps = {...this._optionalProps, fontFamily: { Name: record.name, Index: record.imgidx }};
            this.textSettings.family = record.name;

            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);
        },

        renderFontTab: function() {
            // this.api.asc_setDrawImagePlaceParagraph('control-element-font-img', this._changedProps, this._optionalProps);

            this.fontStyle = new Common.UI.ComboBox({
                el          : $('#control-element-font-style'),
                style       : 'width: 100px;',
                menuStyle   : 'min-width: 100px;',
                editable    : false,
                cls         : 'input-group-nr',
                data        : [
                    { value: 'NORMAL', displayValue: this.normal },
                    { value: 'ITALIC', displayValue: this.italic },
                    { value: 'BOLD', displayValue: this.bold },
                    { value: 'BOLD_ITALIC', displayValue: this.boldItalic },
                ],
                takeFocusOnClose: true,
            });

            this.fontStyle.setValue(this.textSettings?.fontStyle ?? 'NORMAL');
            this.fontStyle.on('selected', _.bind(this.onFontStyleChange, this));

            this.fontSelect = new Common.UI.ComboBoxFonts({
                el          : $('#control-element-fonts'),
                style       : 'width: 60x;',
                menuStyle   : 'min-width: 60px;',
                store       : new Common.Collections.Fonts(),
                recent      : 0,
                dataHint    : '1',
                dataHintDirection: 'bottom',
                takeFocusOnClose: true,
            });

            this.fontSelect.on('selected', _.bind(this.onFontFamilyChanged, this));
            this.fontSelect.setValue(this.textSettings?.family);

            this.fontSize = new Common.UI.ComboBox({
                el          : $('#control-element-font-size'),
                style       : 'width: 60x;',
                menuStyle   : 'min-width: 60px;',
                data        : [
                    { value: 8, displayValue: "8" },
                    { value: 9, displayValue: "9" },
                    { value: 10, displayValue: "10" },
                    { value: 11, displayValue: "11" },
                    { value: 12, displayValue: "12" },
                    { value: 14, displayValue: "14" },
                    { value: 16, displayValue: "16" },
                    { value: 18, displayValue: "18" },
                    { value: 20, displayValue: "20" },
                    { value: 22, displayValue: "22" },
                    { value: 24, displayValue: "24" },
                    { value: 26, displayValue: "26" },
                    { value: 28, displayValue: "28" },
                    { value: 36, displayValue: "36" },
                    { value: 48, displayValue: "48" },
                    { value: 72, displayValue: "72" },
                    { value: 96, displayValue: "96" }
                ],
                dataHint: '1',
                dataHintDirection: 'bottom'
            });

            this.fontSize.on('selected', _.bind(this.onFontSizeChange, this));
            this.fontSize.setValue(this.textSettings?.fontSize ?? 11);

            this.textColor = new Common.UI.ButtonColored({
                parentEl    : $('#control-element-font-color'),
                cls         : 'btn-toolbar',
                iconCls     : 'toolbar__icon btn-fontcolor',
                menu: true,
                takeFocusOnClose: true,
            });

            this.textColor.setMenu();
            this.colors = this.textColor.getPicker();
            this.textColor.on('color:select', _.bind(this.onColorChange, this));
            this.textColor.setColor((this.textSettings.color ? this.textSettings.color : '#000000').slice(1));

            this.checkboxStrike = new Common.UI.CheckBox({
                el: $('#control-element-stike-checkbox'),
                labelText: this.strike,
            });

            this.checkboxStrike.setValue(Array.isArray(this.textSettings.formatting) && this.textSettings.formatting.includes('CROSSED_OUT'));
            this.checkboxStrike.on('change', _.bind(this.onStrikeChange, this));

            this.checkboxSup = new Common.UI.CheckBox({
                el: $('#control-element-sup-checkbox'),
                labelText: this.superscript,
            });

            this.checkboxSup.setValue(Array.isArray(this.textSettings.formatting) && this.textSettings.formatting.includes('SUPERSCRIPT'));
            this.checkboxSup.on('change', _.bind(this.onSupChange, this));

            this.checkboxSub = new Common.UI.CheckBox({
                el: $('#control-element-sub-checkbox'),
                labelText: this.subscript,
            });

            this.checkboxSub.setValue(Array.isArray(this.textSettings.formatting) && this.textSettings.formatting.includes('SUBSCRIPT'));
            this.checkboxSub.on('change', _.bind(this.onSubChange, this));
        },

        onHorizontalAlignChange: function(field, newValue) {
            this.TextHAlign = newValue.value;
        },

        onVerticalAlignChange: function(field, newValue) {
            this.TextVAlign = newValue.value;
        },

        onTextDirectionChange: function(newValue) {
            this.textSettings.direction = newValue || 'Horizontal';
        },

        renderAlignTab: function() {
            const { TextHAlign, TextVAlign } = this.getSettings();

            this.horizontalAlign = new Common.UI.ComboBox({
                el          : $('#control-element-horizontal-align'),
                style       : 'width: 108px;',
                menuStyle   : 'min-width: 108px;',
                editable    : false,
                cls         : 'input-group-nr',
                data        : [
                    { value: 'Left', displayValue: this.byLeftSide },
                    { value: 'Center', displayValue: this.byCenter },
                    { value: 'Right', displayValue: this.byRightSide },
                    { value: 'Justify', displayValue: this.byJustify },
                    { value: 'Distribution', displayValue: this.byDistribution },
                ],
                takeFocusOnClose: true,
            });

            this.horizontalAlign.setValue(TextHAlign);
            this.horizontalAlign.on('selected', _.bind(this.onHorizontalAlignChange, this));

            this.verticalAlign = new Common.UI.ComboBox({
                el          : $('#control-element-vertical-align'),
                style       : 'width: 108px;',
                menuStyle   : 'min-width: 108px;',
                editable    : false,
                cls         : 'input-group-nr',
                data        : [
                    { value: 'Top', displayValue: this.byTopSide },
                    { value: 'Center', displayValue: this.byCenter },
                    { value: 'Bottom', displayValue: this.byBottomSide },
                    { value: 'Justify', displayValue: this.byJustify },
                    { value: 'Distribution', displayValue: this.byDistribution },
                ],
                takeFocusOnClose: true,
            });

            this.verticalAlign.setValue(TextVAlign);
            this.verticalAlign.on('selected', _.bind(this.onVerticalAlignChange, this));

            this.textDirection = new Common.UI.TextDirection({
                el        : $('#control-element-text-direction'),
            });

            this.textDirection.setValue(this.textSettings.direction);
            this.textDirection.on('change', _.bind(this.onTextDirectionChange, this));
        },

        renderCheckBoxTab: function() {
            this.renderCellConnectionInput('#control-element-checkbox-cell-selection');
            this.renderCheckBoxSelectionRadio();
            this.renderShadowingCheckbox('#control-element-checkbox-shadowing-checkbox');
        },
        renderButtonTab: function() {
            this.renderCellConnectionInput('#control-element-button-cell-selection');
        },

        render: function() {
            Common.Views.AdvancedSettingsWindow.prototype.render.call(this);
            
            this.renderSnapping(); // Snapping

            switch(true) {
                case this._isSpinOrScroll: // + DummyClick  for testing purpose
                    this.renderSteps();  
                    break;
                case this._isDrop: // + DummyRotate for testing purpose
                    this.renderDropTab(); 
                    break;
                case this._isCheckbox:
                    this.renderCheckBoxTab();
                    this.renderFontTab();
                    this.renderAlignTab();
                    break;
                case this._isButton:
                    this.renderButtonTab();
                    this.renderFontTab();
                    this.renderAlignTab();
                default:
                    break;   
            }

            //render end
            this.afterRender();
        },

        getFocusedComponents: function() {
            return [
                this.radioTwoCell, this.radioOneCell, this.radioAbsolute, // 0 tab
                this.cellConnectionInput, // 1 tab -  all, except Button
                this.inputCurrentValue, this.inputMinValue, this.inputMaxValue, this.inputStep,  this.cellConnectionInput, // 1 tab -  Scroll and Spin
                this.cellsRangeInput, this.numberOfListLinesInput,   //1 tab Drop
                this.radioSelectionUnchecked, this.radioSelectionChecked, this.radioSelectionMixed, //1 tab Checkbox
                this.horizontalAlign, this.verticalAlign, //1 tab - Checkbox and Button
                this.fontSelect, this.fontStyle,//1 tab - Checkbox and Button
            ];
        },

        onCategoryClick: function(btn, index) {
            Common.Views.AdvancedSettingsWindow.prototype.onCategoryClick.call(this, btn, index);

            const me = this;
            setTimeout(function(){
                switch (index) {
                    case 1:
                        me.cellConnectionInput.focus();
                        break;
                    case 0:
                    default:
                        me.radioTwoCell.focus();
                        break;    
                }
            }, 10);
        },

        updateThemeColors: function() {
            if (this.colors) {
                this.colors.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());
            }
        },

        afterRender: function() {
            this._setDefaults();
            this._setRangeInputsValidation();
            this.setActiveCategory(0);
            this.updateThemeColors();
        },

        _setAnchorDefaultData: function() {
            this.cellAnchorType = Object.values(AscCommon.c_oAscCellAnchorType).includes(this.cellAnchorType) 
                ? this.cellAnchorType 
                :  AscCommon.c_oAscCellAnchorType.cellanchorTwoCell;

            switch (this.cellAnchorType) {
                case AscCommon.c_oAscCellAnchorType.cellanchorTwoCell:
                    this.radioTwoCell.setValue(true, true);
                    break;
                case AscCommon.c_oAscCellAnchorType.cellanchorOneCell:
                    this.radioOneCell.setValue(true, true);
                    break;
                case AscCommon.c_oAscCellAnchorType.cellanchorAbsolute:
                    this.radioAbsolute.setValue(true, true);
                    break;
            }
        },

        _setListSelectionDefaultData: function() {
            if(!this.radioSelectionUnchecked) {
                return;
            } 
            
            this.checkBoxStateValue = Object.values(AscCommonExcel.ControlElementCheckboxSelectionOption).includes(this.checkBoxStateValue) 
                ? this.checkBoxStateValue 
                : AscCommonExcel.ControlElementCheckboxSelectionOption.Unchecked;

            switch (this.checkBoxStateValue) {
                case AscCommonExcel.ControlElementCheckboxSelectionOption.Unchecked:
                    this.radioSelectionUnchecked.setValue(true, true);
                    break;
                case AscCommonExcel.ControlElementCheckboxSelectionOption.Checked:
                    this.radioSelectionChecked.setValue(true, true);
                    break;
                case AscCommonExcel.ControlElementCheckboxSelectionOption.Mixed:
                    this.radioSelectionMixed.setValue(true, true);
                    break;    
            }
        },

        checkIsCellRangeValid: function(value) {
            if (!value) {
                return true;
            } 

            const isRangeValid = this.api.asc_checkDataRange(Asc.c_oAscSelectionDialogType.Chart, value, false);

            return isRangeValid === Asc.c_oAscError.ID.DataRangeError ? this.textInvalidRange : true;

        },

        _setRangeInputsValidation: function() {
            const wrappedCellRangeChecker = _.bind(this.checkIsCellRangeValid, this);

            this.cellConnectionInput.validation = wrappedCellRangeChecker;
            if (this.cellsRangeInput) {
                this.cellsRangeInput.validation = wrappedCellRangeChecker;
            }
        },

        _setDefaults: function() {
            this._setAnchorDefaultData();

            if (this._isCheckbox) {
                this._setListSelectionDefaultData();
            };
        },

        getSettings: function() {
            //При добавлении новых параметров необходимо также добавить их в modalProps => sdkjs\cell\model\FormControls\Control.js, чтобы получать их в пропсах после сохранения.
            const commonProps = {
                FmlaLink: this.cellConnectionInput.getValue(),
                cellAnchorType: this.cellAnchorType,
                NoThreeD:  !this.isShadowingEnabled
            }

            const additionalProps = this._getElementSpecificProps();

            return Object.assign(commonProps, additionalProps);
        },

        _getElementSpecificProps: function() {    
            const spinOrScrollProps = {
                Inc: this.step,
                Min: this.minValue,
                Max: this.maxValue,
                Val: this.currentValue,
            }

            switch (true) {
                case this._isScroll:
                    spinOrScrollProps.Page =  this.stepByPages;
                    return spinOrScrollProps;   
                case this._isSpinOrScroll:
                    return spinOrScrollProps;                               
                case this._isDrop:
                    return {
                        FmlaRange: this.cellsRangeInput.getValue(),
                        DropLines:  this.numberOfListLines,
                    };
                case this._isCheckbox:
                    return {
                        Checked: this.checkBoxStateValue,
                        TextHAlign: this.TextHAlign,
                        TextVAlign: this.TextVAlign,
                        TextSettings: this.textSettings,
                    };
                case this._isButton:
                    return {
                        TextHAlign: this.TextHAlign,
                        TextVAlign: this.TextVAlign,
                        TextSettings: this.textSettings,
                    };
                default:
                    return {};
            }
        },

        onShadowingCheckboxChange: function(field, newValue) {
            this.isShadowingEnabled = newValue === "checked"
        },

        onRadioSnapChange: function(field, newValue) {
            if (newValue) {
                this.cellAnchorType = field.options.value;
            }
        },

        onRadioSelectionChange: function(field, newValue) {
            if (newValue) {
                this.checkBoxStateValue = field.options.value;
            }
        },

        _getNumber: function(stringValue) {
            const numberValue = Number(stringValue);

            return Number.isNaN(numberValue) ? undefined : numberValue;
        },

        onStepChange: function(field, newValue) {
            const newStep = this._getNumber(newValue);

            if (!newStep) {
                return;
            }

            this.step = newStep;
        },

        onStepByPagesChange: function(field, newValue) {
            const newStepByPages = this._getNumber(newValue);

            if (!newStepByPages) {
                return;
            }

            this.stepByPages = newStepByPages;
        },

        onMinValueChange: function(field, newValue) {
            const newMinValue = this._getNumber(newValue);

            if (!newMinValue) {
                return;
            }

            if(newMinValue > this.maxValue) {
                this.inputMinValue.setValue(String(this.maxValue));
                return;
            }

            this.minValue = newMinValue;

            if(this.minValue > this.currentValue) {
                this.inputCurrentValue.setValue(String(this.minValue));
            }
        },

        onMaxValueChange: function(field, newValue) {
            const newMaxValue = this._getNumber(newValue);

            if (!newMaxValue) {
                return;
            }

            if(newMaxValue < this.minValue) {
                this.inputMaxValue.setValue(String(this.minValue));
                return;
            }

            this.maxValue = newMaxValue;

            if(this.maxValue < this.currentValue) {
                this.inputCurrentValue.setValue(String(this.maxValue));
            } 
        },


        onCurrentValueChange: function(field, newValue) {
            const newCurrentValue = this._getNumber(newValue);

            if (!newCurrentValue) {
                return;
            }

            switch(true) {
                case (newCurrentValue < this.minValue):
                    this.currentValue = this.minValue;
                    this.inputCurrentValue.setValue(String(this.minValue));
                    break;
                case (newCurrentValue > this.maxValue):
                    this.currentValue = this.maxValue;
                    this.inputCurrentValue.setValue(String(this.maxValue));
                    break;
                default:
                    this.currentValue = newCurrentValue;
                    break;       
            }
        },

        onNumberOfListLinesChange: function(field, newValue) {
            const newNumberOfListLines = this._getNumber(newValue);

            if (!newNumberOfListLines) {
                return;
            }

            this.numberOfListLines = newNumberOfListLines;
        },

        _isRangeInputValid: function(input) {
            if(!input) {
                return true; // если инпута нет, то не может быть и ошибки валидации
            }

            return input.checkValidate() === true;
        },

        onSelectData: function(input) {
            const me = this;

            if(!me.api) {
                return;
            }

            const handlerDlg = function(dlg, result) {
                if (result !== 'ok') {
                    return;
                }

                input.setValue(dlg.getSettings());
                input.checkValidate(); 
            };

            const win = new SSE.Views.CellRangeDialog({
                handler: handlerDlg
            });
            win.on('close', function() {
                me.show();
                _.delay(function(){
                input.focus();
                }, 1);
            });

            const xy = me.$window.offset();
            me.hide();
            win.show(xy.left + 160, xy.top + 125);
            const currentValue = input.getValue();
            win.setSettings({
                api     : me.api,
                range   : (!_.isEmpty(currentValue) && me._isRangeInputValid(input)) ? currentValue :  '',
                type    : Asc.c_oAscSelectionDialogType.Chart,
            });
        },       

        minValue: 'Minimal value:',
        maxValue: 'Maximum value:',
        currentValue: 'Current value:',
        step: 'Change step:',
        stepByPages: 'Change step by pages:',
        cellConnection: 'Cell connection:',
        cellRange: 'Create list by cell range:',
        numberOfListLines: 'Number of list lines:',
        checkBoxValue: 'Value',
        textSelectData: 'Select data',
        textInvalidRange: 'Invalid text range',
        shadowingCheckboxLabel: 'Shadowing checkbox label',
        horizontalAlign: 'By horizontal',
        verticalAlign: 'By vertical',
        controlElement: 'Control element',
        font: 'Font',
        alignment: 'Alignment',
        elementFormat: 'Element format',
        moveAndResizeWithCells: 'Move and resize with cells',
        moveWithCells: 'Move and don\'t resize width cells',
        notMoveAndNotResizeWithCells: 'Don\'t move and don\'t resize width cells',
        checked: 'checked',
        unChecked: 'unchecked',
        indeterminate: 'indeterminate',
        normal: 'Normal',
        italic: 'Italic',
        bold: 'Bold',
        boldItalic: 'Bold italic',
        strike: 'Strike out',
        superscript: 'Superscript',
        subscript: 'Subscript',
        byLeftSide: 'By left side',
        byRightSide: 'By right side',
        byCenter: 'By center',
        byJustify: 'By justify',
        byDistribution: 'By distribution',
        byTopSide: 'By top side',
        byBottomSide: 'By bottom side',
        fontStyle: 'Font style',
        fontSize: 'Size',
        fontColor: 'Color',
        example: 'Example',
    }, SSE.Views.ControlElementSettings || {}));
});