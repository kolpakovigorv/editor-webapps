/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */


define([
    'backbone',
    'spreadsheeteditor/main/app/model/FormControls'
], function(Backbone){ 'use strict';

    SSE.Collections.FormControls = Backbone.Collection.extend({
        model: SSE.Models.FormControlItem
    });
});
