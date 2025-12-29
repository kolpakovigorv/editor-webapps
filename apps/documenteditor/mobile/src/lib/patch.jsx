import React from 'react'; //../../../../../../web-apps/vendor/framework7-react/node_modules/
import { f7, Link } from 'framework7-react';
// import { Link } from '../../../../../../web-apps/vendor/framework7-react/node_modules/framework7-react';
import { set } from 'mobx'; //../../../../../../web-apps/vendor/framework7-react/node_modules/
import { Device } from '../../../../../../web-apps/apps/common/mobile/utils/device';
import {
    AddCommentController,
    EditCommentController
} from "../../../../../../web-apps/apps/common/mobile/lib/controller/collaboration/Comments";

const patch = () => {
    return null
}

patch.isSupportEditFeature = () => {
    /*console.log('word patch loaded');*/
    return true
}

patch.getUndoRedo = opts => {
    return (
        <>
            <Link icon='icon-undo' className={opts.disabledUndo && 'disabled'} onClick={opts.onUndoClick}></Link>
            <Link icon='icon-redo' className={opts.disabledRedo && 'disabled'} onClick={opts.onRedoClick}></Link>
        </>
    )
}

patch.getToolbarOptions = (opts) => {
    return (
        <>
            <Link className={opts.disabled && 'disabled'} id='btn-edit' icon='icon-edit-settings' href={false} onClick={opts.onEditClick}></Link>
            <Link className={opts.disabled && 'disabled'} id='btn-add' icon='icon-plus' href={false} onClick={opts.onAddClick}></Link>
        </>
    )
}

patch.initThemeColors = () => {
    const api = Common.EditorApi.get();

    api.asc_registerCallback('asc_onSendThemeColors', (colors, standart_colors) => {
        Common.Utils.ThemeColor.setColors(colors, standart_colors);
    });
}

patch.initFonts = store => {
    const api = Common.EditorApi.get();

    api.asc_registerCallback('asc_onInitEditorFonts', (fonts, select) => {
        store.initEditorFonts(fonts, select);
    });

    api.asc_registerCallback('asc_onFontFamily', font => {
        store.resetFontName(font);
    });

    api.asc_registerCallback('asc_onFontSize', size => {
        store.resetFontSize(size);
    });

    api.asc_registerCallback('asc_onBold', isBold => {
        store.resetIsBold(isBold);
    });

    api.asc_registerCallback('asc_onItalic', isItalic => {
        store.resetIsItalic(isItalic);
    });

    api.asc_registerCallback('asc_onUnderline', isUnderline => {
        store.resetIsUnderline(isUnderline);
    });

    api.asc_registerCallback('asc_onStrikeout', isStrikeout => {
        store.resetIsStrikeout(isStrikeout);
    });
}

patch.initEditorStyles = store => {
    const api = Common.EditorApi.get();

    api.asc_setParagraphStylesSizes(330, 38);
    api.asc_registerCallback('asc_onInitEditorStyles', styles => {
        store.initEditorStyles(styles);
    });
    api.asc_registerCallback('asc_onParaStyleName', name => {
        store.changeParaStyleName(name);
    });
}

