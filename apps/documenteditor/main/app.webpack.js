require("./resources/less/app.less");

window._ = require("underscore");
window.Backbone = require("backbone");
window.jQuery = window.$ = Backbone.$ = require("jquery");
require("bootstrap");

require("common/main/lib/core/application");
require("common/Analytics");
require("common/Gateway");
require("common/locale");
require("common/main/lib/util/desktopinit");
require("common/main/lib/util/htmlutils");
require("common/main/lib/util/themeinit");

require("./resources/img/toolbar-icons");

Promise.all([
    import(/* webpackIgnore: true */ "../../../../sdkjs/common/AllFonts.js"),
    import(/* webpackIgnore: true */ "../../../../sdkjs/word/sdk-all-min.js"),
]).then(() => {
    if (Backbone.History && Backbone.History.started) {
        return;
    }

    Backbone.history.start();

    const app = new Backbone.Application({
        nameSpace: "DE",
        autoCreate: false,
        controllers: [
            "Viewport",
            "DocumentHolder",
            "Toolbar",
            "Statusbar",
            "Links",
            "FormsTab",
            "Navigation",
            "PageThumbnails",
            "RightMenu",
            "LeftMenu",
            "Main",
            "ViewTab",
            "Search",
            "DocProtection",
            "Print",
            "Common.Controllers.Fonts",
            "Common.Controllers.History",
            "Common.Controllers.Chat",
            "Common.Controllers.Comments",
            "Common.Controllers.Draw",
            "Common.Controllers.Plugins",
            "Common.Controllers.ExternalDiagramEditor",
            "Common.Controllers.ExternalMergeEditor",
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
            "documenteditor/main/app/controller/Viewport",
            "documenteditor/main/app/controller/DocumentHolder",
            "documenteditor/main/app/controller/Toolbar",
            "documenteditor/main/app/controller/Statusbar",
            "documenteditor/main/app/controller/FormsTab",
            "documenteditor/main/app/controller/Links",
            "documenteditor/main/app/controller/Navigation",
            "documenteditor/main/app/controller/PageThumbnails",
            "documenteditor/main/app/controller/RightMenu",
            "documenteditor/main/app/controller/LeftMenu",
            "documenteditor/main/app/controller/Main",
            "documenteditor/main/app/controller/ViewTab",
            "documenteditor/main/app/controller/Search",
            "documenteditor/main/app/controller/DocProtection",
            "documenteditor/main/app/controller/Print",
            "documenteditor/main/app/view/FileMenuPanels",
            "documenteditor/main/app/view/ParagraphSettings",
            "documenteditor/main/app/view/HeaderFooterSettings",
            "documenteditor/main/app/view/ImageSettings",
            "documenteditor/main/app/view/TableSettings",
            "documenteditor/main/app/view/ShapeSettings",
            "documenteditor/main/app/view/TextArtSettings",
            "documenteditor/main/app/view/SignatureSettings",
            "documenteditor/main/app/view/CryptoProDialog",
            "documenteditor/main/app/view/CryptoProSign",
            "documenteditor/main/app/model/CryptoProModel",
            "common/main/lib/util/utils",
            "common/main/lib/controller/Fonts",
            "common/main/lib/controller/History",
            "common/main/lib/controller/Comments",
            "common/main/lib/controller/Chat",
            "common/main/lib/controller/Plugins",
            "documenteditor/main/app/view/ChartSettings",
            "common/main/lib/controller/ExternalDiagramEditor",
            "common/main/lib/controller/ExternalMergeEditor",
            "common/main/lib/controller/ExternalOleEditor",
            "common/main/lib/controller/ExternalDocEditor",
            "common/main/lib/controller/ExternalSlideEditor",
            "common/main/lib/controller/ReviewChanges",
            "common/main/lib/controller/Protection",
            "common/main/lib/controller/Draw",
            "common/main/lib/controller/UpdateNotify",
            "common/main/lib/model/Shortcuts",
            "common/main/lib/view/Shortcuts",
            "common/main/lib/view/ShortcutsChangeDialog",
            "common/main/lib/view/ShortcutsNotifyDialog",
        ], function () {
            app.start();
        });
    });
});
