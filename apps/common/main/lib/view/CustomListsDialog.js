/*
 * R7-Office
 * Copyright © 2024 JSC "R7" r7-office.ru
 */

/**
 * @typedef {{ value: string; type: number }} Rec
 * @typedef {{ attributes: Rec }} StoreRec
 *
 * @typedef {Object} CultureInfo
 * @property {string[]} DayNames
 * @property {string[]} AbbreviatedDayNames
 * @property {string[]} MonthNames
 * @property {string[]} AbbreviatedMonthNames
 **/

'use strict';

define([
	'common/main/lib/component/Window',
	'common/main/lib/component/ListView',
	'common/main/lib/component/TextareaField',
	'common/main/lib/component/InputField',
	'spreadsheeteditor/main/app/view/CellRangeDialog'
], function (Window, ListView, TextareaField, InputField, CellRangeDialog) {
	const LIST_ITEM_TYPE = {
		new: 0,
		default: 1,
		custom: 2
	};

	/**
	 * @param {HTMLTextAreaElement} textarea
	 * @param {number} direction
	 */
	function moveSelectedLines(textarea, direction) {
		const separator = '\n';
		const text = textarea.value;
		const lines = text.split(separator);
		const startLine = text.substring(0, textarea.selectionStart).split(separator).length - 1;
		const endLine = text.substring(0, textarea.selectionEnd).split(separator).length - 1;

		if ((direction === -1 && startLine === 0) || (direction === 1 && endLine === lines.length - 1)) {
			return;
		}

		const linesToMove = lines.splice(startLine, endLine - startLine + 1);
		lines.splice(startLine + direction, 0, ...linesToMove);
		textarea.value = lines.join(separator);

		const newStartLine = startLine + direction;
		const newEndLine = endLine + direction;
		const newStart = lines.slice(0, newStartLine).join(separator).length + (newStartLine > 0 ? 1 : 0);
		const newEnd = lines.slice(0, newEndLine + 1).join(separator).length;
		textarea.setSelectionRange(newStart, newEnd);

		textarea.focus();
	}

	function CustomListsDialog() {}

	CustomListsDialog.prototype.initialize = function (params) {
		this.api = params.api;
		/** @type {(type: string, value: string) => void | null} */
		this.handler = params.handler;
		this.parent = params.parent;

		const hintSeparator = AscCommon.translateManager.translateArr(
			'To separate the list items use %1',
			AscCommon.translateManager.translate('Enter').toUpperCase()
		);

		const hintMove = AscCommon.translateManager.translateArr(
			'To move selected lines up/down use %1',
			Common.Utils.String.platformKey(`Alt + ${AscCommon.translateManager.translate('Arrow Up/Arrow Down')}`, '{0}')
		);

		const template = `
			<div class="flex-col col-spacing">
				<div class="flex-row row-spacing">
					<label class="flex-1 flex-col col-spacing-sm">
						<span>${Common.Locale.translate('List entries')}</span>
						<div id="cl-entires"></div>
					</label>
					<div class="flex-col flex-center col-spacing">
						<button id="cl-add" type="button" class="btn btn-text-default btn-fit">
							${Common.Locale.translate('Add')}
						</button>
						<button id="cl-delete" type="button" class="btn btn-text-default btn-fit">
							${Common.Locale.translate('Delete')}
						</button>
					</div>
					<label class="flex-1 flex-col col-spacing-sm no-overflow">
						<span>${Common.Locale.translate('Custom lists')}</span>
						<div id="cl-lists" class="range-tableview input-group-nr flex-1"></div>
					</label>
				</div>
				<span>${hintSeparator}</span>
				<span>${hintMove}</span>
				<label class="flex-1 flex-row row-spacing">
					<span class="align-self-center">${Common.Locale.translate('Import list from cells')}</span>
					<div id="cl-import-list" class="flex-1 input-row"></div>
					<button id="cl-import" type="button" class="btn btn-text-default btn-fit">
						${Common.Locale.translate('Import')}
					</button>
				</label>
			</div>
		`;

		const options = {
			width: 600,
			header: true,
			title: Common.Locale.translate('Custom Lists'),
			cls: 'modal-dlg flex-col',
			buttons: this.handler ? ['ok', 'cancel'] : ['close']
		};
		options.tpl = _.template(template)(options);
		Window.prototype.initialize.call(this, options);
	};

	CustomListsDialog.prototype.render = function () {
		Window.prototype.render.call(this);

		this.entriesText = new TextareaField({
			el: this.find('#cl-entires'),
			textareaStyle: 'height: 250px',
			wrap: false
		});
		this.entriesText._input.on('keydown', this.onEntriesKeyDown.bind(this));

		this.addBtn = new Common.UI.Button({ el: this.find('#cl-add') });
		this.addBtn.on('click', this.onAdd.bind(this));

		this.deleteBtn = new Common.UI.Button({ el: this.find('#cl-delete') });
		this.deleteBtn.on('click', this.onDelete.bind(this));

		this.listsList = new ListView({
			el: this.find('#cl-lists'),
			cls: 'dbl-clickable',
			simpleAddMode: true,
			tabindex: 1,
			itemTemplate: _.template('<div class="list-item text-ellipsis"><%- value %></div>')
		});
		this.listsList.on('item:click', this.onListsItemClick.bind(this));
		if (this.handler) {
			this.listsList.on('item:dblclick', this.onListsItemDblClick.bind(this));
		}

		this.importRangeInput = new InputField.InputFieldBtn({
			el: $('#cl-import-list'),
			name: 'range',
			style: 'width: 100%;',
			btnHint: Common.Locale.translate('Select data'),
			allowBlank: true,
			validateOnChange: true,
			validate: this.validateImportRangeValue.bind(this)
		});
		this.importRangeInput.on('button:click', this.onSelectData.bind(this));

		this.importRange = this.api.asc_getActiveRangeStr(Asc.referenceType.A, true);
		this.importRangeInput.setValue(this.importRange);

		this.importBtn = new Common.UI.Button({ el: this.find('#cl-import') });
		this.importBtn.on('click', this.onImport.bind(this));

		this.find('.dlg-btn').on('click', this.onDlgBtnClick.bind(this));

		this.refreshLists();
		this.setListType(LIST_ITEM_TYPE.new);
	};

	/**
	 * @param {string} value
	 * @returns {boolean}
	 */
	CustomListsDialog.prototype.validateImportRangeValue = function (value) {
		if (!value) {
			return true;
		}
		const range = this.api.GetRange(value);
		return range == null ? Common.Locale.translate('Invalid cells range') : true;
	};

	/**
	 * @param {number} type
	 */
	CustomListsDialog.prototype.setListType = function (type) {
		const isNew = type === LIST_ITEM_TYPE.new;
		const isDefault = type === LIST_ITEM_TYPE.default;
		this.addBtn.setCaption(isNew ? Common.Locale.translate('Add') : Common.Locale.translate('Modify'));
		this.addBtn.setDisabled(isDefault);
		this.deleteBtn.setDisabled(isNew || isDefault);
		this.entriesText.setDisabled(isDefault);
	};

	/**
	 * @param {string} [listToSelect]
	 */
	CustomListsDialog.prototype.refreshLists = function (listToSelect) {
		if (!listToSelect) {
			/** @type {StoreRec | undefined} */
			let selectedRec = this.listsList.getSelectedRec();
			if (selectedRec) {
				listToSelect = selectedRec.attributes.value;
			}
		}

		/** @type {Rec[]} */
		let recs = [];

		recs.push({ value: Common.Locale.translate('NEW LIST'), type: LIST_ITEM_TYPE.new });

		/** @type {string[]} */
		let lists = AscCommonExcel.getDefaultSortLists();
		for (let i = 0; i < lists.length; i++) {
			recs.push({ value: lists[i], type: LIST_ITEM_TYPE.default });
		}

		/** @type {string[]} */
		lists = AscCommonExcel.getCustomSortLists();
		for (let i = 0; i < lists.length; i++) {
			recs.push({ value: lists[i], type: LIST_ITEM_TYPE.custom });
		}

		this.listsList.store.reset(recs);

		let recToSelect = listToSelect && this.listsList.store.findWhere({ value: listToSelect });
		if (recToSelect) {
			this.listsList.selectRecord(recToSelect);
		} else {
			this.listsList.selectByIndex(0, true);
		}
	};

	CustomListsDialog.prototype.onAdd = function () {
		/** @type {StoreRec} */
		let rec = this.listsList.getSelectedRec();
		if (!rec || rec.attributes.type === LIST_ITEM_TYPE.default) {
			return;
		}

		/** @type {string} */
		let value = this.entriesText.getValue();
		let list = value.replace(/\s*\n\s*/g, ', ');
		if (!list.length) {
			return;
		}

		if (rec.attributes.type === LIST_ITEM_TYPE.custom) {
			AscCommonExcel.deleteCustomSortList(rec.attributes.value);
		}
		AscCommonExcel.addCustomSortList(list);
		this.refreshLists(list);
		this.setListType(LIST_ITEM_TYPE.custom);
	};

	CustomListsDialog.prototype.onDelete = function () {
		/** @type {StoreRec} */
		let rec = this.listsList.getSelectedRec();
		if (!rec) {
			return;
		}

		Common.UI.warning({
			title: Common.Locale.translate('Alert'),
			msg: Common.Locale.translate('List will be permanently deleted.'),
			buttons: ['ok', 'cancel'],
			primary: 'ok',
			callback: (btn) => {
				if (btn !== 'ok') {
					return;
				}
				AscCommonExcel.deleteCustomSortList(rec.attributes.value);
				this.refreshLists();
				this.setListType(LIST_ITEM_TYPE.new);
			}
		});
	};

	/**
	 * @param {StoreRec} rec
	 */
	CustomListsDialog.prototype.onListsItemClick = function (_picker, _item, rec, _e) {
		const type = rec.attributes.type;

		let value = '';
		if (type !== LIST_ITEM_TYPE.new) {
			value = rec.attributes.value.replace(/\s*,\s*/g, '\n');
		}

		this.entriesText.setValue(value);
		this.setListType(type);
	};

	/**
	 * @param {StoreRec} rec
	 */
	CustomListsDialog.prototype.onListsItemDblClick = function (_picker, _item, rec, _e) {
		this.handler('ok', rec.attributes.value);
		this.close();
	};

	/**
	 * @param {string | { currentTarget: {attributes: { result: { value:string } } } }} event
	 */
	CustomListsDialog.prototype.onDlgBtnClick = function (event) {
		if (this.handler) {
			const action = typeof event === 'string' ? event : event.currentTarget.attributes.result.value;
			if (action === 'ok') {
				this.onAdd();
			}
			/** @type {StoreRec} */
			const rec = this.listsList.getSelectedRec();
			this.handler(action, rec ? rec.attributes.value : undefined);
		}
		this.close();
	};

	CustomListsDialog.prototype.onSelectData = function () {
		const offset = this.$window.offset();
		this.hide();
		this.parent.hide();

		const handler = (dlg, result) => {
			if (result === 'ok') {
				this.importRangeInput.setValue(dlg.getSettings());
				this.importRangeInput.checkValidate();
			}
		};

		const dlg = new CellRangeDialog({ handler });
		dlg.on('close', () => {
			this.parent.show();
			this.show();
			setTimeout(() => this.importRangeInput.focus(), 1);
		});
		dlg.show(offset.left + 160, offset.top + 125);
		dlg.setSettings({
			api: this.api,
			range: this.importRangeInput.getValue(),
			validate: this.validateImportRangeValue.bind(this)
		});
	};

	CustomListsDialog.prototype.onImport = function () {
		const rangeVal = this.importRangeInput.getValue();
		const range = this.api.GetRange(rangeVal);
		if (!range) {
			return;
		}

		let entries = '';
		/** @type {string[][]} */
		const text = range.GetText();
		if (typeof text === 'string') {
			entries = text;
		} else {
			for (let y = 0; y < text.length; y++) {
				const row = text[y];
				for (let x = 0; x < row.length; x++) {
					if (entries.length) {
						entries += '\n';
					}
					entries += row[x];
				}
			}
		}
		this.listsList.selectByIndex(0, true);
		this.entriesText.setValue(entries);
		this.onAdd();
	};

	CustomListsDialog.prototype.onEntriesKeyDown = function (event) {
		const up = event.key === 'ArrowUp';
		const down = event.key === 'ArrowDown';
		if (event.altKey && (up || down)) {
			event.preventDefault();
			moveSelectedLines(this.entriesText._input[0], up ? -1 : 1);
		}
	};

	return Window.extend(new CustomListsDialog());
});
