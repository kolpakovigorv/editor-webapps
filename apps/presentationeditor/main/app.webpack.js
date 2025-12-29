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
    import(/* webpackIgnore: true */ "../../../../sdkjs/slide/sdk-all-min.js"),
]).then(() => {
    if (Backbone.History && Backbone.History.started) {
        return;
    }

    Backbone.history.start();

    var app = new Backbone.Application({
        nameSpace: "PE",
        autoCreate: false,
        controllers: [
            "Viewport",
            "DocumentHolder",
            "Toolbar",
            "Statusbar",
            "RightMenu",
            "LeftMenu",
            "Main",
            "ViewTab",
            "Search",
            "Print",
            "Common.Controllers.Fonts",
            "Common.Controllers.History",
            "Common.Controllers.Chat",
            "Common.Controllers.Comments",
            "Common.Controllers.Draw",
            "Common.Controllers.Plugins",
            "Common.Controllers.ExternalDiagramEditor",
            "Common.Controllers.ExternalOleEditor",
            "Common.Controllers.ExternalDocEditor",
            "Common.Controllers.ExternalSlideEditor",
            "Common.Controllers.ReviewChanges",
            "Common.Controllers.Protection",
            "Transitions",
            "Animation",
            "Common.Controllers.UpdateNotify",
            "Common.Controllers.FontSchemes",
        ],
    });

    Common.Locale.apply(function () {
        require([
            "common/main/lib/util/LocalStorage",
            "common/main/lib/controller/Scaling",
            "common/main/lib/controller/Themes",
            "common/main/lib/controller/Desktop",
            "common/main/lib/controller/Toolbar",
            "presentationeditor/main/app/controller/Viewport",
            "presentationeditor/main/app/controller/DocumentHolder",
            "presentationeditor/main/app/controller/Toolbar",
            "presentationeditor/main/app/controller/Statusbar",
            "presentationeditor/main/app/controller/RightMenu",
            "presentationeditor/main/app/controller/LeftMenu",
            "presentationeditor/main/app/controller/Main",
            "presentationeditor/main/app/controller/ViewTab",
            "presentationeditor/main/app/controller/Search",
            "presentationeditor/main/app/controller/Print",
            "presentationeditor/main/app/view/FileMenuPanels",
            "presentationeditor/main/app/view/ParagraphSettings",
            "presentationeditor/main/app/view/ImageSettings",
            "presentationeditor/main/app/view/ShapeSettings",
            "presentationeditor/main/app/view/SlideSettings",
            "presentationeditor/main/app/view/TableSettings",
            "presentationeditor/main/app/view/TextArtSettings",
            "presentationeditor/main/app/view/SignatureSettings",
            "common/main/lib/util/utils",
            "common/main/lib/controller/Fonts",
            "common/main/lib/controller/History",
            "common/main/lib/controller/Comments",
            "common/main/lib/controller/Chat",
            "common/main/lib/controller/Plugins",
            "presentationeditor/main/app/view/ChartSettings",
            "common/main/lib/controller/ExternalDiagramEditor",
            "common/main/lib/controller/ExternalOleEditor",
            "common/main/lib/controller/ExternalDocEditor",
            "common/main/lib/controller/ExternalSlideEditor",
            "common/main/lib/controller/ReviewChanges",
            "common/main/lib/controller/Protection",
            "common/main/lib/controller/Draw",
            "common/main/lib/controller/UpdateNotify",
            "presentationeditor/main/app/controller/Transitions",
            "presentationeditor/main/app/controller/Animation",
            "common/main/lib/model/Shortcuts",
            "common/main/lib/view/Shortcuts",
            "common/main/lib/view/ShortcutsChangeDialog",
            "common/main/lib/view/ShortcutsNotifyDialog",
            "common/main/lib/controller/FontSchemes",
        ], function () {
            app.start();
        });
    });
});