patch.initFocusObjects = store => {
    const api = Common.EditorApi.get();

    api.asc_registerCallback('asc_onFocusObject', objects => {
        store.resetFocusObjects(objects);
    });

    store.intf = {}
    store.intf.filterFocusObjects = () => {
        const _settings = [];

        for (let o of store._focusObjects) {
            let type = o.get_ObjectType();
            if (Asc.c_oAscTypeSelectElement.Paragraph === type) {
                _settings.push('text', 'paragraph');
            } else if (Asc.c_oAscTypeSelectElement.Table === type) {
                _settings.push('table');
            } else if (Asc.c_oAscTypeSelectElement.Image === type) {
                if (o.get_ObjectValue().get_ChartProperties()) {
                    // Exclude shapes if chart exist
                    let si = _settings.indexOf('shape');
                    si < 0 ? _settings.push('chart') : _settings.splice(si,1,'chart');
                } else if (o.get_ObjectValue().get_ShapeProperties() && !_settings.includes('chart')) {
                    _settings.push('shape');
                } else {
                    _settings.push('image');
                }
            } else if (Asc.c_oAscTypeSelectElement.Hyperlink === type) {
                _settings.push('hyperlink');
            } else if (Asc.c_oAscTypeSelectElement.Header === type) {
                _settings.push('header');
            }
        }

        return _settings.filter((value, index, self) => self.indexOf(value) === index);
    }

    store.intf.getHeaderObject = () => {
        const headers = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() == Asc.c_oAscTypeSelectElement.Header) {
                headers.push(object);
            }
        }
        if (headers.length > 0) {
            const object = headers[headers.length - 1]; // get top
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    }

    store.intf.getParagraphObject = () => {
        const paragraphs = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() === Asc.c_oAscTypeSelectElement.Paragraph) {
                paragraphs.push(object);
            }
        }
        if (paragraphs.length > 0) {
            const object = paragraphs[paragraphs.length - 1]; // get top
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    }

    store.intf.getShapeObject = () => {
        const shapes = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() === Asc.c_oAscTypeSelectElement.Image) {
                if (object.get_ObjectValue() && object.get_ObjectValue().get_ShapeProperties()) {
                    shapes.push(object);
                }
            }
        }
        if (shapes.length > 0) {
            const object = shapes[shapes.length - 1]; // get top
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    }

    store.intf.getImageObject = () => {
        const images = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() == Asc.c_oAscTypeSelectElement.Image) {
                const imageObject = object.get_ObjectValue();
                if (imageObject && imageObject.get_ShapeProperties() === null && imageObject.get_ChartProperties() === null) {
                    images.push(object);
                }
            }
        }
        if (images.length > 0) {
            const object = images[images.length - 1]; // get top
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    }

    store.intf.getTableObject = () => {
        const tables = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() == Asc.c_oAscTypeSelectElement.Table) {
                tables.push(object);
            }
        }
        if (tables.length > 0) {
            const object = tables[tables.length - 1]; // get top table
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    }

    store.intf.getChartObject = () => {
        const charts = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() == Asc.c_oAscTypeSelectElement.Image) {
                if (object.get_ObjectValue() && object.get_ObjectValue().get_ChartProperties()) {
                    charts.push(object);
                }
            }
        }
        if (charts.length > 0) {
            const object = charts[charts.length - 1]; // get top table
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    }

    store.intf.getLinkObject = () => {
        const links = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() == Asc.c_oAscTypeSelectElement.Hyperlink) {
                links.push(object);
            }
        }
        if (links.length > 0) {
            const object = links[links.length - 1]; // get top
            return  object.get_ObjectValue();
        } else {
            return undefined;
        }
    }
}

patch.initTableTemplates = store => {
    const api = Common.EditorApi.get();
    api.asc_registerCallback('asc_onInitTableTemplates', templates => store.initTableTemplates(templates));
}

patch.updateChartStyles = (chart, objects) => {
    const api = Common.EditorApi.get();
    api.asc_registerCallback('asc_onUpdateChartStyles', () => {
        if (chart.chartObject && chart.chartObject.get_ChartProperties()) {
            chart.updateChartStyles(api.asc_getChartPreviews(objects.chartObject.get_ChartProperties().getType()));
        }
    });
};

