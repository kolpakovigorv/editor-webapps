const fs = require("fs");
const path = require("path");
const webpack = require("webpack");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const { execSync } = require("child_process");

function replace(name, defaultValue) {
    return {
        search: new RegExp(`\{\{${name}\}\}`, "g"),
        replace: process.env[name] || defaultValue,
    };
}

const HELP_CENTER = process.env.HELP_CENTER_WEB_EDITORS;
const PRODUCT_VERSION = process.env["PRODUCT_VERSION"] || "0.0.0";
const BUILD_NUMBER = process.env["BUILD_NUMBER"] || "0";
const FULL_VERSION = `${PRODUCT_VERSION}.${BUILD_NUMBER}`;

const stringReplaces = [
    replace("SUPPORT_EMAIL", "support@r7-office.ru"),
    replace("SUPPORT_URL", "https://support.r7-office.ru"),
    replace("SALES_EMAIL", "sales@r7-office.ru"),
    replace("PUBLISHER_URL", "https://www.r7-office.ru"),
    replace("PUBLISHER_PHONE", "+7 831 422 48 30"),
    replace("COMPANY_NAME", "R7-OFFICE"),
    replace("APP_TITLE_TEXT", "R7-OFFICE"),
    replace("HELP_URL", "https://helpcenter.r7-office.ru"),
    replace("REPORT_ERROR_URL", "https://r7-space.ru/feedback"),
    replace("HELP_CENTER_WEB_DE", HELP_CENTER || "https://helpcenter.r7-office.ru/userguides/docs-de.aspx"),
    replace("HELP_CENTER_WEB_SSE", HELP_CENTER || "https://helpcenter.r7-office.ru/userguides/docs-se.aspx"),
    replace("HELP_CENTER_WEB_PE", HELP_CENTER || "https://helpcenter.r7-office.ru/userguides/docs-pe.aspx"),
    replace("DEFAULT_LANG", "en"),
    replace("PRODUCT_RELEASE", "R7-OFFICE"),
    replace("PRODUCT_VERSION", "0.0.0"),
    replace("BUILD_NUMBER", "0"),
    replace("APP_CUSTOMER_NAME", "R7-OFFICE"),
    replace("FULL_VERSION", FULL_VERSION),
];

function getBanner() {
    return fs
        .readFileSync("./build/license.header", "utf8")
        .replace(
            "@@AppCopyright",
            process.env["APP_COPYRIGHT"] || `Copyright (C) R7-Office ${new Date().getFullYear()}. All rights reserved.`,
        )
        .replace("@@PublisherUrl", process.env["PUBLISHER_URL"] || "https://www.r7-office.ru/")
        .replace("@@Version", PRODUCT_VERSION)
        .replace("@@Build", BUILD_NUMBER);
}

let isSvgSpritesBuild = false;

class SvgSpritesBuildPlugin {
    apply(compiler) {
        compiler.hooks.beforeRun.tap("SvgSpritesBuildPlugin", () => {
            if (isSvgSpritesBuild) {
                return;
            }

            isSvgSpritesBuild = true;

            execSync("node ./tools/buildSvgSprites.js all", (err, stdout) => {
                if (err) {
                    console.error(err);
                } else if (stdout) {
                    console.log(stdout);
                }
                console.log("Build svg sprites completed.");
            });
        });
    }
}

