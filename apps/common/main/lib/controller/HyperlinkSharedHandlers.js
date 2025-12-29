if (window.Common === undefined) {
    window.Common = {};
}
Common.Controllers = Common.Controllers || {};

define([
    'core',
], function () {
    'use strict';

    Common.Controllers.HyperlinkSharedHandlers = {
        putHyperlink: function(item){
            if (this.api == null) {
                return;
            }

            const me = this;
            const isLinkEdit = item.hlinkClick !== undefined
                || (item.hyperProps && item.hyperProps.value.get_InternalHyperlink() != null);

            const modal = new me.HyperlinkSettingsDialogView({
                api: me.api,
                appConfig: me.mode,
                modelType: item.isHlinkClick
                    ? Asc.CanAddHyperlinkType.HlinkClick
                    : Asc.CanAddHyperlinkType.Hyperlink,
                handler: (dlg, result) => {
                    if (result !== Common.UI.WindowDefaultButtons.OK) {
                        return;
                    }

                    if (isLinkEdit) {
                        me.api.change_Hyperlink(dlg.getSettings());
                    } else {
                        me.api.add_Hyperlink(dlg.getSettings())
                    }

                    me.editComplete();
                }
            });

            modal.show();

            if (item.hlinkClick !== undefined) {
                modal.setSettings(new Asc.HlinkClickDto(item.hlinkClick));
            } else if (item.hyperProps !== undefined) {
                modal.setSettings(item.hyperProps.value);
            }

            Common.component.Analytics.trackEvent('DocumentHolder', 'Add Hyperlink');
        },

        removeHyperlink: function(item) {
            if (this.api != null) {
                if (item.hlinkClick !== undefined) {
                    this.api.remove_Hyperlink(
                        new Asc.HlinkClickDto(item.hlinkClick)
                    );
                } else {
                    this.api.remove_Hyperlink(item.hyperProps.value);
                }
            }

            this.editComplete();
            Common.component.Analytics.trackEvent('DocumentHolder', 'Remove Hyperlink');
        },

        /**
         * Обрабатывает клик по гиперссылке: валидирует адрес, показывает предупреждения и открывает безопасные ссылки в новом окне.
         * @param {String} url строка гиперссылки из документа
         * @param {Object} options параметры уведомлений и хуков
         * @param {String} options.alertTitle заголовок окна предупреждения при неверной ссылке
         * @param {String} options.invalidLinkMsg сообщение при пустой/некорректной ссылке
         * @param {String} options.invalidExternalMsg сообщение при ошибке открытия внешнего окна
         * @param {String} options.warnUrlMsg предупреждение при небезопасной ссылке
         * @param {String} options.warnUrlWithJsMsg предупреждение для ссылок с префиксом javascript:
         * @param {Function} [options.onBeforeOpen] вызывается перед попыткой открытия корректной ссылки
         * @param {Object} options.editCompleteTarget получатель события edit:complete после предупреждения о невалидной ссылке
         */
        handleHyperlinkClick: function(url, options) {
            const showInvalidLink = (msg) => {
                Common.UI.alert({
                    msg,
                    title: options.alertTitle,
                    iconCls: 'warn',
                    buttons: [Common.UI.WindowDefaultButtons.OK],
                    callback: () => {
                        Common.NotificationCenter.trigger('edit:complete', options.editCompleteTarget);
                    },
                });
            };

            const tryOpenWindow = (link) => {
                try {
                    options.onBeforeOpen?.();
                    window.open(link, '_blank');
                    return true;
                } catch (e) {
                    showInvalidLink(options.invalidExternalMsg);
                    return false;
                }
            };

            if (!url) {
                showInvalidLink(options.invalidLinkMsg);
                return;
            }

            const safeUrl = ('' + url).trim();
            if (!safeUrl) {
                showInvalidLink(options.invalidLinkMsg);
                return;
            }

            const type = this.api && this.api.asc_getUrlType
                ? this.api.asc_getUrlType(safeUrl)
                : null;

            if (type === AscCommon.c_oAscUrlType.Http || type === AscCommon.c_oAscUrlType.Email) {
                tryOpenWindow(safeUrl);
            } else if (safeUrl.toLowerCase().startsWith('javascript:')) {
                Common.UI.warning({
                    msg: options.warnUrlWithJsMsg,
                    buttons: [Common.UI.WindowDefaultButtons.OK],
                });
            } else {
                Common.UI.warning({
                    msg: options.warnUrlMsg,
                    buttons: [Common.UI.WindowDefaultButtons.YES, Common.UI.WindowDefaultButtons.NO],
                    primary: Common.UI.WindowDefaultButtons.YES,
                    callback: (btn) => {
                        if (btn === Common.UI.WindowDefaultButtons.YES) {
                            tryOpenWindow(safeUrl);
                        }
                    }
                });
            }
        },

        onHyperlinkBtnClick: function() {
            if (this.api == null) {
                return;
            }

            if (this._state.canAddHyperlinkType === Asc.CanAddHyperlinkType.Hyperlink) {
                this._putHyperlinkFromToolbar();
            } else if (this._state.canAddHyperlinkType === Asc.CanAddHyperlinkType.HlinkClick) {
                this._putHlinkClickFromToolbar();
            }

            Common.component.Analytics.trackEvent('ToolBar', 'Add Hyperlink');
        },

        _putHlinkClickFromToolbar: function() {
            let prevProps = null;

            const modal = new this.HyperlinkSettingsDialogView({
                api: this.api,
                modelType: Asc.CanAddHyperlinkType.HlinkClick,
                appConfig: this.toolbar.mode,
                handler: (dlg, result) => {
                    if (result !== Common.UI.WindowDefaultButtons.OK) {
                        return;
                    }

                    if (prevProps === null) {
                        this.api.add_Hyperlink(dlg.getSettings())
                    } else {
                        this.api.change_Hyperlink(dlg.getSettings());
                    }

                    Common.NotificationCenter.trigger('edit:complete', this.toolbar);
                }
            });

            modal.show();

            const selectedElem = this.api.getSelectedElements().find(
                (item) => item.get_ObjectValue && item.get_ObjectValue().asc_getHlinkClick &&
                    item.get_ObjectValue().asc_getHlinkClick() != null
            );
            const prevLink = selectedElem && selectedElem.get_ObjectValue().asc_getHlinkClick();

            if (prevLink != null) {
                prevProps = new Asc.HlinkClickDto(prevLink);
                modal.setSettings(prevProps);
            }
        },

        _putHyperlinkFromToolbar: function() {
            let me = this;
            let modal, props, text;

            var handlerDlg = function(dlg, result) {
                if (result == Common.UI.WindowDefaultButtons.OK) {
                    props = dlg.getSettings();
                    (text!==false)
                        ? me.api.add_Hyperlink(props)
                        : me.api.change_Hyperlink(props);
                }

                Common.NotificationCenter.trigger('edit:complete', me.toolbar);
            };

            text = me.api.can_AddHyperlink();

            var _arr = [];
            for (var i=0; i<me.api.getCountPages(); i++) {
                _arr.push({
                    displayValue: i+1,
                    value: i
                });
            }
            if (text !== false) {
                props = new Asc.CHyperlinkProperty();
                props.put_Text(text);
            } else {
                var selectedElements = me.api.getSelectedElements();
                if (selectedElements && _.isArray(selectedElements)){
                    _.each(selectedElements, function(el, i) {
                        if (selectedElements[i].get_ObjectType() == Asc.c_oAscTypeSelectElement.Hyperlink)
                            props = selectedElements[i].get_ObjectValue();
                    });
                }
            }
            if (props) {
                modal = new me.HyperlinkSettingsDialogView({
                    api: me.api,
                    appConfig: me.toolbar.mode, // R7
                    handler: handlerDlg,
                    slides: _arr
                });
                modal.show();
                modal.setSettings(props);
            }
        },

        /**
         * Открытие диалога добавления гиперссылки
         */
        onDialogAddHyperlink: function(canAddHyperlinkType) {
            const isHlinkClick =
                +canAddHyperlinkType === Asc.CanAddHyperlinkType.HlinkClick;
            const me = this;
            const docProtection = me.documentHolder._docProtection;
            let canOpen = true;

            if (window.PE !== undefined) {
                canOpen = (
                    me.api && me.mode.isEdit && !me._isDisabled &&
                    !PE.getController('LeftMenu').leftMenu.menuFile.isVisible()
                );
            } else {
                canOpen = me.api && me.mode.isEdit &&
                !(
                    me._isDisabled || docProtection.isReadOnly ||
                    docProtection.isFormsOnly || docProtection.isCommentsOnly
                ) && !me.getApplication().getController('LeftMenu').leftMenu.menuFile.isVisible();
            }

            if (!canOpen) {
                return;
            }

            if (isHlinkClick) {
                const selectedElem = this.api.getSelectedElements().find(
                    (item) => item.get_ObjectValue && item.get_ObjectValue().asc_getHlinkClick &&
                        item.get_ObjectValue().asc_getHlinkClick() != null
                );
                const prevLink =
                    selectedElem && selectedElem.get_ObjectValue().asc_getHlinkClick();

                return this.putHyperlink({
                    isHlinkClick,
                    hlinkClick: prevLink,
                });
            }

            const text = me.api.can_AddHyperlink();

            if (text !== false) {
                const props = new Asc.CHyperlinkProperty();
                props.put_Text(text);

                this.putHyperlink({
                    hyperProps: {
                        value: props,
                    },
                });
            } else {
                let props = null;
                const selectedElements = me.api.getSelectedElements();
                if (selectedElements && _.isArray(selectedElements)){
                    _.each(selectedElements, function(el, i) {
                        if (selectedElements[i].get_ObjectType() == Asc.c_oAscTypeSelectElement.Hyperlink)
                            props = selectedElements[i].get_ObjectValue();
                    });
                }

                if (props == null) {
                    return;
                }

                this.putHyperlink({
                    hyperProps: {
                        value: props,
                    },
                });
            }
        },
    };
});
