/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */

window.Common = window.Common || {};
Common.Collections = Common.Collections || {};

define([
    "backbone",
    "common/main/lib/model/FontScheme"
], function(Backbone) {
    "use strict";

    Common.Collections.FontSchemes = Backbone.Collection.extend({
        model: Common.Models.FontScheme
    });
});