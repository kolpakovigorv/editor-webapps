/*
 * R7-Office
 * Copyright © 2025 JSC "R7" r7-office.ru
 */


define([
    'backbone'
], function(Backbone){ 'use strict';

    const suggestedIcons = {
        'Button': 'btn-button-new',
        'Checkbox':  'btn-checkbox-new',
        'Drop': 'btn-drop-new',
        'Scroll': 'btn-scroll-new',
        'Spin': 'btn-spin-new',
    };

    SSE.Models.FormControlItem = Backbone.Model.extend({
        defaults () {
            return {
                id: Common.UI.getId(),
                type: null,
            };
        },
        suggestedIcon () {
            const type = this.get('type');

            return suggestedIcons[type] || 'svg-icon-bevel';
        },
    });
});