patch.ContextMenu = {
    mapMenuItems: controller => {
        const { t } = controller.props;
        const _t = t("ContextMenu", {returnObjects: true});
        const { isEdit, canViewComments, canReview, isDisconnected, displayMode, dataDoc, isViewer } = controller.props;

        const api = Common.EditorApi.get();
        const inToc = api.asc_GetTableOfContentsPr(true);
        const stack = api.getSelectedElements();
        const canCopy = api.can_CopyCut();
        const isDisplayMode = displayMode !== 'markup';
        const inControl = api.asc_IsContentControl();
        const controlProps = inControl ? api.asc_GetContentControlProperties() : null;
        const lockType = controlProps ? controlProps.get_Lock() : Asc.c_oAscSdtLockType.Unlocked;
        const lockedRemove = lockType == Asc.c_oAscSdtLockType.SdtContentLocked || lockType == Asc.c_oAscSdtLockType.SdtLocked;

        let itemsIcon = [],
            itemsText = [];

        if (canCopy) {
            itemsIcon.push({
                event: 'copy',
                icon: 'icon-copy'
            });
        }

        let isText = false,
            isTable = false,
            isImage = false,
            isChart = false,
            isShape = false,
            isLink = false,
            lockedText = false,
            lockedTable = false,
            lockedImage = false,
            lockedHeader = false;

        stack.forEach(item => {
            const objectType = item.get_ObjectType(),
                objectValue = item.get_ObjectValue();

            if ( objectType == Asc.c_oAscTypeSelectElement.Header ) {
                lockedHeader = objectValue.get_Locked();
            } else
            if ( objectType == Asc.c_oAscTypeSelectElement.Paragraph ) {
                lockedText = objectValue.get_Locked();
                isText = true;
            } else
            if ( objectType == Asc.c_oAscTypeSelectElement.Image ) {
                lockedImage = objectValue.get_Locked();
                if ( objectValue && objectValue.get_ChartProperties() ) {
                    isChart = true;
                } else
                if ( objectValue && objectValue.get_ShapeProperties() ) {
                    isShape = true;
                } else {
                    isImage = true;
                }
            } else
            if ( objectType == Asc.c_oAscTypeSelectElement.Table ) {
                lockedTable = objectValue.get_Locked();
                isTable = true;
            } else
            if ( objectType == Asc.c_oAscTypeSelectElement.Hyperlink ) {
                isLink = true;
            }
        });

        if (stack.length > 0) {
            const swapItems = function(items, indexBefore, indexAfter) {
                items[indexAfter] = items.splice(indexBefore, 1, items[indexAfter])[0];
            };

            if (isEdit && !isDisconnected) {
                if (!lockedText && !lockedTable && !lockedImage && !lockedHeader && canCopy && !isDisplayMode && (!isViewer || dataDoc.fileType === 'oform')) {
                    itemsIcon.push({
                        event: 'cut',
                        icon: 'icon-cut'
                    });

                    // Swap 'Copy' and 'Cut'
                    swapItems(itemsIcon, 0, 1);
                }

                if (!lockedText && !lockedTable && !lockedImage && !lockedHeader && dataDoc.fileType !== 'oform' && !isDisplayMode && (!isViewer || dataDoc.fileType === 'oform')) {
                    itemsIcon.push({
                        event: 'paste',
                        icon: 'icon-paste'
                    });
                }

                if (isTable && api.CheckBeforeMergeCells() && !lockedTable && !lockedHeader && !isDisplayMode && !isViewer) {
                    itemsText.push({
                        caption: _t.menuMerge,
                        event: 'merge'
                    });
                }

                if (isTable && api.CheckBeforeSplitCells() && !lockedTable && !lockedHeader && !isDisplayMode && !isViewer) {
                    itemsText.push({
                        caption: _t.menuSplit,
                        event: 'split'
                    });
                }

                if (!lockedText && !lockedTable && !lockedImage && !lockedHeader && !isDisplayMode && !lockedRemove && !isViewer) {
                    itemsText.push({
                        caption: _t.menuDelete,
                        event: 'delete'
                    });
                }

                if (isTable && !lockedTable && !lockedText && !lockedHeader && !isDisplayMode && !isViewer) {
                    itemsText.push({
                        caption: _t.menuDeleteTable,
                        event: 'deletetable'
                    });
                }

                if (!lockedText && !lockedTable && !lockedImage && !lockedHeader && !isDisplayMode && !isViewer) {
                    itemsText.push({
                        caption: _t.menuEdit,
                        event: 'edit'
                    });
                }

                if (!!api.can_AddHyperlink() && !lockedHeader && !isDisplayMode && !isViewer) {
                    itemsText.push({
                        caption: _t.menuAddLink,
                        event: 'addlink'
                    });
                }

                if (canReview && !isDisplayMode && !isViewer) {
                    if (controller.inRevisionChange) {
                        itemsText.push({
                            caption: _t.menuReviewChange,
                            event: 'reviewchange'
                        });
                    } else {
                        itemsText.push({
                            caption: _t.menuReview,
                            event: 'review'
                        });
                    }
                }

                if (controller.isComments && canViewComments && !isDisplayMode) {
                    itemsText.push({
                        caption: _t.menuViewComment,
                        event: 'viewcomment'
                    });
                }

                const isObject = isShape || isChart || isImage || isTable;
                const hideAddComment = !canViewComments || api.can_AddQuotedComment() === false || lockedText || lockedTable || lockedImage || lockedHeader || (!isText && isObject);

                if (!hideAddComment && !isDisplayMode && !isViewer) {
                    itemsText.push({
                        caption: _t.menuAddComment,
                        event: 'addcomment'
                    });
                }

                // bullets & numbering
                let listId = api.asc_GetCurrentNumberingId();

                if (listId !== null && !isViewer) {
                    let numLvl = api.asc_GetNumberingPr(listId).get_Lvl(api.asc_GetCurrentNumberingLvl()),
                        format = numLvl.get_Format(),
                        start = api.asc_GetCalculatedNumberingValue();

                    if (numLvl.get_Start() != start) {
                        itemsText.push({
                            caption: format == Asc.c_oAscNumberingFormat.Bullet ? _t.menuSeparateList : _t.menuStartNewList,
                            event: 'startNumbering'
                        });
                    }

                    if(format != Asc.c_oAscNumberingFormat.Bullet) {
                        itemsText.push({
                            caption: _t.menuStartNumberingFrom,
                            event: 'startNumberingFrom'
                        });
                    }

                    itemsText.push({
                        caption: format == Asc.c_oAscNumberingFormat.Bullet ? _t.menuJoinList : _t.menuContinueNumbering,
                        event: 'continueNumbering'
                    });
                }
            }
        }

        if (isLink) {
            itemsText.push({
                caption: _t.menuOpenLink,
                event: 'openlink'
            });
        }

        if(inToc && isEdit && !isViewer) {
            itemsText.push({
                caption: t('ContextMenu.textRefreshEntireTable'),
                event: 'refreshEntireTable'
            });
            itemsText.push({
                caption: t('ContextMenu.textRefreshPageNumbersOnly'),
                event: 'refreshPageNumbers'
            });
        }

        if (Device.phone && itemsText.length > 2) {
            controller.extraItems = itemsText.splice( 2,itemsText.length, {
                caption: _t.menuMore,
                event: 'showActionSheet'
            });
        } else if (itemsText.length > 4) {
            controller.extraItems = itemsText.splice(3 ,itemsText.length, {
                caption: _t.menuMore,
                event: 'showActionSheet'
            });
        }

        return itemsIcon.concat(itemsText);
    },
    handleMenuItemClick: (controller, action) => {
        const api = Common.EditorApi.get();
        const { t } = controller.props;
        const _t = t("ContextMenu", {returnObjects: true});

        const onTableContentsUpdate = (type, currentTOC) => {
            let props = api.asc_GetTableOfContentsPr(currentTOC);
    
            if (props) {
                if (currentTOC && props)
                    currentTOC = props.get_InternalClass();
                api.asc_UpdateTableOfContents(type == 'pages', currentTOC);
            }
        };

        let listId = api.asc_GetCurrentNumberingId(), numLvl, format;

        if(listId) {
            numLvl = api.asc_GetNumberingPr(listId).get_Lvl(api.asc_GetCurrentNumberingLvl());
            format = numLvl.get_Format();
        }

        switch (action) {
            case 'cut':
                return api.Cut();

            case 'paste':
                return api.Paste();

            case 'addcomment':
                Common.Notifications.trigger('addcomment');
                break;

            case 'merge':
                api.MergeCells();
                break;

            case 'delete':
                api.asc_Remove();
                break;

            case 'deletetable':
                api.remTable();
                break;

            case 'split':
                controller.showSplitModal();
                break;

            case 'edit':
                setTimeout(() => {
                    controller.props.openOptions('edit');
                }, 400);
                break;

            case 'addlink':
                setTimeout(() => {
                    controller.props.openOptions('add', 'link');
                }, 400);
                break;

            case 'startNumbering':
                api.asc_RestartNumbering( api.asc_GetNumberingPr(listId).get_Lvl(api.asc_GetCurrentNumberingLvl()).get_Start());
                break;

            case 'startNumberingFrom':
            let stepper;

            const parseLetter = (value) => {
                value = parseInt(value);
                let n = Math.ceil(value / 26),
                    code = String.fromCharCode((value-1) % 26 + "A".charCodeAt(0)),
                    result = '';

                for (let i=0; i<n; i++ ) {
                    result += code;
                }

                return result;
            };

            const parseRoman = (value) => {
                value = parseInt(value);
                let result = '',
                digits = [
                    ['M',  1000],
                    ['CM', 900],
                    ['D',  500],
                    ['CD', 400],
                    ['C',  100],
                    ['XC', 90],
                    ['L',  50],
                    ['XL', 40],
                    ['X',  10],
                    ['IX', 9],
                    ['V',  5],
                    ['IV', 4],
                    ['I',  1]
                ];

                let val = digits[0][1],
                    div = Math.floor(value / val),
                    n = 0;

                for (let i=0; i<div; i++)
                    result += digits[n][0];
                    value -= div * val;
                    n++;

                while (value>0) {
                    val = digits[n][1];
                    div = value - val;
                    if (div>=0) {
                        result += digits[n][0];
                        value = div;
                    } else
                        n++;
                }

                return result;
            }
            
            const onFormatSelect = (value) => {
                switch(format) {
                    case Asc.c_oAscNumberingFormat.UpperRoman: // I, II, III, ...
                        stepper.$inputEl[0].value = parseRoman(value);
                        break;
                    case Asc.c_oAscNumberingFormat.LowerRoman: // i, ii, iii, ...
                        stepper.$inputEl[0].value = parseRoman(value).toLocaleLowerCase();
                        break;
                    case Asc.c_oAscNumberingFormat.UpperLetter: // A, B, C, ...
                        stepper.$inputEl[0].value = parseLetter(value);
                        break;
                    case Asc.c_oAscNumberingFormat.LowerLetter: // A, B, C, ...
                        stepper.$inputEl[0].value = parseLetter(value).toLocaleLowerCase();
                        break;
                    default: // 1, 2, 3, ...
                        stepper.$inputEl[0].value = value;
                        break;
                };
            };

                f7.dialog.create({
                    title: _t.textNumberingValue,
                    content:
                    `<div class="content-block stepper-block">
                        <div class="stepper stepper-large">
                            <div class="stepper-button-minus">
                            ${Device.android ? '<custom-icon cls="icon icon-expand-down"></custom-icon>' : '-'}
                            </div>
                            <div class="stepper-input-wrap">
                                <input type="text" readonly />
                            </div>
                            <div class="stepper-button-plus">
                                ${Device.android ? '<custom-icon cls="icon icon-expand-up"></custom-icon>' : '+'}
                            </div>
                        </div>
                    </div>`,
                    buttons: [
                        {
                            text: _t.textOk,
                            bold: true,
                            onClick: () => {
                                api.asc_RestartNumbering(stepper.value);
                            }
                        },
                        {
                            text: _t.textCancel
                        }
                    ],
                    on: {
                        open: () => {
                            stepper = f7.stepper.create ({ el: '.stepper',  value: api.asc_GetCalculatedNumberingValue()});
                            stepper.on('change', () => onFormatSelect(stepper.value));
                            onFormatSelect(stepper.value);
                        },
                    }
                }).open();
                break;
            
            case 'continueNumbering':
                api.asc_ContinueNumbering();
                break;

            case 'refreshEntireTable':
                onTableContentsUpdate('all');
                break;

            case 'refreshPageNumbers':
                onTableContentsUpdate('pages');
                break;

            default: return false;
        }

        return true;
    },
}

patch.getEditCommentControllers = () => {
    return (
        <>
            <AddCommentController />
            <EditCommentController />
        </>
    )
}


const EditorUIController = patch;
export default EditorUIController;