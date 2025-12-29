if (window.Common === undefined) {
    window.Common = {};
}

define([
    'common/main/lib/component/BaseView',
    'underscore',
], function (base, _) {
    'use strict';

    Common.UI.TextDirection = Common.UI.BaseView.extend({
        options     : {
            el: '',
            name: 'direction',
        },
        template    : _.template(`<ul class="text-direction">
                <li class="text-direction-item text-direction-horizontal">
                    <label class="text-direction-label">
                        <input class="text-direction-input" name="<%= name %>" type="radio" value="Horizontal">
                        <span>Надпись</span>
                    </label>
                </li>
                <li class="text-direction-item text-direction-vertical">
                    <label class="text-direction-label">
                        <input class="text-direction-input" name="<%= name %>" type="radio" value="Vertical">
                        <span>Надпись</span>
                    </label>
                </li>
                <li class="text-direction-item text-direction-top-to-bottom">
                    <label class="text-direction-label">
                        <input class="text-direction-input" name="<%= name %>" type="radio" value="TopToBottom">
                        <span>Надпись</span>
                    </label>
                </li>
                <li class="text-direction-item text-direction-bottom-to-top">
                    <label class="text-direction-label">
                        <input class="text-direction-input" name="<%= name %>" type="radio" value="BottomToTop">
                        <span>Надпись</span>
                    </label>
                </li>
            </ul>`),
        initialize  : function(options) {
            Common.UI.BaseView.prototype.initialize.call(this, options);
            if (this.options.el) {
                this.render();
            }
        },
        render      : function() {
            const element = $(this.template({ name: this.options.name }));

            this.options.el.html(element);

            const elements = this.options.el.find('input');

            this.valuesToName = {
                Horizontal: elements.eq(0),
                Vertical: elements.eq(1),
                TopToBottom: elements.eq(2),
                BottomToTop: elements.eq(3),
            };

            elements.on('change', event => {
                this.trigger('change', event.target.value);
            });

            return this;
        },
        setValue(value) {
            const element = this.valuesToName[value] ?? this.valuesToName.Horizontal;

            element.prop('checked', true);
        },
    });
});
