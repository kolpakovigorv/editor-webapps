
import React from 'react'; // ../../../../../../web-apps/vendor/framework7-react/node_modules/
import { Link } from 'framework7-react'; // ../../../../../../web-apps/vendor/framework7-react/node_modules/
import { set } from 'mobx'; // ../../../../../../web-apps/vendor/framework7-react/node_modules/
import { Device } from '../../../../../../web-apps/apps/common/mobile/utils/device'; // 

const patch = () => {
    return null
}

patch.isSupportEditFeature = () => {
    /*console.log('word patch loaded');*/
    return true
}

patch.toolbarOptions = {
    getUndoRedo: opts => {
        return (
            <>
                <Link icon='icon-undo' className={opts.disabledUndo && 'disabled'} onClick={opts.onUndoClick}></Link>
                <Link icon='icon-redo' className={opts.disabledRedo && 'disabled'} onClick={opts.onRedoClick}></Link>
            </>
        )
    },
    getEditOptions: opts => {
        return (
            <>
                <Link className={(opts.disabled || (opts.focusOn === 'obj' && opts.wsProps.Objects && opts.isShapeLocked)) && 'disabled'} id='btn-edit' icon='icon-edit-settings' href={false} onClick={opts.onEditClick}></Link>
                <Link className={(opts.disabled || (opts.focusOn === 'obj' && opts.wsProps.Objects) || (opts.focusOn === 'cell' && (opts.wsProps.InsertHyperlinks && opts.wsProps.Objects && opts.wsProps.Sort))) && 'disabled'} id='btn-add' icon='icon-plus' href={false} onClick={opts.onAddClick}></Link>
            </>
        )
    }
}

patch.initThemeColors = () => {
    const api = Common.EditorApi.get();

    api.asc_registerCallback('asc_onSendThemeColors', (colors, standart_colors) => {
        Common.Utils.ThemeColor.setColors(colors, standart_colors);
    });
}

