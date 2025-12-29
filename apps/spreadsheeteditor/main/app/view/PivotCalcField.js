/*
 * R7-Office
 * Copyright © 2024 JSC "R7" r7-office.ru
 */

// @ts-check
define(['common/main/lib/component/Window'], function () {
    'use strict';

    let defaultFormula = '=0';

    /**
     * @param {string} msg
     * @return {string}
     */
    function translate(msg) {
        return Common.Locale.translate(msg);
    }

    /** @typedef {import('../../../../../../sdkjs/cell/model/PivotTables').CT_pivotTableDefinition} CT_pivotTableDefinition */
    /** @typedef {{ displayValue: string; value: number; }} ComboItem */
    /** @typedef {{ id: string; value: number; }} ListItem */
    /** @typedef {{ attributes: { value: string; } }} StoreRec */

    /**
     * @param {CT_pivotTableDefinition} pivot
     * @param {string} fieldName
     * @returns {{calcFields: ComboItem[]; newFieldIndex: number; allFields: ListItem[]}}
     */
    function getData(pivot, fieldName) {
        /** @type {ComboItem[]} */
        let calcFields = [];
        /** @type {ListItem[]} */
        let allFields = [];
        let fields = pivot.asc_getCacheFields() || [];
        let newFieldIndex = 1;

        for (let i = 0; i < fields.length; i++) {
            allFields.push({ id: `pcf-field-${i}`, value: pivot.getPivotFieldName(i) });

            if (!fields[i].asc_getFormula()) continue;

            /** @type {string} */
            let name = pivot.getPivotFieldName(i).toString();
            let match = name.match(new RegExp(`${fieldName}(\\d+)`));
            if (match && Number(match[1]) === newFieldIndex) {
                newFieldIndex++;
            }
            calcFields.push({ displayValue: name, value: i });
        }
        return { calcFields, newFieldIndex, allFields };
    }

    function PivotCalcField() {}

    PivotCalcField.prototype.initialize = function (params) {
        this.isAdd = true;
        this.pivot = params.pivot;
        this.handler = params.handler;
        this.defaultFieldName = translate('Field');

        var template = `
            <div class="flex-col col-spacing2x">
                <div class="flex-col col-spacing">
                    <label>
                        <span class="bold">${translate('Name')}</span>
                        <div id="pcf-name" class="input-row"></div>
                    </label>
                    <label>
                        <span class="bold">${translate('Formula')}</span>
                        <div id="pcf-formula" class="input-row"></div>
                    </label>
                    <div class="flex-row row-spacing">
                        <button id="pcf-add" type="button" class="btn btn-text-default btn-fit">${translate('Add')}</button>
                        <button id="pcf-delete" type="button" class="btn btn-text-default btn-fit">${translate('Delete')}</button>
                    </div>
                </div>
                <div class="separator horizontal" style="width: 100%;"></div>
                <div class="flex-col col-spacing">
                    <label>
                        <span class="bold">${translate('Fields')}</span>
                        <div id="pcf-fields" class="range-tableview input-group-nr" style="height: 100px;"></div>
                    </label>
                    <button id="pcf-insert-field" type="button" class="btn btn-text-default btn-fit">${translate('Insert Field')}</button>
                </div>
            </div>
        `;

        var options = {
            width: 300,
            header: true,
            title: translate('Insert Calculated Field'),
            cls: 'modal-dlg',
            buttons: ['ok', 'close']
        };
        options.tpl = _.template(template)(options);
        Common.UI.Window.prototype.initialize.call(this, options);
    };

    PivotCalcField.prototype.render = function () {
        Common.UI.Window.prototype.render.call(this);

        this.comboName = new Common.UI.ComboBox({
            el: this.find('#pcf-name'),
            cls: 'input-group-nr',
            menuStyle: 'min-width: 90px;',
            editable: true,
            data: [],
            scrollAlwaysVisible: true,
            takeFocusOnClose: true
        });
        this.comboName.on('selected', this.onNameSelected.bind(this));
        this.comboName.on('changing', this.onNameChanged.bind(this));

        this.inputFormula = new Common.UI.InputField({
            el: this.find('#pcf-formula'),
            style: 'width: 100%;',
            maxLength: 255
        });
        this.inputFormula.setValue(defaultFormula);

        this.listFields = new Common.UI.ListView({
            el: this.find('#pcf-fields'),
            cls: 'dbl-clickable',
            simpleAddMode: true,
            tabindex: 1
        });
        this.listFields.on('item:dblclick', this.onFieldDblClick.bind(this));
        this.listFields.on('entervalue', this.onFieldEnter.bind(this));

        this.btnAddModify = new Common.UI.Button({ el: this.find('#pcf-add') });
        this.btnAddModify.on('click', this.onAddOrModify.bind(this));

        this.btnDelete = new Common.UI.Button({ el: this.find('#pcf-delete') });
        this.btnDelete.on('click', this.onDelete.bind(this));

        this.btnInsertField = new Common.UI.Button({ el: this.find('#pcf-insert-field') });
        this.btnInsertField.on('click', this.onInsert.bind(this));

        this.find('.dlg-btn').on('click', this.onDlgBtnClick.bind(this));

        this.setAddMode(true);
        this.refresh(true);
    };

    /**
     * @param {boolean} [setComboValue]
     */
    PivotCalcField.prototype.refresh = function (setComboValue) {
        const data = getData(this.pivot, this.defaultFieldName);

        this.comboName.store.reset(data.calcFields);
        if (setComboValue) {
            this.comboName.setValue(`${this.defaultFieldName}${data.newFieldIndex}`);
        }

        /** @type {StoreRec | undefined} */
        const selectedRec = this.listFields.getSelectedRec();

        const allFields = data.allFields.map(item => {
            return Object.assign({}, item, {
                value: Common.Utils.String.htmlEncode(item.value),
            });
        });
        this.listFields.store.reset(allFields);

        const rec = selectedRec && this.listFields.store.findWhere({ value: selectedRec.attributes.value });
        if (rec) {
            this.listFields.selectRecord(rec);
        } else {
            this.listFields.selectByIndex(0, true);
        }

        this.btnInsertField.setDisabled(this.listFields.store.length === 0);
    };

    /**
     * @param {*} _comp
     * @param {ComboItem} rec
     * @param {*} _event
     */
    PivotCalcField.prototype.onNameSelected = function (_comp, rec, _event) {
        this.setAddMode(false);
        let index = this.pivot.asc_getPivotFieldIndexByName(rec.displayValue);
        if (index === -1) return;

        let cacheField = this.pivot.asc_getCacheFields()[index];
        var formula = `=${this.pivot.asc_localizeCalcFieldFormula(cacheField.asc_getFormula())}`;
        this.inputFormula.setValue(formula);
    };

    /**
     * @param {*} _comp
     * @param {string} rec
     * @param {*} _event
     */
    PivotCalcField.prototype.onNameChanged = function (_comp, rec, _event) {
        let index = this.pivot.asc_getPivotFieldIndexByName(rec);
        this.setAddMode(index === -1);
    };

    /**
     * @param {boolean} isAdd
     */
    PivotCalcField.prototype.setAddMode = function (isAdd) {
        this.isAdd = isAdd;
        this.btnAddModify.setCaption(isAdd ? translate('Add') : translate('Modify'));
        this.btnDelete.setDisabled(isAdd);
    };

    /**
     * @param {string | { currentTarget: {attributes: { result: { value:string } } } }} event
     */
    PivotCalcField.prototype.onDlgBtnClick = function (event) {
        this.handler(typeof event === 'string' ? event : event.currentTarget.attributes.result.value);
        this.close();
    };

    PivotCalcField.prototype.onPrimary = function () {
        this.onDlgBtnClick('ok');
        let preventDefault = false;
        return preventDefault;
    };

    /**
     * @param {string} value
     */
    PivotCalcField.prototype.insertField = function (value) {
        if (value.match(/\s/g)) {
            value = `'${value.replace(/'/g, "''")}'`;
        }
        let input = this.find('#pcf-formula input')[0];
        let start = input.selectionStart;
        let end = input.selectionEnd;
        /** @type {string} */
        let inputValue = this.inputFormula.getValue();
        if (inputValue === defaultFormula) {
            start = 1;
            end = defaultFormula.length;
        } else {
            if (start != undefined) {
                let char = inputValue.slice(start - 1, start);
                if (char.length && !char.match(/\s/)) {
                    value = ` ${value}`;
                }
            }
            if (end != undefined) {
                let char = inputValue.slice(end, end + 1);
                if (char.length && !char.match(/\s/)) {
                    value = `${value} `;
                }
            }
        }
        input.focus();
        input.setRangeText(value, start, end, 'end');
    };

    /**
     * @param {*} _comp
     * @param {{ model: { attributes: { value: string; } } }} rec
     * @param {*} _event
     */
    PivotCalcField.prototype.onFieldDblClick = function (_comp, rec, _event) {
        this.insertField(rec.model.attributes.value);
    };

    /**
     * @param {*} _comp
     * @param {StoreRec} rec
     * @param {*} _event
     */
    PivotCalcField.prototype.onFieldEnter = function (_comp, rec, _event) {
        this.insertField(rec.attributes.value);
    };

    PivotCalcField.prototype.onAddOrModify = function () {
        /** @type {string} */
        let name = this.comboName.getRawValue() || '';
        /** @type {string} */
        let formula = this.inputFormula.getValue();
        formula = formula.trim().replace(/^=/, '');
        formula = this.pivot.asc_localizeCalcFieldFormula(formula, true);

        if (this.isAdd) {
            if (this.pivot.asc_addCalcField(name, formula)) {
                this.setAddMode(false);
                this.refresh();
            }
        } else {
            this.pivot.asc_setCalcFieldFormula(name, formula);
        }
    };

    PivotCalcField.prototype.onDelete = function () {
        /** @type {string} */
        let name = this.comboName.getRawValue();
        if (!name) return;

        this.pivot.asc_removeCalcField(name);
        this.setAddMode(true);
        this.refresh();
    };

    PivotCalcField.prototype.onInsert = function () {
        /** @type {StoreRec} */
        let rec = this.listFields.getSelectedRec();
        if (!rec) return;

        this.insertField(rec.attributes.value);
    };

    SSE.Views.PivotCalcField = Common.UI.Window.extend(new PivotCalcField());
});
