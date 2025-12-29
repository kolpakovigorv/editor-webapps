/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */

window.Common = window.Common || {};
Common.Models = Common.Models || {};

/**
 * @typedef {Object} Scheme
 * @property {string | null} id генерируется в {@link Common.Controllers.FontSchemes}, первоначально - null 
 * @property {Common.Controllers.FontSchemes~schemes} type
 * @property {string} name название схемы
 * @property {string} fontMajor шрифт заголовка
 * @property {string} fontMinor основной шрифт
 * @property {boolean} [fontNotAvailable] невозможно применить схему из-за недоступности ее шрифтов
 */

define(["backbone"], function(Backbone) {
    "use strict";

    Common.Models.FontScheme = Backbone.Model.extend({
        /** @returns {Scheme} */
        defaults: function() {
            return {
                id: null,
                type: 0,
                name: "",
                fontMajor: "",
                fontMinor: "",
                fontNotAvailable: null
            };
        }
    });
});