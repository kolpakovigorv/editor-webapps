/*
 * R7-Office
 * Copyright © 2024 JSC "R7" r7-office.ru
 */

/**
 * @example
 *      new Common.UI.Banner({
 *          owner: $('#viewport')
 *      });
 *
 *  @property {Object} owner
 *
 *  Component or selector that will be masked.
 *
 */

if (window.Common === undefined) {
    window.Common = {};
}

define([
    'common/main/lib/component/BaseView'
], function () {
    'use strict';

    Common.UI.Banner = Common.UI.BaseView.extend(_.extend({
        options : {
            owner   : document.body
        },

        template: _.template(`
<div class="r7-banner-body">
    <div class="r7-banner__close"></div>

    <div class="r7-banner__row r7-banner__image"></div>

    <div class="r7-banner__row r7-banner__description">
        <div class="r7-banner-title"><%= title %></div>
        <div class="r7-banner-description"><%= description %></div>
    </div>

    <div class="r7-banner__row r7-banner__button">
        <div class="r7-banner-button"><%= more %></div>
    </div>
</div>
        `),

        style: `
<style>
/* хаб */
.r7-banner {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    zoom: 1;
    z-index: 10000;
    background-color: #031829;
    opacity: 0.4;
}

/* тело */
.r7-banner-body {
    position: absolute;
    z-index: 10001;
    max-width: 343px;
    max-height: 500px;
    padding: 16px;
    line-height: 28px;
    border: none;
    background-image: none;
    background-color: #fff;
    border-radius: 6px;
    right: 30px;
    top: 30px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-sizing: border-box;
    overflow: hidden;
}

/* крестик */
.r7-banner__close {
    width: 26px;
    height: 26px;
    background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAABpSURBVHgB3ZJhCsAgCIV17L5rJ7Aj7Ko7gXNsRImZ/e2BEL7el0gAa4mZDyka+MkDJP5Ehke/l2EwRdaQcNiCTIcNiBvePEbnHHq9jG3tJByuejGIt7AK0vyDXd27pU5EvDRAei8AFtQDgiWniqKqohEAAAAASUVORK5CYII=') no-repeat;
    background-color: #eaeaea;
    position: absolute;
    right: 26px;
    top: 26px;
    cursor: pointer;
    background-position: center;
    border-radius: 4px;
}

/* флекс строка */
.r7-banner__row {
    overflow-x: hidden;
}

/* блок визуализации */
.r7-banner__image {
    --height-img: 135px;
    --width-img: 311px;
    display: flex;
    justify-content: center;
    align-items: center;
    width: var(--width-img);
    max-width: var(--width-img);
    height: var(--height-img);
    min-height: var(--height-img);
    max-height: var(--height-img);
}
.r7-banner-image {
    border-radius: 8px;
    height: 100%;
    object-fit: cover;
}

/* блок описания */
.r7-banner__description {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 20px;
    color: #101828;
    max-height: 265px;
}
.r7-banner-title {
    font-size: 22px;
    font-weight: 600;
    line-height: 28px;
    text-align: left;
    white-space: nowrap;
}
.r7-banner-description {
    font-size: 14px;
    font-weight: 400;
    line-height: 20px;
    text-align: left;
    overflow-x: hidden;
    overflow-y: auto;
}

/* блок действия */
.r7-banner__button {
    --height-button: 68px;
    padding-top: 24px;
    overflow: hidden;
    height: var(--height-button);
    min-height: var(--height-button);
    max-height: var(--height-button);
}
.r7-banner-button {
    --height-button: 44px;
    width: 311px;
    height: var(--height-button);
    min-height: var(--height-button);
    max-height: var(--height-button);
    border-radius: 8px;
    background-color: #339AF0;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;

    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
    color: #fff;
}

</style>
        `,

        initialize : function(options) {
            Common.UI.BaseView.prototype.initialize.call(this, options);

            options.image.classList.add('r7-banner-image');
            if (!['title', 'description', 'link', 'image', 'updateId'].every(key => options[key])) {
                return false;
            }
            Object.assign(this, options);

            this.owner     = (this.options.owner instanceof Common.UI.BaseView) ? $(this.options.owner.el) : $(this.options.owner);
            this.loaderEl    = $(this.template({
                more: this.txtReadMore,
                title: this.title,
                description: this.description,
            }));
            this.maskEl = $('<div class="r7-banner"></div>');
            this.timerId = 0;
        },

        render: function() {
            return this;
        },

        internalShowLoader: function() {
            this.owner.append(this.loaderEl);
            this.owner.append(this.style);
            $('.r7-banner__image')
                .empty()
                .append(this.image);

            $('.r7-banner__close').on('click', function () {
                this.hide();
            }.bind(this));

            $('.r7-banner-button').on('click', function () {
                window.open(this.link, '_blank');
                this.hide();
            }.bind(this));

            if (this.owner && this.owner.closest('.r7-window.modal').length==0)
                Common.util.Shortcuts.suspendEvents();
        },

        internalShowMask: function() {
            if (!!this.owner.isMasked) return;

            this.owner.isMasked = true;
            this.owner.append(this.maskEl);
        },

        show: function(immediately) {
            if (!this.title) {
                return;
            }
            this.internalShowMask();

            // The owner is already masked
            if (!!this.owner.hasloader)
                return this;

            this.owner.hasloader = true;

            var me = this;
            if (me.title != me.options.title) {
                me.options.title = me.title;
                $('.r7-banner-title', this.loaderEl).html(me.title);
            }

            if (immediately) {
                me.internalShowLoader();
            } else if (!me.timerId) {
                // show mask after 500 ms if it wont be hided
                me.timerId = setTimeout(function () {
                    me.internalShowLoader();
                }, 500);
            }

            return this;
        },

        hide: function() {
            var owner = this.owner;
            if (this.timerId) {
                clearTimeout(this.timerId);
                this.timerId = 0;
            }

            owner && owner.isMasked && this.maskEl && this.maskEl.remove();
            delete owner.isMasked;

            if (owner && owner.hasloader) {
                if (owner.closest('.r7-window.modal').length==0 && !Common.Utils.ModalWindow.isVisible())
                    Common.util.Shortcuts.resumeEvents();

                this.loaderEl    && this.loaderEl.remove();
            }
            delete owner.hasloader;
        },

        isVisible: function() {
            return !!this.owner.isMasked;
        },
        txtReadMore: 'Read more'
    }, Common.UI.Banner || {}));
})