patch.initCellInfo = props => {
    const api = Common.EditorApi.get();

    const storeFocusObjects = props.storeFocusObjects;
    const storeCellSettings = props.storeCellSettings;
    const storeTextSettings = props.storeTextSettings;
    const storeChartSettings = props.storeChartSettings;

    api.asc_registerCallback('asc_onSelectionChanged', cellInfo => {
        storeFocusObjects.resetCellInfo(cellInfo);
        storeFocusObjects.setIsLocked(cellInfo); // for disable edit controls in toolbar
        storeCellSettings.initCellSettings(cellInfo);
        storeTextSettings.initTextSettings(cellInfo);

        let selectedObjects = api.asc_getGraphicObjectProps();

        if(selectedObjects.length > 0) {
            storeFocusObjects.resetFocusObjects(selectedObjects);
            if (storeFocusObjects.focusOn !== 'obj')
                storeFocusObjects.changeFocus(true);

            // Chart Settings

            if (storeFocusObjects.chartObject) {
                storeChartSettings.updateChartStyles(api.asc_getChartPreviews(storeFocusObjects.chartObject.get_ChartProperties().getType()));
            }
        } else {
            if (storeFocusObjects.focusOn !== 'cell')
                storeFocusObjects.changeFocus(false);
        }
    });

    let store = storeFocusObjects;
    store.intf = {};
    store.intf.getSelections = () => {
        const _selections = [];

        let isCell, isRow, isCol, isAll, isChart, isImage, isTextShape, isShape, isTextChart,
            selType             = store._cellInfo.asc_getSelectionType(),
            isObjLocked         = false;

        switch (selType) {
            case Asc.c_oAscSelectionType.RangeCells:    isCell  = true; break;
            case Asc.c_oAscSelectionType.RangeRow:      isRow   = true; break;
            case Asc.c_oAscSelectionType.RangeCol:      isCol   = true; break;
            case Asc.c_oAscSelectionType.RangeMax:      isAll   = true; break;
            case Asc.c_oAscSelectionType.RangeImage:    isImage = true; break;
            case Asc.c_oAscSelectionType.RangeShape:    isShape = true; break;
            case Asc.c_oAscSelectionType.RangeChart:    isChart = true; break;
            case Asc.c_oAscSelectionType.RangeChartText:isTextChart = true; break;
            case Asc.c_oAscSelectionType.RangeShapeText: isTextShape = true; break;
        }

        if (isImage || isShape || isChart) {
            isImage = isShape = isChart = false;
            let has_chartprops = false;
            let selectedObjects = Common.EditorApi.get().asc_getGraphicObjectProps();

            for (let i = 0; i < selectedObjects.length; i++) {
                if (selectedObjects[i].asc_getObjectType() == Asc.c_oAscTypeSelectElement.Image) {
                    const elValue = selectedObjects[i].asc_getObjectValue();
                    isObjLocked = isObjLocked || elValue.asc_getLocked();
                    const shapeProps = elValue.asc_getShapeProperties();

                    if (shapeProps) {
                        if (shapeProps.asc_getFromChart()) {
                            isChart = true;
                        } else {
                            isShape = true;

                        }
                    } else if (elValue.asc_getChartProperties()) {
                        isChart = true;
                        has_chartprops = true;
                    } else {
                        isImage = true;
                    }
                }
            }
        } else if (isTextShape || isTextChart) {
            const selectedObjects = Common.EditorApi.get().asc_getGraphicObjectProps();
            let isEquation = false;

            for (var i = 0; i < selectedObjects.length; i++) {
                const elType = selectedObjects[i].asc_getObjectType();
                if (elType == Asc.c_oAscTypeSelectElement.Image) {
                    const value = selectedObjects[i].asc_getObjectValue();
                    isObjLocked = isObjLocked || value.asc_getLocked();
                } else if (elType == Asc.c_oAscTypeSelectElement.Paragraph) {
                } else if (elType == Asc.c_oAscTypeSelectElement.Math) {
                    isEquation = true;
                }
            }
        }
        if (isChart || isTextChart) {
            _selections.push('chart');

            if (isTextChart) {
                _selections.push('text');
            }
        } else if ((isShape || isTextShape) && !isImage) {
            _selections.push('shape');

            if (isTextShape) {
                _selections.push('text');
            }
        } else if (isImage) {
            _selections.push('image');

            if (isShape) {
                _selections.push('shape');
            }
        } else {
            _selections.push('cell');

            if (store._cellInfo.asc_getHyperlink()) {
                _selections.push('hyperlink');
            }
        }
        return _selections;
    };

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
    };

    store.intf.getImageObject = () => {
        const images = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() === Asc.c_oAscTypeSelectElement.Image) {
                images.push(object);
            }
        }
        if (images.length > 0) {
            const object = images[images.length - 1]; // get top
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    };

    store.intf.getChartObject = () => {
        const charts = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() === Asc.c_oAscTypeSelectElement.Image) {
                if (object.get_ObjectValue() && object.get_ObjectValue().get_ChartProperties()) {
                    charts.push(object);
                }
            }
        }
        if (charts.length > 0) {
            const object = charts[charts.length - 1]; // get top
            return object.get_ObjectValue();
        } else {
            return undefined;
        }
    };

}

patch.initEditorStyles = store => {
    const api = Common.EditorApi.get();

    api.asc_registerCallback('asc_onInitEditorStyles', styles => {
        store.initCellStyles(styles);
    });
}

patch.initFonts = props => {
    const api = Common.EditorApi.get();

    const storeCellSettings = props.storeCellSettings;
    const storeTextSettings = props.storeTextSettings;

    api.asc_registerCallback('asc_onInitEditorFonts', (fonts, select) => {
        storeCellSettings.initEditorFonts(fonts, select);
        storeTextSettings.initEditorFonts(fonts, select);
    });

    api.asc_registerCallback('asc_onEditorSelectionChanged', fontObj => {
        storeCellSettings.initFontSettings(fontObj);
        storeTextSettings.initFontSettings(fontObj);
    });
}

