// require("./resources/less/app.less");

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

// require("./resources/img/toolbar-icons");

Promise.all([
    import(/* webpackIgnore: true */ "../../../../sdkjs/common/AllFonts.js"),
    import(/* webpackIgnore: true */ "../../../../sdkjs/slide/sdk-all-min.js"),
]).then(() => {
    var _msg_func = function (msg) {
        var data = msg.data,
            cmd;

        try {
            cmd = window.JSON.parse(data);
        } catch (e) {}

        if (cmd) {
            if (cmd.type == "file:open") {
                load_document(cmd.data);
            }
        }
    };

    if (window.attachEvent) {
        window.attachEvent("onmessage", _msg_func);
    } else {
        window.addEventListener("message", _msg_func, false);
    }

    var api = new Asc.asc_docs_api({
        "id-view": "editor_sdk",
        using: "reporter",
        skin: localStorage.getItem("ui-theme-id"),
    });

    var setDocumentTitle = function (title) {
        title && (window.document.title += " - " + title);
    };

    function load_document(data) {
        var docInfo = {};

        if (data) {
            docInfo = new Asc.asc_CDocInfo();
            docInfo.put_Id(data.key);
            docInfo.put_Url(data.url);
            docInfo.put_DirectUrl(data.directUrl);
            docInfo.put_Title(data.title);
            docInfo.put_Format(data.fileType);
            docInfo.put_VKey(data.vkey);
            docInfo.put_Options(data.options);
            docInfo.put_Token(data.token);
            docInfo.put_Permissions(data.permissions || {});
            setDocumentTitle(data.title);
        }

        api.preloadReporter(data);
        api.SetThemesPath("../../../../sdkjs/slide/themes/");
        api.asc_setDocInfo(docInfo);
        api.asc_getEditorPermissions();
        api.asc_setViewMode(true);
    }

    var onDocumentContentReady = function () {
        api.SetDrawingFreeze(false);
        $("#loading-mask").hide().remove();
    };

    var onOpenDocument = function (progress) {
        var proc =
            (progress.asc_getCurrentFont() + progress.asc_getCurrentImage()) /
            (progress.asc_getFontsCount() + progress.asc_getImagesCount());
        console.log("progress: " + proc);
    };

    var onEditorPermissions = function (params) {
        api.asc_LoadDocument();
    };

    api.asc_registerCallback("asc_onDocumentContentReady", onDocumentContentReady);
    // api.asc_registerCallback('asc_onOpenDocumentProgress', onOpenDocument);
    api.asc_registerCallback("asc_onGetEditorPermissions", onEditorPermissions);

    setTimeout(function () {
        // waiting for an event to be subscribed
        api.sendFromReporter("i:am:ready");
    }, 500);
});
