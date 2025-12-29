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
define([
    'core',
    'presentationeditor/main/app/view/FileMenuPanels'
], function () {
    'use strict';

    PE.Controllers.Print = Backbone.Controller.extend(_.extend({
        views: [
            'PrintWithPreview'
        ],

        initialize: function() {
            this.adjPrintParams = new Asc.asc_CAdjustPrint();

            this._state = {};
            this._paperSize = undefined;
            this._navigationPreview = {
                pageCount: false,
                allPageCount: 0,
                currentPage: 0,
                currentPreviewPage: 0
            };

            this._isPreviewVisible = false;

            this.addListeners({
                'PrintWithPreview': {
                    'show': _.bind(this.onShowMainSettingsPrint, this),
                    'render:after': _.bind(this.onAfterRender, this)
                }
            });
        },

        onLaunch: function() {
            this.printSettings = this.createView('PrintWithPreview');
        },

        onAfterRender: function(view) {
            var me = this;
            // R7 [
            this.printSettings.on('print', this.onBtnPrint.bind(this)),
            // R7 ]
            this.printSettings.menu.on('menu:hide', _.bind(this.onHidePrintMenu, this));
            // R7 [
            this.printSettings.btnPrintProp.on('click', _.bind(this.onBtnPrintProp, this));
            // R7 ]
            this.printSettings.btnPrint.on('click', _.bind(this.onBtnPrint, this, true));
            this.printSettings.btnPrintPdf.on('click', _.bind(this.onBtnPrint, this, false));
            this.printSettings.btnPrevPage.on('click', _.bind(this.onChangePreviewPage, this, false));
            this.printSettings.btnNextPage.on('click', _.bind(this.onChangePreviewPage, this, true));
            this.printSettings.txtNumberPage.on({
                'keypress:after':  _.bind(this.onKeypressPageNumber, this),
                'keyup:after': _.bind(this.onKeyupPageNumber, this)
            });
            this.printSettings.txtNumberPage.cmpEl.find('input').on('blur', _.bind(this.onBlurPageNumber, this));
            this.printSettings.cmbRange.on('selected', _.bind(this.comboRangeChange, this));
            this.printSettings.inputPages.on('changing', _.bind(this.inputPagesChanging, this));
            this.printSettings.inputPages.validation = function(value) {
                if (!_.isEmpty(value) && /[0-9,\-]/.test(value)) {
                    var res = [],
                        arr = value.split(',');
                    /* R7 [
                    if (me._isPrint && arr.length>1)
                        return me.txtPrintRangeSingleRange;
                    R7 ] */

                    for (var i=0; i<arr.length; i++) {
                        var item = arr[i];
                        if (!item) // empty
                            return me.txtPrintRangeInvalid;
                        var str = item.match(/\-/g);
                        if (str && str.length>1) // more than 1 symbol '-'
                            return me.txtPrintRangeInvalid;
                        if (!str) {// one number
                            var num = parseInt(item)-1;
                            (num>=0) && res.push(num);
                        } else { // range
                            var pages = item.split('-'),
                                start = (pages[0] ? parseInt(pages[0])-1 : 0),
                                end = (pages[1] ? parseInt(pages[1])-1 : me._navigationPreview.allPageCount - 1);
                            if (start>end) {
                                var num = start;
                                start = end;
                                end = num;
                            }
                            for (var j=start; j<=end; j++) {
                                (j>=0) && res.push(j);
                            }
                        }
                    }
                    if (res.length>0) {
                        const hasPagesOutOfRange = res.some((pageIndex) => pageIndex > me._navigationPreview.allPageCount - 1);

                        if (hasPagesOutOfRange) {
                            return me.txtPrintRangeInvalid;
                        }

                        return true;
                    }
                }

                return me.txtPrintRangeInvalid;
            };
            this.printSettings.cmbPaperSize.on('selected', _.bind(this.onPaperSizeSelect, this));
            this._paperSize = this.printSettings.cmbPaperSize.getSelectedRecord().size;

            Common.NotificationCenter.on('window:resize', _.bind(function () {
                if (this._isPreviewVisible) {
                    this.drawPrintPreview();
                }
            }, this));

            var eventname = (/Firefox/i.test(navigator.userAgent))? 'DOMMouseScroll' : 'mousewheel';
            this.printSettings.$previewBox.on(eventname, _.bind(this.onPreviewWheel, this));
            this.printSettings.cmbPagesPerSheet.on('selected', _.bind(this.onPagesPerSheet, this))
            this.printSettings.cmbPrintLayoutDirection.on('selected', _.bind(this.onLayoutDirection, this))
        },

        setMode: function (mode) {
            this.mode = mode;
            this.printSettings && this.printSettings.setMode(mode);
        },

        setApi: function(o) {
            this.api = o;
            this.api.asc_registerCallback('asc_onCountPages',   _.bind(this.onCountPages, this));
            this.api.asc_registerCallback('asc_onCurrentPage',  _.bind(this.onCurrentPage, this));

            return this;
        },

        comboRangeChange: function(combo, record) {
            if (record.value === -1) {
                var me = this;
                setTimeout(function(){
                    me.printSettings.inputPages.focus();
                }, 50);
            } else {
                this.printSettings.inputPages.setValue('');
            }
            this.printSettings.inputPages.showError();
        },

        onCountPages: function(count) {
            this._navigationPreview.allPageCount = count;

            if (this.printSettings.isVisible()) {
                this.printSettings.$previewBox.toggleClass('hidden', !this._navigationPreview.allPageCount);
                this.printSettings.$previewEmpty.toggleClass('hidden', !!this._navigationPreview.allPageCount);
            }
            if (!!this._navigationPreview.allPageCount) {
                if (this._navigationPreview.currentPreviewPage > count - 1)
                    this._navigationPreview.currentPreviewPage = Math.max(0, count - 1);
                if (this.printSettings.isVisible()) {
                    this.updateNavigationButtons(this._navigationPreview.currentPreviewPage, count);
                    this.drawPrintPreview();
                }
            }
        },

        onCurrentPage: function(number) {
            this._navigationPreview.currentPreviewPage = number;
            if (this.printSettings.isVisible()) {
                this.updateNavigationButtons(this._navigationPreview.currentPreviewPage, this._navigationPreview.allPageCount);
                this.drawPrintPreview();
            }
        },

        onShowMainSettingsPrint: function() {
            var me = this;
            this.printSettings.$previewBox.removeClass('hidden');

            var opts = new Asc.asc_CDownloadOptions(null, Common.Utils.isChrome || Common.Utils.isOpera || Common.Utils.isGecko && Common.Utils.firefoxVersion>86);
            opts.asc_setAdvancedOptions(this.adjPrintParams);
            this.api.asc_initPrintPreview('print-preview', opts);

            this.printSettings.$previewBox.toggleClass('hidden', !this._navigationPreview.allPageCount);
            this.printSettings.$previewEmpty.toggleClass('hidden', !!this._navigationPreview.allPageCount);

            if (!!this._navigationPreview.allPageCount) {
                this._navigationPreview.currentPreviewPage = this._navigationPreview.currentPage = this.api.getCurrentPage();
                this.updateNavigationButtons(this._navigationPreview.currentPreviewPage, this._navigationPreview.allPageCount);
                this.drawPrintPreview();
                this.SetDisabled();
            }
            this._isPreviewVisible = true;
        },

        getPrintParams: function() {
            return this.adjPrintParams;
        },

        onHidePrintMenu: function () {
            if (this._isPreviewVisible) {
                this.api.asc_closePrintPreview && this.api.asc_closePrintPreview();
                this._isPreviewVisible = false;
            }
        },

        onChangePreviewPage: function (next) {
            var index = this._navigationPreview.currentPreviewPage;
            if (next) {
                index++;
                index = Math.min(index, this._navigationPreview.pageCount - 1);
            } else {
                index--;
                index = Math.max(index, 0);
            }
            this.api.goToPage(index);
        },

        onKeypressPageNumber: function (input, e) {
            if (e.keyCode === Common.UI.Keys.RETURN) {
                var box = this.printSettings.$el.find('#print-number-page'),
                    edit = box.find('input[type=text]'), page = parseInt(edit.val());
                if (!page || page > this._navigationPreview.pageCount || page < 0) {
                    edit.select();
                    this.printSettings.txtNumberPage.setValue(this._navigationPreview.currentPreviewPage + 1);
                    this.printSettings.txtNumberPage.checkValidate();
                    return false;
                }

                box.focus(); // for IE

                this.api.goToPage(page-1);
                return false;
            }
        },

        onKeyupPageNumber: function (input, e) {
            if (e.keyCode === Common.UI.Keys.ESC) {
                var box = this.printSettings.$el.find('#print-number-page');
                box.focus(); // for IE
                this.api.asc_enableKeyEvents(true);
                return false;
            }
        },

        onBlurPageNumber: function () {
            if (this.printSettings.txtNumberPage.getValue() != this._navigationPreview.currentPreviewPage + 1) {
                this.printSettings.txtNumberPage.setValue(this._navigationPreview.currentPreviewPage + 1);
                this.printSettings.txtNumberPage.checkValidate();
            }
        },

        onPreviewWheel: function (e) {
            if (e.ctrlKey) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
            var forward = (e.deltaY || (e.detail && -e.detail) || e.wheelDelta) < 0;
            this.onChangePreviewPage(forward);
        },

        drawPrintPreview: function (index) {
            this.updateAdjPrintParams();

            const adjPrintParams = this.adjPrintParams.clone();
            let pageIndex = typeof index === "number" ? index : this._navigationPreview.currentPreviewPage;
            this.api.asc_drawPrintPreview(pageIndex, this._paperSize, adjPrintParams);
        },

        updateNavigationButtons: function (page, count) {
            const pagesPerSheet = this.printSettings.cmbPagesPerSheet.getValue();
            this._navigationPreview.pageCount = Math.ceil(count / pagesPerSheet);

            this._navigationPreview.currentPage = page;
            this._navigationPreview.allPageCount = count;
            this.printSettings.updateCurrentPage(page);
            this.printSettings.updateCountOfPages(this._navigationPreview.pageCount);
            this.disableNavButtons();
        },

        disableNavButtons: function (force) {
            if (force) {
                this.printSettings.btnPrevPage.setDisabled(true);
                this.printSettings.btnNextPage.setDisabled(true);
                return;
            }
            var curPage = this._navigationPreview.currentPage,
                pageCount = this._navigationPreview.pageCount;
            this.printSettings.btnPrevPage.setDisabled(curPage < 1);
            this.printSettings.btnNextPage.setDisabled(curPage > pageCount - 2);
        },

        collectPrintSettings: function () {
            const selectedSize = this.printSettings.cmbPaperSize.getSelectedRecord();

            return {
                pageWidth: selectedSize ? selectedSize.size[0] : undefined,
                pageHeight: selectedSize ? selectedSize.size[1] : undefined,
                copies: this.printSettings.spnCopies.getNumberValue() || 1,
                pageOrientation: Asc.c_PageOrientationName.PageLandscape,
                printerName: window["AscDesktopEditor"] && window["AscDesktopEditor"]["GetAvailablePrinterNames"] && this.printSettings.cmbPrinter.getValue(),
                sides: this.printSettings.cmbSides.getValue(),
                sortToCopies: this.printSettings.cmbDisassembleCopies.getValue(),
            };
        },

        // R7 [
        onBtnPrintProp: function() {
            const self = this;

            // Передача параметров и вызов системного окна принтера
            if (window["AscDesktopEditor"] && window["AscDesktopEditor"]["DocumentProperties"]) {
                const printSettings = this.collectPrintSettings();
                window["AscDesktopEditor"]["DocumentProperties"](
                  printSettings.printerName,
                  printSettings.pageWidth,
                  printSettings.pageHeight,
                  printSettings.copies,
                  printSettings.pageOrientation,
                  printSettings.sides,
                  printSettings.sortToCopies
                );
            }

            // Получение параметров печати из системного окна принтера
            window.setDocumentProperties = function(response)
            {
                const pageWidth = response.pageWidth ? +response.pageWidth : 0;
                const pageHeight = response.pageHeight ? +response.pageHeight : 0;
                const responsePageSizeIndex = Asc.c_systemPageSizes.findIndex(({size}) => pageWidth === size[0] && pageHeight === size[1]);

                if (self.printSettings.getCopies && response.copies !== self.printSettings.getCopies()) {
                    self.printSettings.setCopies(response.copies);
                }

                if (
                  self.printSettings.getPaperSize &&
                  responsePageSizeIndex !== -1 &&
                  responsePageSizeIndex !== self.printSettings.getPaperSize()
                ) {
                    self.printSettings.setPaperSize(pageWidth, pageHeight);
                    self._paperSize = [pageWidth, pageHeight];
                    self.drawPrintPreview();
                }
            };
        },
        // R7 ]

        onBtnPrint: function(print) {
            this._isPrint = print;
            if (this.printSettings.cmbRange.getValue()===-1 && this.printSettings.inputPages.checkValidate() !== true)  {
                this.printSettings.inputPages.focus();
                this.isInputFirstChange = true;
                return;
            }
            if (this._navigationPreview.allPageCount < 1) {
                return;
            }

            // R7 [
            window["AscDesktopEditor"] && window["AscDesktopEditor"]["GetAvailablePrinterNames"] && Common.localStorage.setItem('selectedPrinter', this.printSettings.cmbPrinter.getValue());
            // R7 ]

            this.updateAdjPrintParams();

            if ( print ) {
                var opts = new Asc.asc_CDownloadOptions(null, Common.Utils.isChrome || Common.Utils.isOpera || Common.Utils.isGecko && Common.Utils.firefoxVersion>86);
                opts.asc_setAdvancedOptions(this.adjPrintParams);
                this.api.asc_Print(opts);
            } else {
                let self = this;

                this.api.sendInternalEvent("DocumentBeforePrint").then(
                    function (canPrint) {
                        if (canPrint) {
                            var opts = new Asc.asc_CDownloadOptions(Asc.c_oAscFileType.PDF);
                            opts.asc_setAdvancedOptions(self.adjPrintParams);
                            self.api.asc_DownloadAs(opts);
                        }
                    },
                );
            }
            this.printSettings.menu.hide();
        },

        updateAdjPrintParams: function () {
            const areCustomPagesSelected = this.printSettings.cmbRange.getValue() === -1;
            const pages = areCustomPagesSelected ? Asc.PrintPagesRange.All : this.printSettings.cmbRange.getValue();
            
            const paperSize = this.printSettings.cmbPaperSize.getSelectedRecord();
            const pagesPerSheet = this.printSettings.cmbPagesPerSheet.getValue();

            this.adjPrintParams.asc_setNativeOptions({
                pages,
                customPages: areCustomPagesSelected ? this.printSettings.inputPages.getValue() : undefined,
                paperOrientation: Asc.c_PageOrientationName.PageLandscape,
                paperSize: {
                    w: paperSize ? paperSize.size[0] : undefined,
                    h: paperSize ? paperSize.size[1] : undefined,
                    preset: paperSize ? paperSize.caption : undefined
                },
                copies: this.printSettings.spnCopies.getNumberValue() || 1,
                sides: this.printSettings.cmbSides.getValue(),
                forceOpenDialog:  this.printSettings.openForceDialog,
                sortToCopies: this.printSettings.cmbDisassembleCopies.getValue(),
                printerName: window["AscDesktopEditor"] && window["AscDesktopEditor"]["GetAvailablePrinterNames"] && this.printSettings.cmbPrinter && this.printSettings.cmbPrinter.getValue(),
                layoutDirection: this.printSettings.cmbPrintLayoutDirection.getValue(),
                pagesPerSheet,
            });
        },

        inputPagesChanging: function (input, value) {
            this.isInputFirstChange && this.printSettings.inputPages.showError();
            this.isInputFirstChange = false;

            if (value.length<1)
                this.printSettings.cmbRange.setValue(Asc.PrintPagesRange.All);
            else if (this.printSettings.cmbRange.getValue()!==-1)
                this.printSettings.cmbRange.setValue(-1);
        },

        onPaperSizeSelect: function(combo, record) {
            if (record) {
                this._paperSize = record.size;
                this.drawPrintPreview();
            }
        },

        onPagesPerSheet: function (_, record) {
            this._state.pagesPerSheet = record.value;
            const pagesCount =  Math.ceil(this._navigationPreview.allPageCount / record.value);

            if (this._navigationPreview.currentPreviewPage > pagesCount - 1) {
                this.api.goToPage(pagesCount - 1);
            }

            this.updateNavigationButtons(this._navigationPreview.currentPreviewPage, this._navigationPreview.allPageCount);
            this.drawPrintPreview();
            Common.NotificationCenter.trigger("edit:complete");
        },

        onLayoutDirection: function (_, record) {
            this._state.layoutDirection = record.value;
            this.drawPrintPreview();
            Common.NotificationCenter.trigger("edit:complete");
        },

        SetDisabled: function() {
            if (this.printSettings.isVisible()) {
                var disable = !this.mode.isEdit;
            }
        },

        txtPrintRangeInvalid: 'Invalid print range',
        txtPrintRangeSingleRange: 'Enter either a single slide number or a single slide range (for example, 5-12). Or you can Print to PDF.'
    }, PE.Controllers.Print || {}));
});
