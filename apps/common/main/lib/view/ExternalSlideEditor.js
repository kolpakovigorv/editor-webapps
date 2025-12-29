/**
 * View встроенного редактора презентаций Ole-объектов
 * Создаёт экземпляр с заданными параметрами, принимает Ole-данные
 */
define([
    'common/main/lib/view/ExternalEditor'
], function () { 'use strict';

    Common.Views.ExternalSlideEditor = Common.Views.ExternalEditor.extend(_.extend({
        initialize : function(options) {
            var _options = {};
            _.extend(_options,  {
                id: 'id-external-slide-editor',
                title: this.textTitle,
                storageName: 'slide-editor',
                sdkplaceholder: 'id-slide-editor-placeholder',
                initwidth: 900,
                initheight: 700,
                minwidth: 860,
                minheight: 275
            }, options);

            this._oleData = null;

            /**
             * Флаг, обозначающий, что необходимо немедленно закрыть редактор после открытия
             * Используется при создании скриншотов канваса для миниатюр
             * @private
             */
            this._isImmediatlySaveAndCloseAfterOpening = false;
            Common.Views.ExternalEditor.prototype.initialize.call(this, _options);
        },

        setOleData: function(data) {
            this._oleData = data;
            if (this._isExternalDocReady)
                this.fireEvent('setoledata', this);
        },

        setImmediatlySaveAndCloseAfterOpening: function() {
            this.$window.css('visibility', 'hidden');
            this._isImmediatlySaveAndCloseAfterOpening = true;
        },

        resetImmediatlySaveAndCloseAfterOpening: function() {
            this.$window.css('visibility', 'unset');
            this._isImmediatlySaveAndCloseAfterOpening = false;
        },

        isImmediatlySaveAndCloseAfterOpening: function() {
            return this._isImmediatlySaveAndCloseAfterOpening;
        },

        textTitle: 'Slide Editor'
    }, Common.Views.ExternalSlideEditor || {}));
});
