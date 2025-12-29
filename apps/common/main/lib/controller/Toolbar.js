if (window.Common === undefined) {
    window.Common = {};
}

Common.Controllers = Common.Controllers || {};

define([
    'core',
    'common/main/lib/component/Window'
], function () { 'use strict';
    Common.Controllers.Toolbar = Backbone.Controller.extend({
        /**
         * Вставка встроенного документа (Ole)
         * Hеализована аналогично паре функций стандартного открытия файла:
         * file:open + DesktopOfflineAppDocumentEndLoad, но на стороне c++ используется функция чтения встроенного ole документа.
         */
        onAddEmbeddedDocument: function(iconOrPicture) {
            const native = window.desktop || window.AscDesktopEditor;
            native.execCommand('editor:event', JSON.stringify({ action: 'file:open_ole' }));

            window["EmbeddedDocumentEndLoad"] = (documentFolderUrl, fileUrl, data, len, nLocalFileOpenError) => {
                const fileExtension = fileUrl.slice(fileUrl.lastIndexOf('.') + 1).toLowerCase();
                let controllerName = '';

                switch (fileExtension) {
                    case 'xlsx': // falls-through
                    case 'xls': {
                        controllerName = 'Common.Controllers.ExternalOleEditor';
                        break;
                    }
                    case 'docx': // falls-through
                    case 'doc': {
                        controllerName = 'Common.Controllers.ExternalDocEditor';
                        break;
                    }
                    case 'pptx': // falls-through
                    case 'ppt': {
                        controllerName = 'Common.Controllers.ExternalSlideEditor';
                        break;
                    }
                    default: {
                        throw new Error('Toolbar :: onAddEmbeddedDocument: unsupported document extension');
                    }
                }
                const previewAsIcon = 'embeddedDocumentWithIcon' === iconOrPicture;

                const runController = () => {
                    const controller = this.getApplication().getController(controllerName);
                    if (controller) {
                        controller.onAddEmbeddedDocumentHandler(
                            documentFolderUrl, fileUrl, data, len, nLocalFileOpenError, fileExtension, previewAsIcon
                        );
                    } else {
                        throw new Error(`Toolbar :: onAddEmbeddedDocument: no controller found for ${fileExtension} extension`);
                    }
                };
                runController();
            };
        },
    });
});