patch.ContextMenu = {
    mapMenuItems: controller => {
        const { t } = controller.props;
        const _t = t("ContextMenu", {returnObjects: true});
        const {canViewComments, isDisconnected, wsProps, wsLock} = controller.props;

        const api = Common.EditorApi.get();
        const cellinfo = api.asc_getCellInfo();
        const inPivot = !!cellinfo.asc_getPivotTableInfo();

        const itemsIcon = [];
        const itemsText = [];

        let iscellmenu, isrowmenu, iscolmenu, isallmenu, ischartmenu, isimagemenu, istextshapemenu, isshapemenu, istextchartmenu;
        let iscelllocked = cellinfo.asc_getLocked();
        const seltype = cellinfo.asc_getSelectionType();
        const xfs = cellinfo.asc_getXfs();
        const hasComments = cellinfo.asc_getComments(); //prohibit adding multiple comments in one cell;

        switch (seltype) {
            case Asc.c_oAscSelectionType.RangeCells:     iscellmenu  = true;     break;
            case Asc.c_oAscSelectionType.RangeRow:       isrowmenu   = true;     break;
            case Asc.c_oAscSelectionType.RangeCol:       iscolmenu   = true;     break;
            case Asc.c_oAscSelectionType.RangeMax:       isallmenu   = true;     break;
            case Asc.c_oAscSelectionType.RangeImage:     isimagemenu = true;     break;
            case Asc.c_oAscSelectionType.RangeShape:     isshapemenu = true;     break;
            case Asc.c_oAscSelectionType.RangeChart:     ischartmenu = true;     break;
            case Asc.c_oAscSelectionType.RangeChartText: istextchartmenu = true; break;
            case Asc.c_oAscSelectionType.RangeShapeText: istextshapemenu = true; break;
        }

        if((isimagemenu || isshapemenu || ischartmenu || istextshapemenu || istextchartmenu) && wsProps.Objects) {
            return [];
        }

        if (!iscelllocked && (isimagemenu || isshapemenu || ischartmenu || istextshapemenu || istextchartmenu)) {
            api.asc_getGraphicObjectProps().every((object) => {
                if (object.asc_getObjectType() == Asc.c_oAscTypeSelectElement.Image) {
                    iscelllocked = object.asc_getObjectValue().asc_getLocked();
                }
                return !iscelllocked;
            });
        }

        if (iscelllocked || api.isCellEdited || isDisconnected) {
            itemsIcon.push({
                event: 'copy',
                icon: 'icon-copy'
            });

        } else {
            itemsIcon.push({
                event: 'cut',
                icon: 'icon-cut'
            });
            itemsIcon.push({
                event: 'copy',
                icon: 'icon-copy'
            });
            itemsIcon.push({
                event: 'paste',
                icon: 'icon-paste'
            });

            if(!inPivot && !wsLock) {
                itemsText.push({
                    caption: _t.menuDelete,
                    event: 'del'
                });
            }

            if (isimagemenu || isshapemenu || ischartmenu ||
                istextshapemenu || istextchartmenu) {
                itemsText.push({
                    caption: _t.menuEdit,
                    event: 'edit'
                });
                if (istextshapemenu && api.asc_canAddShapeHyperlink()) {
                    if (!cellinfo.asc_getHyperlink() && !wsProps.InsertHyperlinks) {
                        itemsText.push({
                            caption: _t.menuAddLink,
                            event: 'addlink'
                        });
                    } else {
                        itemsText.push({
                            caption: _t.menuOpenLink,
                            event: 'openlink'
                        });
                    }
                }
            } else {
                if(iscolmenu) {
                    if(!wsProps.FormatColumns) {
                        itemsText.push({
                            caption: _t.menuHide,
                            event: 'hide'
                        });
                        itemsText.push({
                            caption: _t.menuShow,
                            event: 'show'
                        });
                    }
                } else if(isrowmenu) {
                    if(!wsProps.FormatRows) {
                        itemsText.push({
                            caption: _t.menuHide,
                            event: 'hide'
                        });
                        itemsText.push({
                            caption: _t.menuShow,
                            event: 'show'
                        });
                    }
                } else if (iscellmenu) {
                    if (!iscelllocked) {
                        itemsText.push({
                            caption: _t.menuCell,
                            event: 'edit'
                        });
                    }

                    if ((cellinfo.asc_getMerge() == Asc.c_oAscMergeOptions.None) && !wsProps.FormatCells) {
                        itemsText.push({
                            caption: _t.menuMerge,
                            event: 'merge'
                        });
                    }

                    if ((cellinfo.asc_getMerge() == Asc.c_oAscMergeOptions.Merge) && !wsProps.FormatCells) {
                        itemsText.push({
                            caption: _t.menuUnmerge,
                            event: 'unmerge'
                        });
                    }

                    if(!wsProps.FormatCells) {
                        itemsText.push(xfs.asc_getWrapText() ?
                            {
                                caption: _t.menuUnwrap,
                                event: 'unwrap'
                            } :
                            {
                                caption: _t.menuWrap,
                                event: 'wrap'
                            }
                        );
                    }

                    if (cellinfo.asc_getHyperlink() && !cellinfo.asc_getMultiselect()) {
                        itemsText.push({
                            caption: _t.menuOpenLink,
                            event: 'openlink'
                        });
                    } else if (!cellinfo.asc_getHyperlink() && !cellinfo.asc_getMultiselect() && !inPivot && !wsProps.InsertHyperlinks) {
                        itemsText.push({
                            caption: _t.menuAddLink,
                            event: 'addlink'
                        });
                    }
                }

                itemsText.push({
                    caption: api.asc_getSheetViewSettings().asc_getIsFreezePane() ? _t.menuUnfreezePanes : _t.menuFreezePanes,
                    event: 'freezePanes'
                });

            }

            if (canViewComments) {
                if (hasComments && hasComments.length>0) {
                    itemsText.push({
                        caption: _t.menuViewComment,
                        event: 'viewcomment'
                    });
                } else if (iscellmenu && hasComments && hasComments.length < 1 && !wsProps.Objects) {
                    itemsText.push({
                        caption: _t.menuAddComment,
                        event: 'addcomment'
                    });
                }
            }
        }

        if ( itemsText.length > 2 ) {
            controller.extraItems = itemsText.splice(!Device.phone ? 3 : 2 ,itemsText.length, {
                caption: _t.menuMore,
                event: 'showActionSheet'
            });
        } 

        return itemsIcon.concat(itemsText);
    },
    handleMenuItemClick: (controller, action) => {
        const api = Common.EditorApi.get();
        let info = api.asc_getCellInfo();

        switch (action) {
            case 'cut':
                return api.asc_Cut();

            case 'paste':
                return api.asc_Paste();

            case 'addcomment':
                Common.Notifications.trigger('addcomment');
                break;

            case 'del':
                if(api) {
                    switch(api.asc_getCellInfo().asc_getSelectionType()) {
                        case Asc.c_oAscSelectionType.RangeRow:
                            api.asc_deleteCells(Asc.c_oAscDeleteOptions.DeleteRows);
                            break;

                        case Asc.c_oAscSelectionType.RangeCol:
                            api.asc_deleteCells(Asc.c_oAscDeleteOptions.DeleteColumns);
                            break;
                        default: 
                            api.asc_emptyCells(Asc.c_oAscCleanOptions.All);
                            break;
                    }
                }

            case 'wrap':
                api.asc_setCellTextWrap(true);
                break;

            case 'unwrap':
                api.asc_setCellTextWrap(false);
                break;

            case 'edit':
                setTimeout(() => {
                    controller.props.openOptions('edit');
                }, 400);
                break;

            case 'merge':
                controller.onMergeCells();
                break;

            case 'unmerge':
                api.asc_mergeCells(Asc.c_oAscMergeOptions.None);
                break;

            case 'hide':
                api[info.asc_getSelectionType() == Asc.c_oAscSelectionType.RangeRow ? 'asc_hideRows' : 'asc_hideColumns']();
                break;

            case 'show':
                api[info.asc_getSelectionType() == Asc.c_oAscSelectionType.RangeRow ? 'asc_showRows' : 'asc_showColumns']();
                break;

            case 'addlink':
                setTimeout(() => {
                    controller.props.openOptions('add', {panels: 'hyperlink'});
                }, 400)
                break;

            case 'freezePanes':
                api.asc_freezePane();
                break;

            default: return false;
        }

        return true;
    },
}

const EditorUIController = patch;
export default EditorUIController;
