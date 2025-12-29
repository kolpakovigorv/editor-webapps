/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */

/**
 * Контроллер схем шрифтов {@link Common.Models.FontScheme}
 * Стандартные схемы загружаются единоразово из стандартных схем редактора. Схемы и свойства доступны только для чтения.
 * Пользовательские схемы синхронизируются с `Common.localStorage`. Схемы и их свойства доступны для чтения и записи.
 * Шрифты пользовательских схем проверяются на доступность на данном устройстве - если недоступны,
 * то такую схему нельзя применить (можно изменить или удалить)
 */

window.Common = window.Common || {};
Common.Controllers = Common.Controllers || {};

define(["core", "common/main/lib/collection/FontSchemes"], function() {
    "use strict";

    /** @enum {number} */
    const schemes = {
        STANDARD: 1,
        USER: 2
    };

    /** @enum {keyof backbone~methodMap} */
    const backboneSyncMethods = {
        "CREATE": "create",
        "READ": "read",
        "UPDATE": "update",
        "PATCH": "patch",
        "DELETE": "delete"
    };

    Common.Controllers.FontSchemes = Backbone.Controller.extend(
        (function() {
            return {
                models: ["Common.Models.FontScheme"],
                collections: ["Common.Collections.FontSchemes"],

                initialize() {
                    this.fetched = false;
                    this.standardSchemesData = [];
                    this.fetchStandardSchemesData = _.once(_.bind(this.fetchStandardSchemesData, this));
                },

                onLaunch() {
                    this.store = this.getCollection("Common.Collections.FontSchemes");
                },

                syncUserSchemesWithLocalStorage() {
                    const me = this;
                    const localStorage = Common.localStorage; 
                    const filter = localStorage.getKeysFilter();
                    const appPrefix = filter && filter.length ? filter.split(",")[0] : "";
                    const storeId = `${appPrefix}user-font-schemes`;

                    let userSchemesRaw;
                    try {
                        userSchemesRaw= JSON.parse(localStorage.getItem(storeId));
                    } catch (error) {}
                    const userSchemes = new Map(
                        (Array.isArray(userSchemesRaw) ? userSchemesRaw : []).reduce((acc, scheme) => {
                            if (_.isObject(scheme)) {
                                acc.push([scheme.id, this.prepareSchemeData(scheme)]);
                            }
                            return acc;
                        }, [])
                    );

                    const AscCommon = this.api.getAscCommon();
                    Common.Collections.FontSchemes.prototype.sync = async function(method, model, options) {
                        const onWriteMethodEnd = () => {
                            localStorage.setItem(storeId, JSON.stringify([...userSchemes.values()]));
                            options.success(model.toJSON());
                        };

                        if (model instanceof Backbone.Model) {
                            const preparedData = me.prepareSchemeData(model.toJSON());
                            model.clear().set(preparedData);
                        }

                        switch (method) {
                            case backboneSyncMethods.CREATE: {
                                model.set("id", `${schemes.USER}.${AscCommon.CreateUUID(true)}`);
                                userSchemes.set(model.get("id"), model.toJSON());
                                onWriteMethodEnd();
                                break;
                            }
                            case backboneSyncMethods.READ: {
                                if (model instanceof Backbone.Model) {
                                    options.success(userSchemes.get(model.get("id")).toJSON());
                                } else {
                                    if (!me.fetched) {
                                        await me.fetchStandardSchemesData();
                                    }
                                    options.success([...me.standardSchemesData, ...userSchemes.values()]);
                                }
                                break;
                            }
                            case backboneSyncMethods.UPDATE: {
                                userSchemes.set(model.get("id"), model.toJSON());
                                onWriteMethodEnd();
                                break;
                            }
                            case backboneSyncMethods.DELETE: {
                                userSchemes.delete(model.get("id"));
                                onWriteMethodEnd();
                                break;
                            }
                            default: {
                                options.error(`Method ${method} is not defined`);
                                break;
                            }
                        }
                    };
                    Common.Models.FontScheme.prototype.sync = function(method, model, options) {
                        if (this.collection) {
                            return this.collection.sync.apply(this.collection, arguments);
                        }
                    };
                },

                setApi(api) {
                    this.api = api;
                    this.syncUserSchemesWithLocalStorage();

                    this.api.asc_registerCallback("asc_onFontSchemeChange", (fontScheme) => {
                        /**
                         * реализация как в Microsoft PowerPoint: в ситуации, когда в
                         * `fontScheme.majorFont.latin`, `fontScheme.majorFont.ea`, `fontScheme.majorFont.cs` заданы неидентичные шрифты,
                         * Microsoft PowerPoint отображает шрифт из `.latin`. Аналогично для шрифтов из `fontScheme.minorFont`
                         */
                        Common.NotificationCenter.trigger("schemeFonts:change", { 
                            majorFont: fontScheme.majorFont.latin, 
                            minorFont: fontScheme.minorFont.latin 
                        });
                    });
                },

                async fetch() {
                    if (!this.getCollection("Common.Collections.Fonts").length) {
                        await new Promise((resolve, reject) => {
                            Common.NotificationCenter.on("fonts:load", resolve);
                        });
                    }
                    await this.store.fetch();
                },

                async fetchStandardSchemesData() {
                    const AscCommon = this.api.getAscCommon();
                    const themeLoader = this.api.ThemeLoader;
                    for (let index = 0; index < themeLoader.Themes.EditorThemes.length; index++) {
                        try {
                            const themeData = await themeLoader.getThemeData(index);
                            const scheme = themeData.Theme.themeElements.fontScheme;
                            this.standardSchemesData.push(this.prepareSchemeData({
                                id: `${schemes.STANDARD}.${AscCommon.CreateUUID(true)}`,
                                type: schemes.STANDARD,

                                // используем уникальные названия тем, т.к. названия схем шрифтов в стандартных темах
                                // документа/редактора не уникальны
                                name: themeData.Theme.name,
                                fontMajor: scheme.majorFont.latin,
                                fontMinor: scheme.minorFont.latin
                            }));
                        } catch (error) {}
                    }
                    this.fetched = true;
                },

                getTypes() {
                    return schemes;
                },

                getCurrentScheme() {
                    const currentTheme = this.api.getCurrentTheme();
                    const currentScheme = currentTheme.themeElements.fontScheme;

                    const currentSchemeClone = currentScheme.createDuplicate();
                    const isSchemeCurrent = (scheme) => {
                        currentSchemeClone.name = scheme.get("name");
                        currentSchemeClone.majorFont.setFont(scheme.get("fontMajor"));
                        currentSchemeClone.minorFont.setFont(scheme.get("fontMinor"));
                        return currentSchemeClone.name === currentScheme.name && currentScheme.isIdentical(currentSchemeClone);
                    };

                    return this.store.where({ type: schemes.USER }).find(isSchemeCurrent) ||
                      this.store.where({ type: schemes.STANDARD }).find(isSchemeCurrent);
                },

                sanitizeSchemeData(data) {
                    const unsafeProps = ["name"];
                    _.forEach(unsafeProps, (prop) => {
                        data[prop] = _.escape(data[prop]);
                    });
                    return data;
                },

                prepareSchemeData(data) {
                    const AscFonts = this.api.getAscFonts();
                    const ensureFontsAvailable = (data) => {
                        if (!AscFonts.isFontAvailable(data.fontMajor) || !AscFonts.isFontAvailable(data.fontMinor)) {
                            data.fontNotAvailable = true;
                        } else {
                            delete data.fontNotAvailable;
                        }
                        return data;
                    };
                    return ensureFontsAvailable(this.sanitizeSchemeData(data));
                },

                async setLogicDocumentFontScheme(fontScheme) {
                    if (!this.api.private_GetLogicDocument().changeFontScheme) {
                        throw new Error("Method changeFontScheme is not defined");
                    }

                    const majorFont = fontScheme.get("fontMajor");
                    const minorFont = fontScheme.get("fontMinor");
                    const logicDocument = this.api.private_GetLogicDocument();
                    const curTheme = this.api.getCurrentTheme();

                    const newScheme = curTheme.themeElements.fontScheme.createDuplicate();
                    newScheme.name = fontScheme.get("name");
                    newScheme.majorFont.setFont(majorFont);
                    newScheme.minorFont.setFont(minorFont);

                    try {
                        const AscCommon = this.api.getAscCommon();
                        await AscCommon.g_font_loader.loadFontPromise(majorFont);
                        await AscCommon.g_font_loader.loadFontPromise(minorFont);
                        logicDocument.changeFontScheme(newScheme);
                    } catch (error) {
                        throw error;
                    }
                }
            };
        })()
    );
});
