if (window.Common === undefined) {
    window.Common = {};
}

define([
    'common/main/lib/component/TreeView'
], function () {
    'use strict';
    /**
     * @description: VirtualTreeView - TreeView выше с виртуализацией (рендерятся только видимые элементы)
     */
    Common.UI.VirtualTreeView = Common.UI.TreeView.extend((function () {
        return {
            options: {
                handleSelect: true,
                showLast: true,
                allowScrollbar: false,
                scrollAlwaysVisible: true,
                emptyItemText: '',
                keyMoveDirection: 'both',
                rowHeight: 22,
                buffer: 50,
            },

            initialize: function(options) {
                this.rowHeight = options.rowHeight || this.options.rowHeight;
                this.buffer = options.buffer || this.options.buffer;

                this.cmpEl = this.$el;

                Common.UI.TreeView.prototype.initialize.call(this, options);
            },

            render: function() {
                this.$el.html(this.template());
                this.$el.addClass('virtual-treeview');
                this.$el.css({
                    position: 'relative',
                });

                Common.UI.TreeView.prototype.render.call(this);

                if (!this.scroller) {
                    this.scroller = new Common.UI.Scroller({
                        el: this.$el,
                        minScrollbarLength: 40,
                        wheelSpeed: 10,
                        alwaysVisibleY: true
                    });
                }

                this.$el.off('scroll');
                this.$el.on('scroll', this.onScroll.bind(this));

                this.listenTo(this.store, 'add',    this.updateVisible);
                this.listenTo(this.store, 'reset',  this.updateVisible);

                this.updateVisible();

                return this;
            },

            clearListContent: function() {
                this.$el.find('#filter-list-content').empty();
            },

            onScroll: function() {
                this.onResetItems();
                this.updateVisible();
            },

            onResetItems: function() {
                Common.UI.DataView.prototype.onResetItems.call(this);
            },

            onResetItemsIterator: function(action) {
                const [start, end] = this.getStartStopIndex();
                for (let i = start; i < end; i++) {
                    const record = this.store.at(i);
                    if (record) action(record, i);
                }
            },

            getStartStopIndex: function() {
                const scrollTop = this.$el.scrollTop();
                const containerHeight = this.$el.height();

                let startIndex = Math.floor(scrollTop / this.rowHeight) - this.buffer;
                const endIndex = Math.ceil((scrollTop + containerHeight) / this.rowHeight) + this.buffer;

                let start = Math.max(0, startIndex);
                let end = Math.min(this.store.length, endIndex);

                if (start >= end) {
                    start = Math.max(0, end - this.buffer);
                }

                return [start, end];
            },

            updateVisible: function() {
                const [start, end] = this.getStartStopIndex();
                this.renderRange(start, end);
            },

            renderRange: function(start, end) {
                const inner = this.$el.find('#filter-list-content');

                // смещаем вниз через padding-top
                inner.css('padding-top', `${start * this.rowHeight}px`);

                // padding-bottom для имитации полной высоты
                const bottomPadding = (this.store.length - end) * this.rowHeight;
                inner.css('padding-bottom', `${bottomPadding}px`);

                const byStoreHeight = this.store.length * this.rowHeight;
                // хотя мы передаем фиксированную высоту, контент может быть больше из-за вложенных элементов или переносов строк
                // поэтому высоту контента посчитаем и ставим максимальную
                let totalContentHeight = 0;
                inner.children().each((_, i) => {
                    totalContentHeight += i.getBoundingClientRect().height;
                });
                inner.css('height', `${Math.max(byStoreHeight, totalContentHeight)}px`);
            }
        };
    })());
});