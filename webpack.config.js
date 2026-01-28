const path = require("path");
const CopyPlugin = require("copy-webpack-plugin");
const HtmlWebpackPlugin = require("html-webpack-plugin");

const editors = {
    word: "documenteditor",
    cell: "spreadsheeteditor",
    slide: "presentationeditor",
};

const copyPath = "../../../";
const noSrc = {
    globOptions: {
        ignore: ["**/src/**"],
    },
};
const noTb = {
    globOptions: {
        ignore: ["**/toolbar/*x/**/*"],
    },
};

/** @type {import("webpack").Configuration} */
module.exports = (env) => {
    if (env.editor != null) {
        console.info(`Активируем сборку только для редактора ${ env.editor }.`);
    }
    const editor = editors[env.editor];

    if (!env.prod) {
        if (!env.fast)   console.info('--env fast   — включить быстрый лоадер для dev-сборки');
        if (!env.notify) console.info('--env notify — включить десктопные нотификации для dev-сборки');

        if (env.fast) {
            console.info('Используем легковесный @sucrase/webpack-loader для dev-сборки.');
        }
    }

    const outputPath = env.output || "./deploy/web-apps";
    return [
        // api
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/api/documents/api.js",
            output: {
                filename: "api.js",
                path: path.resolve(outputPath, "apps/api/documents"),
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/api/documents/index.html.desktop",
                }),
                new CopyPlugin({
                    patterns: [
                        { from: "./apps/common/main/resources/alphabetletters/**/*", to: copyPath },
                        { from: "./apps/common/main/resources/themes/**/*", to: copyPath },
                        { from: "./apps/common/main/resources/help/*", to: copyPath },
                        { from: "./apps/common/main/resources/help/ru/**/*", to: copyPath, ...noSrc },
                        { from: "./apps/common/main/resources/img/**/*", to: copyPath, ...noTb },
                        {
                            from: "./apps/common/embed/resources/img/logo.svg",
                            to: "../../common/embed/resources/img/logo.svg",
                        },
                    ],
                }),
            ],
        },
        // word
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/documenteditor/main/app.webpack.js",
            output: {
                path: path.resolve(outputPath, "apps/documenteditor/main/"),
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/documenteditor/main/index.webpack.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/documenteditor/main/index_internal.webpack.html",
                    filename: "index_internal.html",
                }),   
                new HtmlWebpackPlugin({
                    template: "./apps/documenteditor/main/index_loader.webpack.html",
                    filename: "index_loader.html",
                }),
                new CopyPlugin({
                    patterns: [
                        { from: "./apps/common/main/resources/symboltable/**/*", to: copyPath },
                        { from: "./apps/documenteditor/main/locale/**/*", to: copyPath },
                        { from: "./apps/documenteditor/main/resources/watermark/**/*", to: copyPath },
                        { from: "./apps/documenteditor/main/resources/help/*", to: copyPath },
                        { from: "./apps/documenteditor/main/resources/help/ru/**/*", to: copyPath, ...noSrc },
                        { from: "./apps/documenteditor/main/resources/help.pdf/**/*", to: copyPath },
                        {
                            from: "./apps/documenteditor/main/resources/img/**/*.{png,jpg,gif,ico}",
                            to: copyPath,
                            ...noTb,
                        },
                    ],
                }),
            ],
        },
        // word embed
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/documenteditor/embed/app.webpack.js",
            output: {
                path: path.resolve(outputPath, "apps/documenteditor/embed/"),
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/documenteditor/embed/index.webpack.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/documenteditor/embed/index_loader.webpack.html",
                    filename: "index_loader.html",
                }),
                new CopyPlugin({
                    patterns: [{ from: "./apps/documenteditor/embed/locale/**/*", to: copyPath }],
                }),
            ],
        },
        // cell
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/spreadsheeteditor/main/app.webpack.js",
            output: {
                path: path.resolve(outputPath, "apps/spreadsheeteditor/main/"),
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/spreadsheeteditor/main/index.webpack.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/spreadsheeteditor/main/index_internal.webpack.html",
                    filename: "index_internal.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/spreadsheeteditor/main/index_loader.webpack.html",
                    filename: "index_loader.html",
                }),
                new CopyPlugin({
                    patterns: [
                        { from: "./apps/spreadsheeteditor/main/locale/**/*", to: copyPath },
                        { from: "./apps/spreadsheeteditor/main/resources/help/*", to: copyPath },
                        { from: "./apps/spreadsheeteditor/main/resources/help/ru/**/*", to: copyPath, ...noSrc },
                        { from: "./apps/spreadsheeteditor/main/resources/formula-lang/**/*", to: copyPath },
                        {
                            from: "./apps/spreadsheeteditor/main/resources/img/**/*.{png,jpg,gif,ico}",
                            to: copyPath,
                            ...noTb,
                        },
                    ],
                }),
            ],
        },
        // cell embed
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/spreadsheeteditor/embed/app.webpack.js",
            output: {
                path: path.resolve(outputPath, "apps/spreadsheeteditor/embed/"),
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/spreadsheeteditor/embed/index.webpack.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/spreadsheeteditor/embed/index_loader.webpack.html",
                    filename: "index_loader.html",
                }),
                new CopyPlugin({
                    patterns: [{ from: "./apps/spreadsheeteditor/embed/locale/**/*", to: copyPath }],
                }),
            ],
        },
        // slide
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/presentationeditor/main/app.webpack.js",
            output: {
                path: path.resolve(outputPath, "apps/presentationeditor/main/"),
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/presentationeditor/main/index.webpack.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/presentationeditor/main/index_internal.webpack.html",
                    filename: "index_internal.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/presentationeditor/main/index_loader.webpack.html",
                    filename: "index_loader.html",
                }),
                new CopyPlugin({
                    patterns: [
                        { from: "./apps/presentationeditor/main/locale/**/*", to: copyPath },
                        { from: "./apps/presentationeditor/main/resources/help/*", to: copyPath },
                        { from: "./apps/presentationeditor/main/resources/help/ru/**/*", to: copyPath, ...noSrc },
                        {
                            from: "./apps/presentationeditor/main/resources/img/**/*.{png,jpg,gif,ico}",
                            to: copyPath,
                            ...noTb,
                        },
                    ],
                }),
            ],
        },
        // slide embed
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/presentationeditor/embed/app.webpack.js",
            output: {
                path: path.resolve(outputPath, "apps/presentationeditor/embed/"),
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/presentationeditor/embed/index.webpack.html",
                }),
                new HtmlWebpackPlugin({
                    template: "./apps/presentationeditor/embed/index_loader.webpack.html",
                    filename: "index_loader.html",
                }),
                new CopyPlugin({
                    patterns: [{ from: "./apps/presentationeditor/embed/locale/**/*", to: copyPath }],
                }),
            ],
        },
        // slide reporter
        {
            extends: path.resolve("./webpack.base.config.js"),
            entry: "./apps/presentationeditor/main/app.reporter.webpack.js",
            output: {
                path: path.resolve(outputPath, "apps/presentationeditor/main/"),
                filename: "app.reporter.js",
            },
            plugins: [
                new HtmlWebpackPlugin({
                    template: "./apps/presentationeditor/main/index.reporter.webpack.html",
                    filename: "index.reporter.html",
                }),
            ],
        },
    ].filter(({ entry }) => {
        return !editor || entry.includes(editor) || entry.includes("api.js");
    });
};
