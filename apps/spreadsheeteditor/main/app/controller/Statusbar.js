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
 *  Statusbar.js
 *
 *  Statusbar controller
 *
 *    Created by Maxim Kadushkin on 27 March 2014
 *  Copyright (c) 2018 Ascensio System SIA. All rights reserved.
 *
 */

define([
    'core',
    'spreadsheeteditor/main/app/view/Statusbar'
], function () {
    'use strict';

    SSE.Controllers.Statusbar = Backbone.Controller.extend(_.extend({
        models: [],
        collections: [],
        views: [
            'Statusbar'
        ],
        CONSTANTS: {
            STATUSBAR_Z_INDEX: 10,
            ZOOM_LABEL_MIN_WIDTH: 80,
            DEFAULT_ZOOM_PERCENT: 100,
            ZOOM: {
                MAX: 5.0,
                MIN: 0.1,
                STEP: 0.1,
                PRECISION: 10
            },
            ROUNDING_CORRECTION: 0.005,
            PERCENT_MULTIPLIER: 100,
            DIALOG_POSITION: {
                VERTICAL_OFFSET: -115, // смещение диалога относительно верхнего края
                HORIZONTAL_MARGIN: 5 // минимальный отступ от края экрана
            },
            THEME_COLORS_COUNT: 10, // Количество стандартных цветов темы в палитре
            INSERT_AT_END: -255,
            DELAY_IN_MILLISECONDS: {
                DEFAULT: 10,
                UI_SHORT: 1
            }
        },

        initialize: function() {
            this.addListeners({
                'Statusbar': {
                    'show:tab': _.bind(this.showTab, this),
                    'show:hidden': _.bind(function (obj, index) {
                        this.hideWorksheet(false, index);
                    }, this),
                    'sheet:changename': _.bind(function(){
                        this.api.asc_closeCellEditor();
                        this.renameWorksheet();
                    },this),
                    'sheet:setcolor':       _.bind(this.setWorksheetColor, this),
                    'sheet:updateColors':   _.bind(this.updateTabsColors, this),
                    'sheet:move':           _.bind(this.moveWorksheet, this)
                },
                'ViewTab': {
                    'statusbar:setcompact': _.bind(this.onChangeViewMode, this)
                }
            });
        },

        events: function() {
            return {
                'click #status-btn-zoomdown': _.bind(this.zoomDocument,this,'down'),
                'click #status-btn-zoomup': _.bind(this.zoomDocument,this,'up'),
                'click .cnt-zoom': _.bind(this.onZoomShow, this)
            };
        },

        onLaunch: function() {

            this.statusbar = this.createView('Statusbar').render();
            this.statusbar.$el.css('z-index', this.CONSTANTS.STATUSBAR_Z_INDEX);
            this.statusbar.labelZoom.css('min-width', this.CONSTANTS.ZOOM_LABEL_MIN_WIDTH);
            this.statusbar.labelZoom.text(Common.Utils.String.format(this.zoomText, this.CONSTANTS.DEFAULT_ZOOM_PERCENT));
            this.statusbar.zoomMenu.on('item:click', _.bind(this.menuZoomClick, this));

            this.bindViewEvents(this.statusbar, this.events);

            $('#id-tab-menu-new-color', this.statusbar.$el).on('click', _.bind(this.onNewBorderColor, this));
        },

        setApi: function(api) {
            this.api = api;
            this.api.asc_registerCallback('asc_onZoomChanged',   _.bind(this.onZoomChange, this));
            this.api.asc_registerCallback('asc_onSelectionMathChanged',   _.bind(this.onApiMathChanged, this));
            this.api.asc_registerCallback('asc_onCoAuthoringDisconnect', _.bind(this.onApiDisconnect, this));
            Common.NotificationCenter.on('api:disconnect',               _.bind(this.onApiDisconnect, this));
            this.api.asc_registerCallback('asc_onUpdateTabColor', _.bind(this.onApiUpdateTabColor, this));
            this.api.asc_registerCallback('asc_onEditCell', _.bind(this.onApiEditCell, this));
            /** coauthoring begin **/
            this.api.asc_registerCallback('asc_onWorkbookLocked', _.bind(this.onWorkbookLocked, this));
            this.api.asc_registerCallback('asc_onWorksheetLocked', _.bind(this.onWorksheetLocked, this));
            this.api.asc_registerCallback('asc_onChangeProtectWorkbook',_.bind(this.onChangeProtectWorkbook, this));
            /** coauthoring end **/
            this.api.asc_registerCallback('asc_onError', _.bind(this.onError, this));
            this.api.asc_registerCallback('asc_onFilterInfo',   _.bind(this.onApiFilterInfo , this));
            this.api.asc_registerCallback('asc_onActiveSheetChanged', _.bind(this.onApiActiveSheetChanged, this));
            this.api.asc_registerCallback('asc_onRefreshNamedSheetViewList', _.bind(this.onRefreshNamedSheetViewList, this));

            this.statusbar.setApi(api);
        },

        /**
         * Изменение масштаба документа
         * @param {string} direction Направление изменения ('up' или 'down')
         */
        zoomDocument: function(d) { // d, e
            if (!this.api) {
                return
            }

            let newZoom;
            switch (d) {
                case 'up':
                    newZoom = Math.floor(this.api.asc_getZoom() * this.CONSTANTS.ZOOM.PRECISION) / this.CONSTANTS.ZOOM.PRECISION;
                    newZoom += this.CONSTANTS.ZOOM.STEP;
                    !(newZoom > this.CONSTANTS.ZOOM.MAX) && this.api.asc_setZoom(newZoom);
                    break;
                case 'down':
                    newZoom = Math.ceil(this.api.asc_getZoom() * this.CONSTANTS.ZOOM.PRECISION) / this.CONSTANTS.ZOOM.PRECISION;
                    newZoom -= this.CONSTANTS.ZOOM.STEP;
                    !(newZoom < this.CONSTANTS.ZOOM.MIN) && this.api.asc_setZoom(newZoom);
                    break;
            }
            Common.NotificationCenter.trigger('edit:complete', this.statusbar);
        },

        /**
         * Обработчик клика по пункту меню масштаба
         * @param {Object} _menu Объект меню
         * @param {Object} item Выбранный пункт меню
         */
        menuZoomClick: function(_menu, item) {
            this.api && this.api.asc_setZoom(item.value / this.CONSTANTS.PERCENT_MULTIPLIER);
            Common.NotificationCenter.trigger('edit:complete', this.statusbar);
        },

        /** api events **/
        /**
         * Обработчик изменения масштаба
         * @param {number} percent Новое значение масштаба в процентах
         */
        onZoomChange: function(percent) { // percent, type
            const roundedPercent = percent + this.CONSTANTS.ROUNDING_CORRECTION;
            const displayPercent = Math.floor(roundedPercent * this.CONSTANTS.PERCENT_MULTIPLIER);
            const formattedText = Common.Utils.String.format(this.zoomText, displayPercent);
            this.statusbar.labelZoom.text(formattedText);
        },

        onApiDisconnect: function() {
            this.SetDisabled(true);
        },

        /**
         * Установка состояния отключения
         * @param {boolean} state Состояние отключения
         */
        SetDisabled: function(state) {
            this.statusbar.setMode({isDisconnected: state});
            this.statusbar.update();
        },

        /** coauthoring begin **/
        /**
         * Обработчик блокировки книги
         * @param {boolean} locked Состояние блокировки
         */
        onWorkbookLocked: function(locked) {
            this.statusbar.tabbar[locked ? 'addClass' : 'removeClass']('coauth-locked');
            
            const isDisabled = locked
                || this.api.isCellEdited
                || this.statusbar.rangeSelectionMode === Asc.c_oAscSelectionDialogType.Chart
                || this.statusbar.rangeSelectionMode === Asc.c_oAscSelectionDialogType.FormatTable
                || this.statusbar.rangeSelectionMode === Asc.c_oAscSelectionDialogType.PrintTitles
                || this.api.asc_isProtectedWorkbook();
                
            this.statusbar.btnAddWorksheet.setDisabled(isDisabled);
            
            let item;
            const count = this.statusbar.tabbar.getCount();
            for (let i = count - 1; i >= 0; i--) {
                item = this.statusbar.tabbar.getAt(i);
                if (item.sheetindex < 0) {
                    item.disable(locked);
                    item.$el.children(':first-child').attr('draggable', locked ? 'false' : 'true');
                }
            }
        },

        /**
         * Обработчик блокировки листа
         * @param {number} index Индекс листа
         * @param {boolean} locked Состояние блокировки
         */
        onWorksheetLocked: function(index,locked) {
            const count = this.statusbar.tabbar.getCount();
            const wbprotected = this.api.asc_isProtectedWorkbook();
            
            for (let i = count - 1; i >= 0; i--) {
                const tab = this.statusbar.tabbar.getAt(i);
                if (index === tab.sheetindex) {
                    tab[locked ? 'addClass' : 'removeClass']('coauth-locked');
                    tab.isLockTheDrag = locked
                        || wbprotected
                        || (this.statusbar.rangeSelectionMode === Asc.c_oAscSelectionDialogType.FormatTable)
                        || (this.statusbar.rangeSelectionMode === Asc.c_oAscSelectionDialogType.PrintTitles);
                    tab.$el.children(':first-child').attr('draggable', tab.isLockTheDrag ? 'false' : 'true');
                    break;
                }
            }
            const listItem = this.statusbar.sheetListMenu.items[index];
            if (listItem?.$el.children().first().data('hidden')) {
                listItem.setDisabled(locked);
            }
        },

        onChangeProtectWorkbook: function() {
            const wbprotected = this.api.asc_isProtectedWorkbook();
            const isDisabled = this.api.isCellEdited
                || this.api.asc_isWorkbookLocked()
                || wbprotected
                || this.statusbar.rangeSelectionMode !== Asc.c_oAscSelectionDialogType.None;
                
            this.statusbar.btnAddWorksheet.setDisabled(isDisabled);
            
            const count = this.statusbar.tabbar.getCount();
            for (let i = count - 1; i >= 0; i--) {
                const tab = this.statusbar.tabbar.getAt(i);
                const islocked = tab.hasClass('coauth-locked');
                tab.isLockTheDrag = islocked
                    || wbprotected
                    || (this.statusbar.rangeSelectionMode === Asc.c_oAscSelectionDialogType.FormatTable)
                    || (this.statusbar.rangeSelectionMode === Asc.c_oAscSelectionDialogType.PrintTitles);
                tab.$el.children(':first-child').attr('draggable', tab.isLockTheDrag ? 'false' : 'true');
            }
            this.statusbar.update();
        },
        /** coauthoring end **/
        
        /**
         * Обработчик изменения математических данных выделения
         * @param {Object} info Информация о выделении
         */
        onApiMathChanged: function(info) {
            this.statusbar.setMathInfo({
                count   : info.asc_getCount(),
                average : info.asc_getAverage(),
                min     : info.asc_getMin(),
                max     : info.asc_getMax(),
                sum     : info.asc_getSum()
            });
            this.statusbar.updateTabbarBorders();
        },

        /**
         * Обработчик информации о фильтрах
         * @param {number} countFilter Количество отфильтрованных записей
         * @param {number} countRecords Общее количество записей
         */
        onApiFilterInfo: function(countFilter, countRecords) {
            this.statusbar.setFilteredInfo(countFilter, countRecords);
            this.statusbar.updateTabbarBorders();
        },

        /**
         * Обработчик изменения состояния редактирования ячейки
         * @param {number} state Состояние редактора ячеек
         */
        onApiEditCell: function(state) {
            const disableAdd = (state === Asc.c_oAscCellEditorState.editFormula);
            const disable = (state !== Asc.c_oAscCellEditorState.editEnd);
            const $mask = $('.statusbar-mask');
            const statusbar = this.statusbar;

            statusbar.isEditFormula = disableAdd;
            if (statusbar.tabbar) {
                statusbar.tabbar.isEditFormula = disableAdd;
            }
            statusbar.btnZoomUp.setDisabled(disable);
            statusbar.btnZoomDown.setDisabled(disable);
            statusbar.labelZoom[disable ? 'addClass' : 'removeClass']('disabled');
            
            const isBtnDisabled = disable
                || this.api.asc_isWorkbookLocked()
                || this.api.asc_isProtectedWorkbook()
                || statusbar.rangeSelectionMode !== Asc.c_oAscSelectionDialogType.None;

            statusbar.btnAddWorksheet.setDisabled(isBtnDisabled);

            statusbar.$el.find('#statusbar_bottom li span').attr('oo_editor_input', !disableAdd);

            if ((disableAdd && $mask.length > 0) || (!disableAdd && $mask.length === 0)) {
                return;
            }

            statusbar.$el.find('.statusbar').toggleClass('masked', disableAdd);
            if (disableAdd) {
                $("<div class='statusbar-mask'>").appendTo(statusbar.$el);
            } else {
                $mask.remove();
            }
        },

        createDelayedElements: function() {
            this.statusbar.$el.css('z-index', '');
            this.statusbar.tabMenu.on('item:click', _.bind(this.onTabMenu, this));
            this.statusbar.btnAddWorksheet.on('click', _.bind(this.onAddWorksheetClick, this));

            if (!Common.UI.LayoutManager.isElementVisible('statusBar-actionStatus') || this.statusbar.mode.isEditOle) {
                this.statusbar.customizeStatusBarMenu.items[0].setVisible(false);
                this.statusbar.customizeStatusBarMenu.items[1].setVisible(false);
                this.statusbar.boxAction.addClass('hide');
            }

            Common.NotificationCenter.on('window:resize', _.bind(this.onWindowResize, this));
            Common.NotificationCenter.on('cells:range',   _.bind(this.onRangeDialogMode, this));
        },

        onWindowResize: function() { // area
            this.statusbar.updateVisibleItemsBoxMath();
            this.statusbar.updateTabbarBorders();
            this.statusbar.onTabInvisible(undefined, this.statusbar.tabbar.checkInvisible(true));
        },

        /**
         * Обработчик изменения режима диалога диапазона
         * @param {number} mode Режим диалога
         */
        onRangeDialogMode: function (mode) {
            const islocked = this.statusbar.tabbar.hasClass('coauth-locked');
            const currentIdx = this.api.asc_getActiveWorksheetIndex();
            
            const isBtnDisabled = islocked
                || this.api.isCellEdited
                || this.api.asc_isProtectedWorkbook()
                || mode !== Asc.c_oAscSelectionDialogType.None;
                
            this.statusbar.btnAddWorksheet.setDisabled(isBtnDisabled);
            this.statusbar.btnSheetList[
                mode === Asc.c_oAscSelectionDialogType.FormatTable
                || mode === Asc.c_oAscSelectionDialogType.PrintTitles ? 'addClass' : 'removeClass'
            ]('disabled');

            const wbprotected = this.api.asc_isProtectedWorkbook();
            const count = this.statusbar.tabbar.getCount();
            
            for (let i = count - 1; i >= 0; i--) {
                const item = this.statusbar.tabbar.getAt(i);
                if (item.sheetindex !== currentIdx) {
                    item.disable(mode === Asc.c_oAscSelectionDialogType.FormatTable || mode === Asc.c_oAscSelectionDialogType.PrintTitles);
                }
                item.isLockTheDrag = (item.hasClass('coauth-locked') || wbprotected || (mode !== Asc.c_oAscSelectionDialogType.None));
            }
            this.statusbar.rangeSelectionMode = mode;
        },

        /**
         * Обработчик меню вкладки
         * @param {Object} _menu Объект меню
         * @param {Object} item Выбранный пункт меню
         */
        onTabMenu: function(_menu, item) { // menu, item, event
            const me = this;
            const selectTabs = this.statusbar.tabbar.selectTabs;
            const arrIndex = [];
            
            selectTabs.forEach(function (_item) {
                arrIndex.push(_item.sheetindex);
            });

            switch (item.value) {
                case 'ins':
                    const arrNames = [];
                    for (let i = 0; i < arrIndex.length; i++) {
                        arrNames.push(me.createSheetName(arrNames));
                    }
                    setTimeout(function () {
                        me.api.asc_insertWorksheet(arrNames);
                    }, this.CONSTANTS.DELAY_IN_MILLISECONDS.UI_SHORT);
                    break;
                case 'del':
                    this.deleteWorksheet(arrIndex);
                    break;
                case 'ren':
                    this.renameWorksheet();
                    break;
                case 'copy':
                    this.moveWorksheet(arrIndex, false);
                    break;
                case 'move':
                    this.moveWorksheet(arrIndex, true);
                    break;
                case 'hide':
                    setTimeout(function () {
                        me.hideWorksheet(true, arrIndex);
                    }, this.CONSTANTS.DELAY_IN_MILLISECONDS.UI_SHORT);
                    break;
                case 'protect':
                    this.protectWorksheet();
                    break;
            }
        },

        /**
         * Создание имени для нового листа
         * @param {string[]} curArrNames Массив текущих имен
         * @returns {string} Уникальное имя для листа
         */
        createSheetName: function(curArrNames) {
            const me = this;
            const items = [];
            let worksheetsCount = this.api.asc_getWorksheetsCount();
            
            while (worksheetsCount--) {
                items.push(this.api.asc_getWorksheetName(worksheetsCount).toLowerCase());
            }

            let index = 0;
            let name;
            
            while (true) {
                index++;
                name = this.strSheet + index;
                if (items.indexOf(name.toLowerCase()) < 0) {
                    break;
                }
            }

            if (curArrNames && curArrNames.length > 0) {
                const arr = [];
                curArrNames.forEach(function (item) {
                    arr.push(item.toLowerCase());
                });
                
                while (arr.indexOf(name.toLowerCase()) !== -1 || items.indexOf(name.toLowerCase()) !== -1) {
                    index++;
                    name = me.strSheet + index;
                }
            }

            return name;
        },

        /**
         * Создание имени для копии листа
         * @param {string} orig Оригинальное имя
         * @param {string[]} curArrNames Массив текущих имен
         * @returns {string} Уникальное имя для копии
         */
        createCopyName: function(orig, curArrNames) {
            let worksheetsCount = this.api.asc_getWorksheetsCount();
            const names = [];
            
            while (worksheetsCount--) {
                names.push(this.api.asc_getWorksheetName(worksheetsCount).toLowerCase());
            }

            const re = /^(.*)\((\d)\)$/.exec(orig);
            const first = re ? re[1] : orig + ' ';

            let index = 1;
            let name;
            
            while (true) {
                index++;
                name = first + '(' + index + ')';
                if (names.indexOf(name.toLowerCase()) < 0) {
                    break;
                }
            }

            if (curArrNames && curArrNames.length > 0) {
                const arr = [];
                curArrNames.forEach(function (item) {
                    arr.push(item.toLowerCase());
                });
                
                while (arr.indexOf(name.toLowerCase()) !== -1) {
                    index++;
                    name = first + '(' + index + ')';
                }
            }

            return name;
        },

        /**
         * Удаление листа
         * @param {Array} selectTabs Массив индексов выбранных листов
         */
        deleteWorksheet: function(selectTabs) {
            const me = this;

            if (this.statusbar.tabbar.tabs.length === 1 || selectTabs.length === this.statusbar.tabbar.tabs.length) {
                Common.UI.warning({msg: this.errorLastSheet});
            } else {
                Common.UI.warning({
                    msg: this.warnDeleteSheet,
                    buttons: ['ok','cancel'],
                    callback: function(btn) {
                        if (btn === 'ok' && !me.api.asc_deleteWorksheet(selectTabs)) {
                            _.delay(function(){
                                Common.UI.error({msg: me.errorRemoveSheet});
                            }, this.CONSTANTS.DELAY_IN_MILLISECONDS.DEFAULT);
                        }
                    }
                });
            }
        },

        /**
         * Скрытие или отображение листа
         * @param {boolean} hide Флаг скрытия
         * @param {number|Array} index Индекс или массив индексов листов
         */
        hideWorksheet: function(hide, index) {
            if ( hide ) {
                (this.statusbar.tabbar.tabs.length == 1 || index.length === this.statusbar.tabbar.tabs.length) ?
                    Common.UI.warning({msg: this.errorLastSheet}) :
                    this.api['asc_hideWorksheet'](index);
            } else {
                this.api['asc_showWorksheet'](index);
                this.loadTabColor(index);
                const me = this;
                setTimeout(function(){
                    me.statusbar.tabMenu.hide();
                }, this.CONSTANTS.DELAY_IN_MILLISECONDS.UI_SHORT);
            }
        },

        renameWorksheet: function() {
            const me = this;
            const worksheetsCount = me.api.asc_getWorksheetsCount();
            
            if (worksheetsCount <= 0) {
                return
            }

            const activeIndex = me.api.asc_getActiveWorksheetIndex();
            if (me.api.asc_isWorksheetLockedOrDeleted(activeIndex)) {
                return
            }

            // Получаем список имен для проверки уникальности
            let existingNames = null;
            const coauthMode = Common.Utils.InternalSettings.get("sse-settings-coauthmode");

            if (!coauthMode) {
                existingNames = [];
                for (let i = worksheetsCount - 1; i >= 0; i--) {
                    if (i !== activeIndex) {
                        existingNames.push(me.api.asc_getWorksheetName(i).toLowerCase());
                    }
                }
            }

            const tab = me.statusbar.tabbar.tabs[me.statusbar.tabbar.getActive()];
            const currentName = me.api.asc_getWorksheetName(activeIndex);
            
            // Позиционирование диалога
            const dialogTop = me.statusbar.$el.position().top + this.CONSTANTS.DIALOG_POSITION.VERTICAL_OFFSET;
            let dialogLeft = tab.$el.offset().left;

            const dialog = new SSE.Views.Statusbar.RenameDialog({
                current: currentName,
                names: existingNames,
                api: me.api,
                handler: function(btn, newName) {
                    if (btn === 'ok' && newName !== currentName) {
                        me.api.asc_renameWorksheet(newName);
                    }
                    me.api.asc_enableKeyEvents(true);
                }
            });

            // Корректировка позиции, если диалог выходит за границы
            if (typeof dialog.options.width === "number") {
                const bodyWidth = $('body').width();
                const maxLeft = bodyWidth - dialog.options.width - this.CONSTANTS.DIALOG_POSITION.HORIZONTAL_MARGIN;
                
                if (dialogLeft > maxLeft) {
                    dialogLeft = maxLeft;
                }
            }

            dialog.show(dialogLeft, dialogTop);
        },

        /**
         * Перемещение или копирование листов
         * @param {Array} selectArr Массив выбранных листов
         * @param {boolean} cut Флаг перемещения (true - переместить, false - копировать)
         * @param {boolean} silent Флаг тихого выполнения
         * @param {number} indTo Индекс назначения
         */
        moveWorksheet: function(selectArr, cut, silent, indTo) {
            const me = this;
            const worksheetCount = me.api.asc_getWorksheetsCount();
            const items = [];
            const arrIndex = [];
            
            for (let i = 0; i < worksheetCount; i++) {
                if (!this.api.asc_isWorksheetHidden(i)) {
                    items.push({
                        value: me.api.asc_getWorksheetName(i),
                        inindex: i
                    });
                }
            }
            
            if (!_.isUndefined(selectArr)) {
                items.forEach(function (item) {
                    if (selectArr.indexOf(item.inindex) !== -1) {
                        arrIndex.push(item.inindex);
                    }
                });
            }

            if (!_.isUndefined(silent)) {
                if (cut) {
                    me.api.asc_moveWorksheet(indTo, arrIndex);
                    me.api.asc_enableKeyEvents(true);
                } else {
                    const arrNames = [];
                    arrIndex.forEach(function (item) {
                        arrNames.push(me.createCopyName(me.api.asc_getWorksheetName(item), arrNames));
                    });
                    me.api.asc_copyWorksheet(indTo, arrNames, arrIndex);
                }
                return;
            }

            (new SSE.Views.Statusbar.CopyDialog({
                title    : cut ? me.statusbar.itemMove : me.statusbar.itemCopy,
                ismove   : cut,
                names    : items,
                api      : me.api,
                R7CopyOrMoveSheet: function(btn, activeItems) {
                    this.api.asc_closeCellEditor();
                    const sheetsToSend = {};
                    selectArr.forEach(selectedSheetIndex => {
                        if (!this.api.asc_isWorksheetHidden(selectedSheetIndex)) {
                            sheetsToSend[selectedSheetIndex] = this.api.asc_getWorksheetName(selectedSheetIndex);
                        }
                    })
                    const sheetsToSendData = [];
                    const sheetsToSendBinary = this.api.asc_StartMoveSheet(_.clone(
                        Object.keys(sheetsToSend).map(index => parseInt(index))
                    ));
                    Object.keys(sheetsToSend).forEach((sheetIndex, index) => {
                        sheetsToSendData.push({
                            index: parseInt(sheetIndex),
                            name: sheetsToSend[sheetIndex],
                            base64Data: sheetsToSendBinary[index],
                        })
                    })

                    // If the "(New workbook)" item exists
                    if (window['AscDesktopEditor']) {
                        for (let i = 0; i < activeItems.length; i++) {
                            if (!activeItems[i].get('path')) {
                                window['AscDesktopEditor'].execCommand(
                                    "create:r7-new-with-data",
                                    JSON.stringify({
                                        format: 'cell',
                                        data: JSON.stringify({ predefinedSheetsData: sheetsToSendData }),
                                    }),
                                );
                                activeItems.splice(i, 1);
                                break;
                            }
                        }
                    }

                    // If external workbooks selected - send worksheets to those documents
                    if (activeItems.length) {
                        const broadcastChannel = new BroadcastChannel('R7DocumentsBroadcastChannel');
                        broadcastChannel.postMessage({
                            method: 'R7SendSheets',
                            data: {
                                filesPaths: activeItems.map(activeItem => activeItem.get('path')),
                                sheetsData: sheetsToSendData,
                            },
                        });
                    }

                    // If "move" mode - remove selected worksheets from current document
                    if (cut) {
                        this.api.asc_deleteWorksheet(selectArr);
                    }
                },

                handler: function(button, targetIndex) {
                    if (button == 'ok') {
                        const destinationIndex = targetIndex === me.CONSTANTS.INSERT_AT_END ? worksheetCount : targetIndex;
                        if (cut) {
                            me.api.asc_moveWorksheet(destinationIndex, arrIndex);
                        } else {
                            const arrNames = [];
                            arrIndex.forEach(function (item) {
                                arrNames.push(me.createCopyName(me.api.asc_getWorksheetName(item), arrNames));
                            });
                            me.api.asc_copyWorksheet(destinationIndex, arrNames, arrIndex);
                        }
                    }
                    me.api.asc_enableKeyEvents(true);
                }
            })).show();
        },

        /**
         * Обработчик клика по кнопке добавления листа
         */
        onAddWorksheetClick: function() { // o, index, opts
            if (this.api) {
                this.api.asc_closeCellEditor();
                this.api.asc_addWorksheet(this.createSheetName());

                Common.NotificationCenter.trigger('comments:updatefilter', ['doc', 'sheet' + this.api.asc_getActiveWorksheetId()], false);  //  hide popover
            }
            Common.NotificationCenter.trigger('edit:complete', this.statusbar);
        },

        /**
         * Показать вкладку
         * @param {number} sheetIndex Индекс листа
         */
        showTab: function (sheetIndex) {
            if (this.api && this.api.asc_getActiveWorksheetIndex() !== sheetIndex) {
                this.api.asc_showWorksheet(sheetIndex);
                this.loadTabColor(sheetIndex);
            }
            const me = this;
            setTimeout(function(){
                me.statusbar.sheetListMenu.hide();
            }, this.CONSTANTS.DELAY_IN_MILLISECONDS.UI_SHORT);
        },

        /**
         * Выбрать вкладку
         * @param {number} sheetindex Индекс листа
         */
        selectTab: function (sheetindex) {
            if (this.api) {
                const hidden = this.api.asc_isWorksheetHidden(sheetindex);
                if (!hidden) {
                    const tab = _.findWhere(this.statusbar.tabbar.tabs, {sheetindex: sheetindex});
                    if (tab) {
                        this.statusbar.tabbar.setActive(tab);
                    }
                }
            }
        },

        // colors
        /**
         * Обработчик обновления цвета вкладки
         * @param {number} index Индекс листа
         */
        onApiUpdateTabColor: function (index) {
            this.loadTabColor(index);
        },

        /**
         * Установка цвета листа
         * @param {string} color Цвет в формате hex или 'transparent'
         */
        setWorksheetColor: function (color) {
            const me = this;
            if (this.api) {
                const selectTabs = this.statusbar.tabbar.selectTabs;
                const arrIndex = [];
                
                selectTabs.forEach(function (item) {
                    arrIndex.push(item.sheetindex);
                });
                
                if (arrIndex) {
                    if (color === 'transparent') {
                        this.api.asc_setWorksheetTabColor(null, arrIndex);
                        selectTabs.forEach(function (tab) {
                            tab.$el.find('span').css('box-shadow', '');
                        });
                    } else {
                        const asc_clr = Common.Utils.ThemeColor.getRgbColor(color);
                        if (asc_clr) {
                            this.api.asc_setWorksheetTabColor(asc_clr, arrIndex);
                            selectTabs.forEach(function (tab) {
                                me.setTabLineColor(tab, asc_clr);
                            });
                        }
                    }
                }
            }
        },

        updateThemeColors: function() {
            const updateColors = function(picker, defaultColorIndex) {
                if (picker) {
                    let clr;
                    const effectcolors = Common.Utils.ThemeColor.getEffectColors();

                    for (let i = 0; i < effectcolors.length; ++i) {
                        if (typeof(picker.currentColor) === 'object' &&
                            clr === undefined &&
                            picker.currentColor.effectId === effectcolors[i].effectId) {
                            clr = effectcolors[i];
                        }
                    }

                    picker.updateColors(effectcolors, Common.Utils.ThemeColor.getStandartColors());

                    if (picker.currentColor === undefined) {
                        picker.currentColor = effectcolors[defaultColorIndex];
                    } else if (clr !== undefined) {
                        picker.currentColor = clr;
                    }
                }
            };

            if (this.statusbar) {
                updateColors(this.statusbar.mnuTabColor, 1);
            }
        },

        onNewBorderColor: function() {
            if (this.statusbar && this.statusbar.mnuTabColor) {
                this.statusbar.mnuTabColor.addNewColor();
            }
        },

        /**
         * Обновление цветов вкладок
         * @param {boolean} updateCurrentColor Флаг обновления текущего цвета
         */
        updateTabsColors: function (updateCurrentColor) {
            const totalWorksheets = this.api.asc_getWorksheetsCount();
            const activeWorksheetIndex = this.api.asc_getActiveWorksheetIndex();

            if (updateCurrentColor !== undefined) {
                const toolbarController = this.application.getController('Toolbar');
                if (toolbarController) {
                    this.statusbar.mnuTabColor.updateCustomColors();

                    const color = this.api.asc_getWorksheetTabColor(activeWorksheetIndex);
                    if (color) {
                        let displayColor;
                        if (color.get_type() === Asc.c_oAscColor.COLOR_TYPE_SCHEME) {
                            displayColor = {
                                color: Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b()),
                                effectValue: color.get_value()
                            };
                        } else {
                            displayColor = Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b());
                        }

                        if (_.isObject(displayColor)) {
                            let isColorSelected = false;
                            for (let themeIndex = 0; themeIndex < this.CONSTANTS.THEME_COLORS_COUNT; themeIndex++) {
                                if (Common.Utils.ThemeColor.ThemeValues[themeIndex] === displayColor.effectValue) {
                                    this.statusbar.mnuTabColor.select(displayColor, true);
                                    isColorSelected = true;
                                    break;
                                }
                            }
                            if (!isColorSelected) {
                                this.statusbar.mnuTabColor.clearSelection();
                            }
                        } else {
                            this.statusbar.mnuTabColor.select(displayColor || 'transparent', true);
                        }
                    }
                }
            }

            // Обновление цветов вкладок для видимых листов
            let visibleTabIndex = 0;
            for (let worksheetIndex = 0; worksheetIndex < totalWorksheets; worksheetIndex++) {
                if (this.api.asc_isWorksheetHidden(worksheetIndex)) {
                    continue;
                }
                
                const tabElement = this.statusbar.tabbar.getAt(visibleTabIndex);
                const worksheetColor = this.api.asc_getWorksheetTabColor(worksheetIndex);
                this.setTabLineColor(tabElement, worksheetColor);
                visibleTabIndex++;
            }
        },

        /**
         * Загрузка цвета вкладки
         * @param {number} sheetindex Индекс листа
         */
        loadTabColor: function (sheetindex) {
            if (this.api) {
                if (!this.api.asc_isWorksheetHidden(sheetindex)) {
                    const tab = _.findWhere(this.statusbar.tabbar.tabs, {sheetindex: sheetindex});
                    if (tab) {
                        this.setTabLineColor(tab, this.api.asc_getWorksheetTabColor(sheetindex));
                    }
                }
            }
        },

        /**
         * Установка цвета линии вкладки
         * @param {Object} tab Объект вкладки
         * @param {Object} color Объект цвета
         */
        setTabLineColor: function (tab, color) {
            if (!tab) {
                return
            }
            let computedColor = '';
            if (color !== null) {
                computedColor = '#' + Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b());
            }

            if (computedColor.length) {
                this.statusbar.sheetListMenu.items[tab.sheetindex].$el.find('.color').css('background-color', computedColor);

                let shadowColor;
                if (!tab.isActive()) {
                    shadowColor = '0px 4px 0 ' + Common.Utils.RGBColor(computedColor).toRGBA(1) + ' inset';
                } else {
                    shadowColor = '0px 4px 0 ' + computedColor + ' inset';
                }

                tab.$el.find('span').css('box-shadow', shadowColor);
            } else {
                tab.$el.find('span').css('box-shadow', '');
                this.statusbar.sheetListMenu.items[tab.sheetindex].$el.find('.color').css('background-color', '');
            }
        },

        onZoomShow: function(e){
            if (e.target.classList.contains('disabled')) {
                return false;
            }
        },

        onError: function(id) { // id, level, errData
            if (id == Asc.c_oAscError.ID.LockedWorksheetRename) {
                this.statusbar.update();
            }
        },

        onApiActiveSheetChanged: function (index) {
            this.statusbar.tabMenu.hide();
            this.statusbar.sheetListMenu.hide();
            if (this.statusbar.sheetListMenu.items[index]) {
                this.statusbar.sheetListMenu.clearAll();
                this.statusbar.sheetListMenu.items[index].setChecked(true);
            }
            if (this._sheetViewTip && this._sheetViewTip.isVisible() && this.api.asc_getActiveNamedSheetView && !this.api.asc_getActiveNamedSheetView(index)) { // hide tip when sheet in the default mode
                this._sheetViewTip.hide();
            }
        },

        /**
         * Обработчик обновления списка именованных представлений листа
         */
        onRefreshNamedSheetViewList: function() {
            const views = this.api.asc_getNamedSheetViews();
            let active = false;
            let name = "";
            const me = this;
            
            for (let i = 0; i < views.length; i++) {
                if (views[i].asc_getIsActive()) {
                    active = true;
                    name = views[i].asc_getName();
                    break;
                }
            }
            
            const tab = this.statusbar.tabbar.getAt(this.statusbar.tabbar.getActive());
            if (tab) {
                tab.changeIconState(active, name);
            }

            if (active && !Common.localStorage.getBool("sse-hide-sheet-view-tip") && !Common.Utils.InternalSettings.get("sse-hide-sheet-view-tip")) {
                if (!this._sheetViewTip) {
                    this._sheetViewTip = new Common.UI.SynchronizeTip({
                        target      : $('#editor_sdk'),
                        extCls      : 'no-arrow',
                        text        : this.textSheetViewTipFilters,
                        placement   : 'target'
                    });
                    this._sheetViewTip.on({
                        'dontshowclick': function() {
                            Common.localStorage.setBool("sse-hide-sheet-view-tip", true);
                            Common.Utils.InternalSettings.set("sse-hide-sheet-view-tip", true);
                            this.close();
                            me._sheetViewTip = undefined;
                        },
                        'closeclick': function() {
                            Common.Utils.InternalSettings.set("sse-hide-sheet-view-tip", true);
                            this.close();
                            me._sheetViewTip = undefined;
                        }
                    });
                }
                if (!this._sheetViewTip.isVisible()) {
                    this._sheetViewTip.show();
                }
            } else if (!active && this._sheetViewTip && this._sheetViewTip.isVisible()) {
                this._sheetViewTip.hide();
            }
        },

        /**
         * Обработчик изменения режима просмотра
         * @param {Object} _item Элемент
         * @param {boolean} compact Компактный режим
         * @param {boolean} suppressEvent Подавление события
         */
        onChangeViewMode: function(_item, compact, suppressEvent) {
            this.statusbar.fireEvent('view:compact', [this.statusbar, compact]);
            !suppressEvent && Common.localStorage.setBool('sse-compact-statusbar', compact);
            Common.NotificationCenter.trigger('layout:changed', 'status');
            this.statusbar.onChangeCompact(compact);

            Common.NotificationCenter.trigger('edit:complete', this.statusbar);
        },

        /**
         * Установка заголовка статуса
         * @param {string} text Текст заголовка
         * @param {boolean} force Принудительная установка
         * @param {number} delay Задержка
         * @param {Function} callback Функция обратного вызова
         */
        setStatusCaption: function(text, force, delay, callback) {
            if (this.timerCaption && ( ((new Date()) < this.timerCaption) || text.length==0 ) && !force ) {
                return
            }

            this.timerCaption = undefined;
            if (text.length) {
                this.statusbar.showStatusMessage(text, callback);
                if (delay > 0) {
                    this.timerCaption = (new Date()).getTime() + delay;
                }
            } else {
                this.statusbar.clearStatusMessage();
            }
        },

        protectWorksheet: function() {
            Common.NotificationCenter.trigger('protect:sheet', !this.api.asc_isProtectedSheet());
        },

        /**
         * Получение состояния перетаскивания
         * @returns {boolean} Состояние перетаскивания
         */
        getIsDragDrop: function () {
            const isDragDrop = this.statusbar.tabbar.isDragDrop;
            this.statusbar.tabbar.isDragDrop = false;
            return isDragDrop;
        },

        showDisconnectTip: function () {
            const me = this;
            if (!this.disconnectTip) {
                let target = this.statusbar.getStatusLabel();

                if (target.is(':visible')) {
                    target = target.parent();
                } else if (this.statusbar.isVisible()) {
                    target = this.statusbar.$el;
                } else {
                    target = $(document.body);
                }

                this.disconnectTip = new Common.UI.SynchronizeTip({
                    target  : target,
                    text    : this.textDisconnect,
                    placement: 'top',
                    position: this.statusbar.isVisible() ? undefined : {bottom: 0},
                    showLink: false,
                    style: 'max-width: 310px;'
                });

                this.disconnectTip.on({
                    'closeclick': function() {
                        me.disconnectTip.hide();
                        me.disconnectTip = null;
                    }
                });
            }
            this.disconnectTip.show();
        },

        hideDisconnectTip: function() {
            this.disconnectTip && this.disconnectTip.hide();
            this.disconnectTip = null;
        },
        
        getActiveTab: function() {
            return this.statusbar.tabbar.getActive();
        },

        getSelectTabs: function () {
            const selectTabs = this.statusbar.tabbar.selectTabs;
            const tabIndArr = [];
            
            selectTabs.forEach(function (item) {
                tabIndArr.push(item.sheetindex);
            });
            
            return tabIndArr;
        },

        zoomText        : 'Zoom {0}%',
        errorLastSheet  : 'Workbook must have at least one visible worksheet.',
        errorRemoveSheet: 'Can\'t delete the worksheet.',
        warnDeleteSheet : 'The worksheet maybe has data. Proceed operation?',
        strSheet        : 'Sheet',
        textSheetViewTip: 'You are in Sheet View mode. Filters and sorting are visible only to you and those who are still in this view.',
        textSheetViewTipFilters: 'You are in Sheet View mode. Filters are visible only to you and those who are still in this view.',
        textDisconnect: '<b>Connection is lost</b><br>Trying to connect. Please check connection settings.'
    }, SSE.Controllers.Statusbar || {}));
});