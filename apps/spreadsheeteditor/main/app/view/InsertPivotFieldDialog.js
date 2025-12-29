/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */

/**
 *  InsertPivotFieldDialog.js
 */

define([
    'common/main/lib/component/Window',
    'common/main/lib/component/ListView',
], function () { 
    'use strict';

    Common.Views.InsertPivotFieldDialog = Common.UI.Window.extend(_.extend({
        initialize : function(options) {
            const _options = {};
            _.extend(_options,  {
                closable: false,
                header: true,
                title: this.headerText,
                cls: 'insert-pivot-field-dialog',
                footerCls: 'text-center',
                buttons: [Common.UI.WindowDefaultButtons.OK, Common.UI.WindowDefaultButtons.CANCEL],
            }, options);

            this._template = '<div id="insert-pivot-field-dialog-list" style="height: calc(100% - 42px); max-height: 170px; margin-bottom: 10px;"></div>';
            
            _options.tpl = _.template(this._template)(_options);

            this._fieldType = _options.fieldType;
            this._selectedIndex = -1;
            this._pivotTable = _options.pivotTable;
            this._handler = _options.handler;

            Common.UI.Window.prototype.initialize.call(this, _options);
        },

        render: function() {
            Common.UI.Window.prototype.render.call(this);
            
            this._btnOk = this.getFooterButtons().find((item) => {
                return item.$el && item.$el.find(".primary");
            }) || new Common.UI.Button({ el: this.getChild('.dlg-btn.primary') });

            this.getChild('.dlg-btn').on('click', this._onDlgBtnClick.bind(this));
            this._setDisablePrimaryButton();
            this._createDelayedControls();
        },

        _onDlgBtnClick: function(event) {            
            if (this._handler) {
                this._handler(event.currentTarget.attributes['result'].value, this._selectedIndex);
            }
            
            this.close();
        },

        _setDisablePrimaryButton() {
            this._btnOk.setDisabled(this._selectedIndex === -1);
        },

        _createDelayedControls() {
            const rowFields = this._pivotTable.asc_getRowFields() || [];
            const colFields = this._pivotTable.asc_getColumnFields() || [];
            const rowFieldIndexes = rowFields.map((field) => field.asc_getIndex());
            const colFieldIndexes = colFields.map((field) => field.asc_getIndex());
            const fieldList = this._pivotTable.asc_getPivotFields();
            const fieldNameList = this._pivotTable.asc_getCacheFields().map((field) => field.asc_getName());
            const filterIndexes = this._fieldType === 0 ? colFieldIndexes : rowFieldIndexes;

            this._fieldsList = new Common.UI.ListView({
                el: $('#insert-pivot-field-dialog-list'),
                store: new Common.UI.DataViewStore(),
                simpleAddMode: true,
                template: _.template(['<div class="listview inner no-focus"></div>'].join('')),
                itemTemplate: _.template([
                    '<div class="list-item" style="display:inline-block;">',
                        '<div data-index="<%- index %>"><span><%- value %></span></div>',
                    '</div>'
                ].join(''))
            });
            this._fieldsList.on({
                'item:click': this._onFieldSelect.bind(this)
            });

            const models = [];

            fieldList.forEach((_field, index) => {
                if (!filterIndexes.includes(index)) {
                    const name = fieldNameList[index] || '';
                    const model = new Common.UI.DataViewModel({
                        selected        : index === this._selectedIndex,
                        allowSelected   : true,
                        index           : index,
                        value           : name,
                        tip             : name.length > 10 ? name : ''
                    });
                    models.push(model);
                }
            });

            this._fieldsList.store.reset(models);
            this._fieldsList.scroller.update({ minScrollbarLength: this._fieldsList.minScrollbarLength, alwaysVisibleY: true, suppressScrollX: true });
        },

        _onFieldSelect(_listView, _itemView, record) {
            this._selectedIndex = record.get('index');
            this._setDisablePrimaryButton();
        },

        headerText: 'Choose the field containing the detail you want to show',
    }, Common.Views.InsertPivotFieldDialog || {}));
});