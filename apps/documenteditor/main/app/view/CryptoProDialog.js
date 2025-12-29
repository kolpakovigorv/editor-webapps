define('documenteditor/main/app/view/CryptoProDialog',[], function () { // R7 [
    'use strict';
    DE.Views.CryptoProDialog = Common.UI.Window.extend(
        _.extend(
            {
                applyFunction: void 0,
                initialize: function initialize(options) {
                    this.txtTitle = options.txtTitle;
                    this.txtStatus = options.txtStatus;
                    this.details = [].concat(options.details || []);
                    this.typeMsg = options.typeMsg;
                    var obj = {};
                    _.extend(
                        obj,
                        {
                            width: 450,
                            header: !0,
                            height: 'auto',
                            cls: 'modal-dlg',
                            title: this.txtTitle,
                            details: this.details,
                            buttons: ['ok']
                        },
                        options,
                    ),
                        (this.template =
                            '\n<style>\n.box-row {\ndisplay: flex;\nflex-wrap: wrap;\nmargin: 0 0;\n}\n.box-nowrap {\n-ms-flex-wrap: nowrap!important;\nflex-wrap: nowrap!important;\n}\n.box-row > * {\ndisplay: block;\npadding: 0 0;\n}\n.box-col {\n-ms-flex-preferred-size: 0;\nflex-basis: 0;\n-webkit-box-flex: 1;\n-ms-flex-positive: 1;\nflex-grow: 1;\nmax-width: 100%;\n}\n.box-col-title-img {\nflex: 0 0 26px;\nmax-width: 26px;\n}\n.box-col-6 {\nflex: 0 0 50%;\nmax-width: 50%;\n}\n.box-col-6 {\nflex: 0 0 50%;\nmax-width: 50%;\n}\n.box-col-3 {\nflex: 0 0 33%;\nmax-width: 33%;\n}\n.box-col-12 {\nflex: 0 0 100%;\nmax-width: 100%;\n}\n\n.mb-1 {\nmargin-bottom: 10px;\n}\n\n.box-button {\ndisplay: block;\nwidth: 100%;\nheight: 50px;\n}\n\n.textCenter {\ntext-align: center;\n}\n\n.cryptopro-details {\nmargin: 15px 0 0 0px;\nmax-height: 300px;\noverflow-y: auto;\n}\n\n#cryptopro-sign-details dl {\npadding: 0;\nmargin: 0 0 6px;\nfont-size: 11px;\nline-height: 15px;\noverflow-wrap: break-word;\n}\n#cryptopro-details dl dt {\nfont-weight: 700;\ncolor: #7D858C;\ncolor: var(--text-normal, #7D858C);\n}\n#cryptopro-details dl dd {\ncolor: #444444;\ncolor: var(--text-normal, #444444);\n}\n</style>\n\n<div class="box">\n<div>\n\t<div class="box-row">\n\t\t<div class="box-col-12 mb-1">\n\t\t\t<div class="box-row box-nowrap" style="margin-bottom:15px">\n\t\t\t\t<div class="box-col-title-img">\n\t\t\t\t\t<img style="display:none; margin-right:5px;" id="cryptopro-img-error" src="'
                                .concat(
                                    this.imgErrorB64,
                                    '">\n\t\t\t\t\t<img style="display:none; margin-right:5px;" id="cryptopro-img-success" src="',
                                )
                                .concat(
                                    this.imgSuccessB64,
                                    '">\n\t\t\t\t\t<img style="display:none; margin-right:5px;" id="cryptopro-img-info" src="',
                                )
                                .concat(
                                    this.imgInfoB64,
                                    '">\n\t\t\t\t</div>\n\t\t\t\t<div class="box-col">\n\t\t\t\t\t<strong style="vertical-align:middle">',
                                )
                                .concat(
                                    this.txtStatus,
                                    '</strong>\n\t\t\t\t</div>\n\t\t\t</div>\n\t\t\t<div id="cryptopro-details" class="cryptopro-details"></div>\n\t\t</div>\n\t\t<div class="box-col-3">\n\t\t</div>\n\t\t<div class="box-col-3">\n\t\t</div>\n\t\t<div class="box-col-3">\n\t\t</div>\n\t</div>\n</div>\n</div>',
                                )),
                        (this.api = this.api);
                    this.handler = options.handler;
                    this.settings = options.settings;
                    obj.tpl = _.template(this.template)(obj);
                    Common.UI.Window.prototype.initialize.call(this, obj);
                },
                render: function render(t) {
                    var _this = this;
                    Common.UI.Window.prototype.render.call(this);
                    var $window = this.getChild();
                    var generateHtml = function generateHtml(d) {
                        return '\n<div class="box-row box-nowrap" style="margin-bottom:15px">\n<div class="box-col-auto">\n\t<img style="margin-right:10px; visibility: '
                            .concat(d._icon === 'success' ? 'visible' : 'hidden', ';" src="')
                            .concat(_this.imgSuccessB64, '">\n</div>\n<div class="box-col" id="cryptopro-sign-details">\n')
                            .concat(
                                Object.keys(d)
                                    .map(function (k) {
                                        if (k[0] === '_') return;
                                        return '\n<dl>\n<dt>'.concat(k, '</dt>\n<dd>').concat(d[k], '</dd>\n</dl>\n');
                                    })
                                    .join(''),
                                '\n</div>\n</div>\n',
                            );
                    };
                    var detailsView = this.details
                        .map(function (d) {
                            return '<div class="box-row box-nowrap" style="margin-bottom:15px">\n<div class="box-col-auto">\n\t<img style="margin-right:10px; visibility: '
                                // .concat(d._icon === 'success' ? 'visible' : 'hidden', ';" src="')
                                .concat(d._icon ? 'visible' : 'hidden', ';" src="')
                                .concat(d._icon === 'success' ? _this.imgSuccessB64 : _this.imgErrorB64, '">\n</div>\n<div class="box-col" id="cryptopro-sign-details">\n')
                                .concat(
                                    Object.keys(d)
                                        .map(function (k) {
                                            if (k[0] === '_' || !d[k]) return;
                                            return '<dl>\n<dt>'.concat(k, '</dt>\n<dd>').concat(d[k], '</dd>\n</dl>');
                                        })
                                        .join(''),
                                    '\n</div>\n</div>',
                                );
                        })
                        .join('');
                    $window.findById('#cryptopro-details').html(detailsView);
                    $window.findById('#cryptopro-img-'.concat(this.typeMsg)).show();
                    $window.find('.dlg-btn').on('click', _.bind(this.onBtnClick, this));

                    const bodyHeight = $window.find('.body').height()
                    const windowHeight = $window.height()

                    setTimeout(function() {
                        let windowHeightReal = $window.height() ? $window.height() : windowHeight
                        let bodyHeightReal = $window.find('.body').height()
                        const diffBodyHeight = Math.abs(bodyHeightReal - bodyHeight)

                        if (diffBodyHeight > 0) {
                            _this.setHeight(windowHeightReal + diffBodyHeight);
                        }
                    }, 0)

                    var heightWindow = $window.find('.body').height() + $window.find('.header').height() + 44;
                    // this.setHeight(heightWindow);
                },
                onBtnClick: function onBtnClick(event) {
                    this._handleInput(event.currentTarget.attributes['result'].value);
                },
                _handleInput: function _handleInput(state) {
                    if (this.options.handler) this.options.handler.call(this, this, state);
                    this.close();
                },
                show: function show() {
                    Common.UI.Window.prototype.show.apply(this, arguments);
                },
                txtOk: 'Ok',
                imgSuccessB64:
                    'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTggMWE3IDcgMCAxMC4wMDEgMTQuMDAxQTcgNyAwIDAwOCAxem0zLjAyMyA0LjcxNGwtMy4yOSA0LjU2M2EuNDk2LjQ5NiAwIDAxLS44MDggMGwtMS45NDgtMi43YS4xMjUuMTI1IDAgMDEuMTAxLS4xOTloLjczM2EuNS41IDAgMDEuNDA1LjIwOEw3LjMyOCA5LjEzbDIuNDU2LTMuNDA3YS41LjUgMCAwMS40MDUtLjIwN2guNzMzYy4xMDEgMCAuMTYuMTE1LjEwMS4xOTh6IiBmaWxsPSIjNUI5RjI3Ii8+PC9zdmc+',
                imgErrorB64:
                    'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTggMWE3IDcgMCAxMC4wMDEgMTQuMDAxQTcgNyAwIDAwOCAxem0yLjU4NCA5LjY2bC0xLjAzLS4wMDVMOCA4LjgwM2wtMS41NTIgMS44NS0xLjAzMi4wMDVhLjEyNC4xMjQgMCAwMS0uMTI1LS4xMjVjMC0uMDMuMDEtLjA1OC4wMy0uMDgxTDcuMzUyIDguMDMgNS4zMiA1LjYxYS4xMjUuMTI1IDAgMDEuMDk1LS4yMDZsMS4wMzMuMDA0TDggNy4yNTlsMS41NTItMS44NSAxLjAzLS4wMDRjLjA3IDAgLjEyNi4wNTQuMTI2LjEyNWEuMTMuMTMgMCAwMS0uMDMuMDhsLTIuMDMgMi40MjEgMi4wMzIgMi40MjJhLjEyNS4xMjUgMCAwMS0uMDk1LjIwNnoiIGZpbGw9IiNGNTNGMTUiLz48L3N2Zz4=',
                imgInfoB64:
                    'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTggMWE3IDcgMCAxMC4wMDEgMTQuMDAxQTcgNyAwIDAwOCAxem0uNSAxMC4zNzVhLjEyNS4xMjUgMCAwMS0uMTI1LjEyNWgtLjc1YS4xMjUuMTI1IDAgMDEtLjEyNS0uMTI1di00LjI1YzAtLjA2OS4wNTYtLjEyNS4xMjUtLjEyNWguNzVjLjA2OSAwIC4xMjUuMDU2LjEyNS4xMjV2NC4yNXpNOCA2YS43NS43NSAwIDAxMC0xLjVBLjc1Ljc1IDAgMDE4IDZ6IiBmaWxsPSIjN0Q4NThDIi8+PC9zdmc+',
            },
            DE.Views.CryptoProDialog || {},
        ),
    );
});// R7 ]