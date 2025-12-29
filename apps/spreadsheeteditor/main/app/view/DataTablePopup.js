/*
 * R7-Office
 * Copyright © 2024 JSC "R7" r7-office.ru
 */

define([
  "common/main/lib/util/utils",
  "common/main/lib/component/InputField",
  "common/main/lib/view/AdvancedSettingsWindow",
], function () {
  "use strict";

  const DataTablePopupFieldType = {
    Row: 1,
    Column: 2,
  }

  SSE.Views.DataTablePopup = Common.Views.AdvancedSettingsWindow.extend(
    _.extend(
      {
        options: {
          contentWidth: 250,
          height: 240,
          horizontalSeparator: false,
          id: "window-data-table-popup",
          buttons: ['ok', 'cancel']
        },

        initialize: function (options) {
          const me = this;

          _.extend(
            this.options,
            {
              title: this.textTitle,
              contentStyle: "padding: 0 10px;",
              contentTemplate: _.template(`
                            <div class="settings-panel active">
                              <div class="inner-content">
                                <table cols="1" style="width: 100%;">
                                  <tr>
                                    <td>
                                      <label class="input-label" id="col-cell-input-field-label" for="col-cell-input-field">${me.columnVariableCellLabel}</label>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td class="padding-small">
                                      <div id="data-table-column-variable-cell" class="input-row"></div>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td>
                                      <label class="input-label" id="row-cell-input-field-label" for="row-cell-input-field">${me.rowVariableCellLabel}</label>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td class="padding-small">
                                      <div id="data-table-row-variable-cell" class="input-row"></div>
                                    </td>
                                  </tr>
                                </table>
                              </div>
                            </div>
                            `)({ scope: this }),
            },
            options,
          );

          this.api = options.api;
          this.props = options.props;

          this.options.handler = function (result, value) {
            if (result !== 'ok') {
              return;
            }
            if (result === "ok" && this.isRangeValid()) {
              if (options.handler) {
                options.handler.call(this, result, value);
              }
              return;
            }
            return true;
          };

          this.dataFormulaCellValid = "";
          this.dataChangeCellValid = "";

          Common.Views.AdvancedSettingsWindow.prototype.initialize.call(this, this.options);
        },

        isRangeValid: function () {
          let isValid = true;
          let txtError = "";
          let value;

          if (_.isEmpty(this.rowVariableCellField.getValue())) {
            if (_.isEmpty(this.columnVariableCellField.getValue())) {
              isValid = false;
              txtError = this.txtEmpty;
            }
          } else {
            value = this.api.asc_checkDataRange(
              Asc.c_oAscSelectionDialogType.DataTableDialogType,
              this.rowVariableCellField.getValue(),
              true,
            );
            if (value != Asc.c_oAscError.ID.No) {
              if (value == Asc.c_oAscError.ID.DataRangeError) {
                txtError = this.dataRangeErrorText;
              } else if (value == Asc.c_oAscError.ID.MustSingleCell) {
                txtError = this.singleCellRequired;
              }
              isValid = false;
            }
          }
          if (!isValid) {
            this.rowVariableCellField.showError([txtError]);
            this.rowVariableCellField.cmpEl.find("input").focus();
            return isValid;
          }

          if (_.isEmpty(this.columnVariableCellField.getValue())) {
            if (_.isEmpty(this.rowVariableCellField.getValue())) {
              isValid = false;
              txtError = this.txtEmpty;
            }
          } else {
            value = this.api.asc_checkDataRange(
              Asc.c_oAscSelectionDialogType.DataTableDialogType,
              this.columnVariableCellField.getValue(),
              true,
            );

            if (value != Asc.c_oAscError.ID.No) {
              if (value == Asc.c_oAscError.ID.DataRangeError) {
                txtError = this.dataRangeErrorText;
              } else if (value == Asc.c_oAscError.ID.MustSingleCell) {
                txtError = this.singleCellRequired;
              }
              isValid = false;
            }
          }

            if (this.columnVariableCellField.getValue() === this.rowVariableCellField.getValue()) {
                Common.NotificationCenter.trigger('showerror', Asc.c_oAscError.ID.CellInputReferenceError, Asc.c_oAscError.Level.NoCritical);
                return false;
            }
          
          if (!isValid) {
            this.columnVariableCellField.showError([txtError]);
            this.columnVariableCellField.cmpEl.find("input").focus();
            return isValid;
          }

          return isValid;
        },

        validateRangeField: function (value) {
          const isValid = this.api.asc_checkDataRange(Asc.c_oAscSelectionDialogType.DataTableDialogType, value, false);
          return (isValid == Asc.c_oAscError.ID.DataRangeError) ? this.txtEmpty : true;
        },

        render: function () {
          Common.Views.AdvancedSettingsWindow.prototype.render.call(this);

          this.rowVariableCellField = new Common.UI.InputFieldBtn({
            el: $("#data-table-row-variable-cell"),
            name: "row-cell",
            labelledBy: "row-cell-input-field-label",
            style: "width: 100%;",
            btnHint: this.textSelectData,
            allowBlank: true,
            validateOnChange: true,
          });
          this.rowVariableCellField.on("button:click", this.onSelectData.bind(this, DataTablePopupFieldType.Row));
          this.rowVariableCellField.on("changed:after", (field, value) => {
            this.dataFormulaCellValid = value;
          });
          this.rowVariableCellField.validation = this.validateRangeField.bind(this);

          this.columnVariableCellField = new Common.UI.InputFieldBtn({
            el: $("#data-table-column-variable-cell"),
            name: "col-cell",
            labelledBy: "col-cell-input-field-label",
            style: "width: 100%;",
            btnHint: this.textSelectData,
            allowBlank: true,
            validateOnChange: true,
          });
          this.columnVariableCellField.on("button:click", this.onSelectData.bind(this, DataTablePopupFieldType.Column));
          this.columnVariableCellField.on("changed:after", (field, value) => {
              this.dataChangeCellValid = value;
          });
          this.columnVariableCellField.validation = this.validateRangeField.bind(this);
        },
        onSelectData: function (type) {
          const me = this,
            rangeInputField = type == DataTablePopupFieldType.Row ? me.rowVariableCellField : me.columnVariableCellField;

          if (me.api) {
            const handlerDlg = function (dlg, result) {
              if (result == "ok") {
                const txt = dlg.getSettings();
                type == DataTablePopupFieldType.Row ? (me.dataFormulaCellValid = txt) : (me.dataChangeCellValid = txt);
                rangeInputField.setValue(txt);
                rangeInputField.checkValidate();
              }
            };

            const cellRangeDialogWindow = new SSE.Views.CellRangeDialog({
              handler: handlerDlg,
            }).on("close", function () {
              me.show();
              _.delay(function () {
                rangeInputField.focus();
              }, 1);
            });

            const xy = me.$window.offset();
            me.hide();
            cellRangeDialogWindow.show(xy.left + 160, xy.top + 125);
            cellRangeDialogWindow.setSettings({
              api: me.api,
              range:
                !_.isEmpty(rangeInputField.getValue()) && rangeInputField.checkValidate() == true
                  ? rangeInputField.getValue()
                  : type == DataTablePopupFieldType.Row
                    ? me.dataFormulaCellValid
                    : me.dataChangeCellValid,
              type    : Asc.c_oAscSelectionDialogType.DataTableDialogType,
            });
          }
        },

        textTitle: 'Data Table',
        rowVariableCellLabel: 'Row cell',
        columnVariableCellLabel: 'Column cell',
        txtEmpty: 'This field is required',
        textSelectData: 'Select data',
        dataRangeErrorText: 'Range could be only on the same sheet',
        singleCellRequired: 'Reference must be to a single cell',
      },
      SSE.Views.DataTablePopup || {},
    ),
  );
});