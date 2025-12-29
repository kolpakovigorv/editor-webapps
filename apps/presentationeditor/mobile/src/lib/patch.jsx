import React from 'react'; // ../../../../../../web-apps/vendor/framework7-react/node_modules/
import { Link } from 'framework7-react'; // ../../../../../../web-apps/vendor/framework7-react/node_modules/
import { set } from 'mobx'; // ../../../../../../web-apps/vendor/framework7-react/node_modules/
import { Device } from '../../../../../../web-apps/apps/common/mobile/utils/device'; // 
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
            <Link className={opts.disabledEdit && 'disabled'} id='btn-edit' icon='icon-edit-settings' href={false} onClick={opts.onEditClick}></Link>
            <Link className={opts.disabledAdd && 'disabled'} id='btn-add' icon='icon-plus' href={false} onClick={opts.onAddClick}></Link>
        </>
    )
}

patch.ContextMenu = {
    mapMenuItems: controller => {
        const { t } = controller.props;
        const _t = t("ContextMenu", {returnObjects: true});
        const { canViewComments, isDisconnected } = controller.props;

        const api = Common.EditorApi.get();
        const stack = api.getSelectedElements();
        const canCopy = api.can_CopyCut();

        let itemsIcon = [],
            itemsText = [];

        let isText = false,
            isTable = false,
            isImage = false,
            isChart = false,
            isShape = false,
            isLink = false,
            isSlide = false,
            isObject = false;

        stack.forEach(item => {
            const objectType = item.get_ObjectType(),
                objectValue = item.get_ObjectValue();

            if (objectType == Asc.c_oAscTypeSelectElement.Paragraph) {
                isText = true;
            } else if (objectType == Asc.c_oAscTypeSelectElement.Image) {
                isImage = true;
            } else if (objectType == Asc.c_oAscTypeSelectElement.Chart) {
                isChart = true;
            } else if (objectType == Asc.c_oAscTypeSelectElement.Shape) {
                isShape = true;
            } else if (objectType == Asc.c_oAscTypeSelectElement.Table) {
                isTable = true;
            } else if (objectType == Asc.c_oAscTypeSelectElement.Hyperlink) {
                isLink = true;
            } else if (objectType == Asc.c_oAscTypeSelectElement.Slide) {
                isSlide = true;
            }
        });

        isObject = isText || isImage || isChart || isShape || isTable;

        if (canCopy && isObject) {
            itemsIcon.push({
                event: 'copy',
                icon: 'icon-copy'
            });
        }

        if ( stack.length > 0 ) {
            let topObject = stack[stack.length - 1],
                topObjectType = topObject.get_ObjectType(),
                topObjectValue = topObject.get_ObjectValue(),
                objectLocked = typeof topObjectValue.get_Locked === 'function' ? topObjectValue.get_Locked() : false;

            !objectLocked && (objectLocked = typeof topObjectValue.get_LockDelete === 'function' ? topObjectValue.get_LockDelete() : false);

            const swapItems = function(items, indexBefore, indexAfter) {
                items[indexAfter] = items.splice(indexBefore, 1, items[indexAfter])[0];
            };

            if (!objectLocked && !isDisconnected) {
                if (canCopy && isObject) {
                    itemsIcon.push({
                        event: 'cut',
                        icon: 'icon-cut'
                    });

                    // Swap 'Copy' and 'Cut'
                    swapItems(itemsIcon, 0, 1);
                }

                itemsIcon.push({
                    event: 'paste',
                    icon: 'icon-paste'
                });

                if (isTable && api.CheckBeforeMergeCells()) {
                    itemsText.push({
                        caption: _t.menuMerge,
                        event: 'merge'
                    });
                }

                if (isTable && api.CheckBeforeSplitCells()) {
                    itemsText.push({
                        caption: _t.menuSplit,
                        event: 'split'
                    });
                }

                if (isObject)
                    itemsText.push({
                        caption: _t.menuDelete,
                        event: 'delete'
                    });

                if (isTable) {
                    itemsText.push({
                        caption: _t.menuDeleteTable,
                        event: 'deletetable'
                    });
                }

                itemsText.push({
                    caption: _t.menuEdit,
                    event: 'edit'
                });

                if (!isLink && api.can_AddHyperlink() !== false) {
                    itemsText.push({
                        caption: _t.menuAddLink,
                        event: 'addlink'
                    });
                }

                if (controller.isComments && canViewComments) {
                    itemsText.push({
                        caption: _t.menuViewComment,
                        event: 'viewcomment'
                    });
                }

                const hideAddComment = (isText && isChart) || api.can_AddQuotedComment() === false || !canViewComments;
                if (!hideAddComment) {
                    itemsText.push({
                        caption: _t.menuAddComment,
                        event: 'addcomment'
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


        if ( Device.phone && itemsText.length > 2 ) {
            controller.extraItems = itemsText.splice(2,itemsText.length, {
                caption: _t.menuMore,
                event: 'showActionSheet'
            });
        }

        return itemsIcon.concat(itemsText);
    },
    handleMenuItemClick: (controller, action) => {
        const api = Common.EditorApi.get();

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
                }, 400)
                break;

            case 'openlink':
                const stack = api.getSelectedElements();
                let value;
                stack.forEach((item) => {
                    if (item.get_ObjectType() == Asc.c_oAscTypeSelectElement.Hyperlink) {
                        value = item.get_ObjectValue().get_Value();
                    }
                });
                value && controller.openLink(value);
                break;

            default: return false;
        }

        return true;
    },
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

    api.asc_registerCallback('asc_onFontFamily', (font) => {
        store.resetFontName(font);
    });

    api.asc_registerCallback('asc_onFontSize', (size) => {
        store.resetFontSize(size);
    });

    api.asc_registerCallback('asc_onBold', (isBold) => {
        store.resetIsBold(isBold);
    });

    api.asc_registerCallback('asc_onItalic', (isItalic) => {
        store.resetIsItalic(isItalic);
    });

    api.asc_registerCallback('asc_onUnderline', (isUnderline) => {
        store.resetIsUnderline(isUnderline);
    });

    api.asc_registerCallback('asc_onStrikeout', (isStrikeout) => {
        store.resetIsStrikeout(isStrikeout);
    });
}

patch.initEditorStyles = store => {
    const api = Common.EditorApi.get();

    api.asc_registerCallback('asc_onInitEditorStyles', themes => {
       
        let defaultThemes = themes[0] || [],
            docThemes = themes[1] || [];

        let allThemes = [];
        
        defaultThemes.forEach((theme, index) => {
            allThemes.push({
                themeId: theme.get_Index(),
                offsety: index * 40
            });
        });

        docThemes.forEach(theme => {
            allThemes.push({
                imageUrl: theme.get_Image(),
                themeId: theme.get_Index(),
                offsety: 0
            })
        });

        store.addArrayThemes(allThemes);

    });

    api.asc_registerCallback('asc_onUpdateThemeIndex',  themeId => {
        store.changeSlideThemeIndex(themeId);
    });

    api.asc_registerCallback('asc_onUpdateLayout', layouts => {
        store.addArrayLayouts(layouts);
    });
}

patch.initFocusObjects = store => {
    const api = Common.EditorApi.get();

    api.asc_registerCallback('asc_onFocusObject', objects => {
        store.resetFocusObjects(objects);
    });

    store.intf = {};

    store.intf.filterFocusObjects = () => {
        const _settings = [];
        let no_text = true;
        for (let object of store._focusObjects) {
            const type = object.get_ObjectType(),
                objectValue = object.get_ObjectValue();
            if (Asc.c_oAscTypeSelectElement.Paragraph == type) {
                if ( !objectValue.get_Locked() )
                    no_text = false;
            } else if (Asc.c_oAscTypeSelectElement.Table == type) {
                if ( !objectValue.get_Locked() ) {
                    _settings.push('table');
                    no_text = false;
                }
            } else if (Asc.c_oAscTypeSelectElement.Slide == type) {
                if ( !(objectValue.get_LockLayout() || objectValue.get_LockBackground() || objectValue.get_LockTransition() || objectValue.get_LockTiming() ))
                    _settings.push('slide');
            } else if (Asc.c_oAscTypeSelectElement.Image == type) {
                if ( !objectValue.get_Locked() )
                    _settings.push('image');
            } else if (Asc.c_oAscTypeSelectElement.Chart == type) {
                if ( !objectValue.get_Locked() )
                    _settings.push('chart');
            } else if (Asc.c_oAscTypeSelectElement.Shape == type && !objectValue.get_FromChart()) {
                if ( !objectValue.get_Locked() ) {
                    _settings.push('shape');
                    no_text = false;
                }
            } else if (Asc.c_oAscTypeSelectElement.Hyperlink == type) {
                _settings.push('hyperlink');
            }
        }
        if (!no_text && _settings.indexOf('image') < 0)
            _settings.unshift('text');
        const resultArr = _settings.filter((value, index, self) => self.indexOf(value) === index); //get uniq array
        // Exclude hyperlink if text is locked
        if (resultArr.indexOf('hyperlink') > -1 && resultArr.indexOf('text') < 0) {
            resultArr.splice(resultArr.indexOf('hyperlink'), 1);
        }
        // Exclude shapes if chart exist
        if (resultArr.indexOf('chart') > -1 && resultArr.indexOf('shape') > -1) {
            resultArr.splice(resultArr.indexOf('shape'), 1);
        }
        return resultArr;
    }

    store.intf.getSlideObject = () => {
        const slides = [];
        for (let object of store._focusObjects) {
            if (object.get_ObjectType() === Asc.c_oAscTypeSelectElement.Slide) {
                slides.push(object);
            }
        }
        if (slides.length > 0) {
            const object = slides[slides.length - 1]; // get top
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
            if (object.get_ObjectType() === Asc.c_oAscTypeSelectElement.Shape) {
                shapes.push(object);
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
            if (object.get_ObjectType() == Asc.c_oAscTypeSelectElement.Image && object.get_ObjectValue()) {
                images.push(object);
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
            if (object.get_ObjectType() == Asc.c_oAscTypeSelectElement.Chart) {
                charts.push(object);
            }
        }

        if (charts.length > 0) {
            const object = charts[charts.length - 1]; // get top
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
        if (objects.chartObject) {
            chart.updateChartStyles(api.asc_getChartPreviews(objects.chartObject.getType()));
        }
    });
};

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
