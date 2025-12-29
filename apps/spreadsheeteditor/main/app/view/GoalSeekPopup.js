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

    SSE.Views.GoalSeekPopup = Common.Views.AdvancedSettingsWindow.extend(
        _.extend(
            {
                options: {
                    contentWidth: 250,
                    height: 240,
                    horizontalSeparator: false,
                    id: "window-goal-seek",
                },

                initialize: function (options) {
                    var me = this;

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
                                      <label class="input-label">${me.cellSetting}</label>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td class="padding-small">
                                      <div id="goal-seek-cell-with-formula" class="input-row"></div>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td>
                                      <label class="input-label">${me.toTheValue}</label>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td class="padding-small">
                                      <div id="goal-seek-expected-result" class="input-row"></div>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td>
                                      <label class="input-label">${me.cellToChange}</label>
                                    </td>
                                  </tr>
                                  <tr>
                                    <td class="padding-small">
                                      <div id="goal-seek-cell-for-change" class="input-row"></div>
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
                        if (result != "ok" || this.isRangeValid()) {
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

                render: function () {
                    Common.Views.AdvancedSettingsWindow.prototype.render.call(this);

                    this.txtFormulaCell = new Common.UI.InputFieldBtn({
                        el: $("#goal-seek-cell-with-formula"),
                        name: "range",
                        style: "width: 100%;",
                        btnHint: this.textSelectData,
                        allowBlank: true,
                        validateOnChange: true,
                    });
                    this.txtFormulaCell.on("button:click", _.bind(this.onSelectData, this, "formula"));

                    this.txtChangeCell = new Common.UI.InputFieldBtn({
                        el: $("#goal-seek-cell-for-change"),
                        name: "range",
                        style: "width: 100%;",
                        btnHint: this.textSelectData,
                        allowBlank: true,
                        validateOnChange: true,
                    });
                    this.txtChangeCell.on("button:click", _.bind(this.onSelectData, this, "change"));

                    this.txtExpectVal = new Common.UI.InputField({
                        el: $("#goal-seek-expected-result"),
                        style: "width: 100%;",
                        maskExp: /[0-9,.\-+eE]/,
                        allowBlank: true,
                        validateOnChange: true,
                    });

                    this.afterRender();
                },

                getFocusedComponents: function () {
                    return [this.txtFormulaCell, this.txtExpectVal, this.txtChangeCell].concat(this.getFooterButtons());
                },

                getDefaultFocusableComponent: function () {
                    if (this._alreadyRendered) return; // focus only at first show
                    this._alreadyRendered = true;
                    return this.txtFormulaCell;
                },

                afterRender: function () {
                    this._setDefaults(this.props);
                },

                _setDefaults: function (props) {
                    this.txtFormulaCell.validation = function (value) {
                        return true;
                    };
                    this.txtChangeCell.validation = function (value) {
                        return true;
                    };
                    this.txtExpectVal.validation = function (value) {
                        const trimmed = $.trim(value);
                        const isNumber = AscCommon.parserHelp.isNumericValue(trimmed);
                        
                        return isNumber || this.txtNotValidNumber;
                    };
                    this.txtFormulaCell.setValue(this.api.asc_getActiveRangeStr(Asc.referenceType.A));
                },

                getSettings: function () {
                    return {
                        formulaCell: this.txtFormulaCell.getValue(),
                        changingCell: this.txtChangeCell.getValue(),
                        expectedValue: this.txtExpectVal.getValue(),
                    };
                },

                isRangeValid: function () {
                    var isvalid = true,
                        txtError = "",
                        value;

                    if (_.isEmpty(this.txtFormulaCell.getValue())) {
                        isvalid = false;
                        txtError = this.txtEmpty;
                    } else {
                        value = this.api.asc_checkDataRange(
                            Asc.c_oAscSelectionDialogType.GoalSeek_Cell,
                            this.txtFormulaCell.getValue(),
                            true,
                        );
                        if (value != Asc.c_oAscError.ID.No) {
                            if (value == Asc.c_oAscError.ID.DataRangeError) {
                                txtError = this.dataRangeErrorText;
                            } else if (value == Asc.c_oAscError.ID.MustSingleCell) {
                                txtError = this.singleCellRequired;
                            } else if (value == Asc.c_oAscError.ID.MustContainFormula) {
                                txtError = this.needFormulaInCell;
                            } else if (value == Asc.c_oAscError.ID.MustFormulaResultNumber) {
                                txtError = this.mustBeNumberFormulaResult;
                            }
                            isvalid = false;
                        }
                    }
                    if (!isvalid) {
                        this.txtFormulaCell.showError([txtError]);
                        this.txtFormulaCell.cmpEl.find("input").focus();
                        return isvalid;
                    }

                    if (_.isEmpty(this.txtExpectVal.getValue())) {
                        isvalid = false;
                        txtError = this.txtEmpty;
                    }
                    if (!isvalid) {
                        this.txtExpectVal.showError([txtError]);
                        this.txtExpectVal.cmpEl.find("input").focus();
                        return isvalid;
                    }

                    if (!AscCommon.parserHelp.isNumericValue($.trim(this.txtExpectVal.getValue()))) {
                        isvalid = false;
                        txtError = this.txtNotValidNumber;
                    }
                    if (!isvalid) {
                        this.txtExpectVal.showError([txtError]);
                        this.txtExpectVal.cmpEl.find("input").focus();
                        return isvalid;
                    }

                    if (_.isEmpty(this.txtChangeCell.getValue())) {
                        isvalid = false;
                        txtError = this.txtEmpty;
                    } else {
                        value = this.api.asc_checkDataRange(
                            Asc.c_oAscSelectionDialogType.GoalSeek_CellForChange,
                            this.txtChangeCell.getValue(),
                            true,
                        );

                        if (value != Asc.c_oAscError.ID.No) {
                            if (value == Asc.c_oAscError.ID.DataRangeError) {
                                txtError = this.dataRangeErrorText;
                            } else if (value == Asc.c_oAscError.ID.MustSingleCell) {
                                txtError = this.singleCellRequired;
                            } else if (value == Asc.c_oAscError.ID.MustContainValue) {
                                txtError = this.needValueInCell;
                            }
                            isvalid = false;
                        }
                    }
                    if (!isvalid) {
                        this.txtChangeCell.showError([txtError]);
                        this.txtChangeCell.cmpEl.find("input").focus();
                        return isvalid;
                    }

                    return isvalid;
                },

                onSelectData: function (type) {
                    var me = this,
                        txtRange = type == "formula" ? me.txtFormulaCell : me.txtChangeCell;

                    if (me.api) {
                        var handlerDlg = function (dlg, result) {
                            if (result == "ok") {
                                var txt = dlg.getSettings();
                                type == "formula" ? (me.dataFormulaCellValid = txt) : (me.dataChangeCellValid = txt);
                                txtRange.setValue(txt);
                                txtRange.checkValidate();
                            }
                        };

                        var win = new SSE.Views.CellRangeDialog({
                            handler: handlerDlg,
                        }).on("close", function () {
                            me.show();
                            _.delay(function () {
                                txtRange.focus();
                            }, 1);
                        });

                        var xy = me.$window.offset();
                        me.hide();
                        win.show(xy.left + 160, xy.top + 125);
                        win.setSettings({
                            api: me.api,
                            range:
                                !_.isEmpty(txtRange.getValue()) && txtRange.checkValidate() == true
                                    ? txtRange.getValue()
                                    : type == "formula"
                                      ? me.dataFormulaCellValid
                                      : me.dataChangeCellValid,
                        });
                    }
                },

                textTitle: 'Goal Seek',
                cellSetting: 'Set cell',
                toTheValue: 'To value',
                cellToChange: 'By changing cell',
                txtEmpty: 'This field is required',
                textSelectData: 'Select data',
                dataRangeErrorText: 'The formula is missing a range',
                txtNotValidNumber: 'Invalid number entered',
                singleCellRequired: 'Reference must be to a single cell',
                needFormulaInCell: 'The cell must contain a formula',
                mustBeNumberFormulaResult: 'Formula in cell must result in a number',
                needValueInCell: 'Cell must contain a value'
            },
            SSE.Views.GoalSeekPopup || {},
        ),
    );
});