/** @type {webpack.Configuration} */
module.exports = (env) => {
    const isDev = !env.prod;
    const isMap = !!env.map;

    return {
        mode: isDev ? "development" : "production",
        devtool: isDev || isMap ? "source-map" : false,
        target: ["web", "es5"],
        output: {
            filename: "app.js",
            libraryTarget: "umd",
            chunkFormat: false,
            assetModuleFilename: "resources/img/[hash][ext][query]",
        },
        resolve: {
            extensions: [".js"],
            modules: [path.resolve("node_modules"), path.resolve("./apps")],
            alias: {
                jmousewheel: path.resolve("./vendor/perfect-scrollbar/src/jquery.mousewheel"),
                analytics: path.resolve("./apps/common/Analytics"),
                core: path.resolve("./apps/common/main/lib/core/application"),
                gateway: path.resolve("./apps/common/Gateway"),
                locale: path.resolve("./apps/common/locale"),
                perfectscrollbar: path.resolve("./apps/common/main/lib/mods/perfect-scrollbar"),
                tip: path.resolve("./apps/common/main/lib/util/Tip"),
                keymaster: path.resolve("./apps/common/main/lib/core/keymaster"),
                irregularstack: path.resolve("./apps/common/IrregularStack"),
                notification: path.resolve("./apps/common/main/lib/core/NotificationCenter"),
                api: path.resolve("./apps/api/documents/api"),
            },
        },
        resolveLoader: {
            alias: {
                text: "text-loader",
            },
        },
        cache: {
            type: "filesystem",
        },
        module: {
            rules: [
                {
                    test: /\.js$/,
                    exclude: /node_modules/,
                    use: [
                        Loader(env),
                        {
                            loader: "string-replace-loader",
                            options: {
                                multiple: stringReplaces,
                            },
                        },
                    ],
                },
                {
                    test: /\.less$/i,
                    use: [
                        MiniCssExtractPlugin.loader,
                        {
                            loader: "css-loader",
                            options: {
                                url: false,
                            },
                        },
                        "less-loader",
                    ],
                },
                {
                    // эти файлы включаем в html как есть
                    test: /[\\|\/](toolbar-icons|icons|shapetypes|charttypes|equationicons|arrows|BorderSize|form-points|cf-icons)\.svg$/i,
                    type: "asset/source",
                },
                {
                    test: /\.(png)$/i,
                    type: "asset/resource",
                },
            ],
        },
        plugins: [
            new webpack.BannerPlugin({
                banner: getBanner(),
            }),
            new webpack.DefinePlugin({
                IS_DEV: JSON.stringify(isDev),
                IS_PROD: JSON.stringify(!isDev),
            }),
            new MiniCssExtractPlugin(),
            new SvgSpritesBuildPlugin(),
            new Notifier(env),
        ],
    };
};

function Loader(env) {
    const babel = {
        loader: "babel-loader",
    };

    if (env.prod) {
        return babel;
    }
    if (!env.fast) {
        return babel;
    }

    return {
        loader: "@sucrase/webpack-loader",
        options: {
            transforms: ["imports"],
            preserveDynamicImport: true,
        },
    };
}

const WebpackNotifier = require("webpack-notifier");

class Notifier extends WebpackNotifier {
    static skipFirstNotification = false;

    enabled = false;
    name = "";

    constructor(env) {
        if (env.prod) {
            super({});
            return;
        }
        if (!env.notify) {
            super({});
            return;
        }

        let displayInitial = !Notifier.skipFirstNotification;
        const title = () => {
            if (displayInitial) {
                displayInitial = false;
                return "R7 // web-apps";
            }
            return "R7 // web-apps // " + this.name;
        };

        super({
            title,
            contentImage: __dirname + "/build/logo.jpg",
            alwaysNotify: true,
            skipFirstNotification: Notifier.skipFirstNotification,
        });

        this.enabled = true;
        Notifier.skipFirstNotification = true;
    }

    compileEndOptions(stats) {
        if (!this.enabled) {
            return {};
        }

        const outputPath = stats.toJson().outputPath;
        const target = outputPath.replace(/^.*web-apps\/apps\//, "");
        this.name = Notifier.names[target];

        return super.compileEndOptions(stats);
    }
}

/**
 * @see webpack.config.js module.exports
 */
Notifier.names = {
    "api/documents": "api",
    "documenteditor/main": "DocumentEditor (word)",
    "documenteditor/embed": "DocumentEditor (word) #embed",
    "spreadsheeteditor/main": "SpreadsheetEditor (cell)",
    "spreadsheeteditor/embed": "SpreadsheetEditor (cell) #embed",
    "presentationeditor/main": "PresentationEditor (slide)",
    "presentationeditor/embed": "PresentationEditor (slide) #embed",
};
