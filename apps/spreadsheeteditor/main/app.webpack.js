require("./resources/less/app.less");

window._ = require("underscore");
window.Backbone = require("backbone");
window.jQuery = window.$ = Backbone.$ = require("jquery");
require("bootstrap");

require("common/main/lib/core/application");
require("common/Analytics");
require("common/Gateway");
require("common/locale");
require("common/main/lib/util/themeinit");
require("common/main/lib/util/desktopinit");
require("common/main/lib/util/htmlutils");

require("./resources/img/toolbar-icons");

Promise.all([
    import(/* webpackIgnore: true */ "../../../../sdkjs/common/AllFonts.js"),
    import(/* webpackIgnore: true */ "../../../../sdkjs/cell/sdk-all-min.js"),
]).then(() => {
    if (Backbone.History && Backbone.History.started) {
        return;
    }

    Backbone.history.start();

    const app = new Backbone.Application({
        nameSpace: "SSE",
        autoCreate: false,
        controllers: [
            "Viewport",
            "DocumentHolder",
            "CellEditor",
            "FormulaDialog",
            "Print",
            "Toolbar",
            "Statusbar",
            "RightMenu",
            "LeftMenu",
            "Spellcheck",
            "Main",
            "PivotTable",
            "DataTab",
            "ViewTab",
            "Search",
            "WBProtection",
            "Common.Controllers.Fonts",
            "Common.Controllers.History",
            "Common.Controllers.Chat",
            "Common.Controllers.Comments",
            "Common.Controllers.Draw",
            "Common.Controllers.Plugins",
            "Common.Controllers.ExternalOleEditor",
            "Common.Controllers.ExternalDocEditor",
            "Common.Controllers.ExternalSlideEditor",
            "Common.Controllers.ReviewChanges",
            "Common.Controllers.Protection",
            "Common.Controllers.UpdateNotify",
        ],
    });

    Common.Locale.apply(function () {
        require([
            "common/main/lib/util/LocalStorage",
            "common/main/lib/controller/Scaling",
            "common/main/lib/controller/Themes",
            "common/main/lib/controller/Desktop",
            "common/main/lib/controller/Toolbar",
            "spreadsheeteditor/main/app/controller/Viewport",
            "spreadsheeteditor/main/app/controller/DocumentHolder",
            "spreadsheeteditor/main/app/controller/CellEditor",
            "spreadsheeteditor/main/app/controller/Toolbar",
            "spreadsheeteditor/main/app/controller/Statusbar",
            "spreadsheeteditor/main/app/controller/RightMenu",
            "spreadsheeteditor/main/app/controller/LeftMenu",
            "spreadsheeteditor/main/app/controller/Spellcheck",
            "spreadsheeteditor/main/app/controller/Main",
            "spreadsheeteditor/main/app/controller/Print",
            "spreadsheeteditor/main/app/controller/PivotTable",
            "spreadsheeteditor/main/app/controller/DataTab",
            "spreadsheeteditor/main/app/controller/ViewTab",
            "spreadsheeteditor/main/app/controller/Search",
            "spreadsheeteditor/main/app/controller/WBProtection",
            "spreadsheeteditor/main/app/view/FileMenuPanels",
            "spreadsheeteditor/main/app/view/ParagraphSettings",
            "spreadsheeteditor/main/app/view/ImageSettings",
            "spreadsheeteditor/main/app/view/ChartSettings",
            "spreadsheeteditor/main/app/view/ShapeSettings",
            "spreadsheeteditor/main/app/view/TextArtSettings",
            "spreadsheeteditor/main/app/view/PivotSettings",
            "spreadsheeteditor/main/app/view/FieldSettingsDialog",
            "spreadsheeteditor/main/app/view/ValueFieldSettingsDialog",
            "spreadsheeteditor/main/app/view/SignatureSettings",
            "spreadsheeteditor/main/app/view/InsertPivotFieldDialog",
            "spreadsheeteditor/main/app/view/ControlElementSettings",
            "common/main/lib/util/utils",
            "common/main/lib/controller/Fonts",
            "common/main/lib/controller/History",
            "common/main/lib/controller/Comments",
            "common/main/lib/controller/Chat",
            "common/main/lib/controller/Plugins",
            "common/main/lib/controller/ExternalOleEditor",
            "common/main/lib/controller/ExternalDocEditor",
            "common/main/lib/controller/ExternalSlideEditor",
            "common/main/lib/controller/ReviewChanges",
            "common/main/lib/controller/Protection",
            "common/main/lib/controller/Draw",
            "common/main/lib/controller/UpdateNotify",
            "common/main/lib/model/Shortcuts", // R7
            "common/main/lib/view/Shortcuts", // R7
            "common/main/lib/view/ShortcutsChangeDialog", // R7
            "common/main/lib/view/ShortcutsNotifyDialog", // R7
        ], function () {
            app.start();
        });
    });
});
