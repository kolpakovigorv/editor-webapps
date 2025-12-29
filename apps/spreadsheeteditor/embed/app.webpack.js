require("./resources/less/application.less");

window.jQuery = window.$ = require("jquery");
require("jquery.browser");
require("bootstrap");
require("underscore");

require("common/locale.js");
require("common/Gateway.js");
require("common/Analytics.js");
require("common/main/lib/util/LanguageInfo.js");
require("common/embed/lib/util/LocalStorage.js");
require("common/embed/lib/util/utils.js");
require("common/embed/lib/view/LoadMask.js");
require("common/embed/lib/view/modals.js");
require("common/embed/lib/controller/modals.js");
require("common/embed/lib/view/SearchBar.js");
require("./js/SearchBar.js");
require("./js/ApplicationView.js");
require("./js/ApplicationController.js");

window.config = {
    btnsShare: {
        twitter: {
            getUrl: function (shareurl, title) {
                var _url = "https://twitter.com/share?url=" + encodeURIComponent(shareurl);
                title && (_url += encodeURIComponent("&text=" + title));
                return _url;
            },
        },
        email: {
            getUrl: function (shareurl, title) {
                return (
                    "mailto:?subject=I have shared a document with you: " +
                    title +
                    "&body=I have shared a document with you: " +
                    encodeURIComponent(shareurl)
                );
            },
            target: "_self",
        },
    },
};

var isBrowserSupported = function () {
    return (
        ($.browser.msie && parseFloat($.browser.version) > 9) ||
        ($.browser.chrome && parseFloat($.browser.version) > 7) ||
        ($.browser.safari && parseFloat($.browser.version) > 4) ||
        ($.browser.opera && parseFloat($.browser.version) > 10.4) ||
        ($.browser.mozilla && parseFloat($.browser.version) > 3.9)
    );
};

if (!isBrowserSupported()) {
    document.write(
        '<div id="id-error-mask" class="errormask">',
        '<div class="error-body" align="center">',
        '<div id="id-error-mask-title" class="title">Your browser is not supported.</div>',
        '<div id="id-error-mask-text">Sorry, Spreadsheet Editor is currently only supported in the latest versions of the Chrome, Firefox, Safari or Internet Explorer web browsers.</div>',
        "</div>",
        "</div>",
    );
}

Promise.all([
    import(/* webpackIgnore: true */ "../../../../sdkjs/common/AllFonts.js"),
    import(/* webpackIgnore: true */ "../../../../sdkjs/cell/sdk-all-min.js"),
]).then(() => {
    require("./js/application.js");
});
