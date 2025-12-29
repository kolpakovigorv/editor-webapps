// R7 [
define('documenteditor/main/app/view/CryptoProSign',[
    'jquery',
    'underscore',
    'text!documenteditor/main/app/template/CryptoProSign.template'
], function ($, _, cryptoProSignTemplate) {
    'use strict';
    DE.Views.CryptoProSign = Common.UI.Window.extend(
        _.extend(
            {
                applyFunction: void 0,
                initialize: function initialize(options) {
                    var obj = {};
                    _.extend(
                        obj,
                        {
                            width: 600,
                            height: 516,
                            header: true,
                            cls: 'modal-dlg',
                            id: 'cryptoprosign-modal',
                            contentTemplate: '',
                            title: this.txtTitle,
                            scope: this
                        },
                        options,
                    );
                    this.format = options.format;
                    this.template = cryptoProSignTemplate;
                    this.handler = options.handler;
                    this.settings = options.settings;
                    obj.tpl = _.template(this.template)(obj);
                    Common.UI.Window.prototype.initialize.call(this, obj);
                },
                render: function render(t) {
                    Common.UI.Window.prototype.render.call(this);
                    this.addSignatureList();
                    this.showDetailCert();
                    var $window = this.getChild();
                    $window.find('.dlg-btn').on('click', _.bind(this.onBtnClick, this));
                    this.subscribeEvents();
                    this.renderSettings();
                    $('#cryptoprosign-tsp-hub').addClass('cryptoprosign-deactivated'); // $('#cryptoprosign-ocsp-hub').addClass('cryptoprosign-deactivated');

                    if (this.model.get('cosignFilePath')) {
                        $("#cryptoprosign-sign").removeClass("inactive");
                        $("#cryptoprosign-select").addClass("inactive");
                        $('#cryptoprosign-settings').hide()
                        $('.cryptoprosign-settings-title').hide()
                    }

                    if (!this.model.get('isSupportWatermark')) {
                        $("#cryptoprosign-sign").removeClass("inactive");
                        $("#cryptoprosign-select").addClass("inactive");
                    }

                    // select a page for a watermark
                    var countPages = window.DE.getController('Viewport').getApi().getCountPages() || 1;
                    var pages = [];
                    for (var i = 1; i <= countPages; i++) {
                        pages.push({
                            value: i,
                            displayValue: i,
                        });
                    }

                    this.cmbPage = new Common.UI.ComboBox({
                        el: $window.findById('#cryptoprosign-watermark-page'),
                        style: 'width: 160px;',
                        editable: false,
                        cls: 'input-group-nr',
                        menuStyle: `max-height: 330px;`,
                        data: pages,
                    });
                    this.cmbPage.setValue(1);
                },
                search: function search(searchText) {
                    var list = this.model.get('list');
                    return list.filter(function (x) {
                        return (
                            (x.Subject['CN'] && x.Subject['CN'].toLocaleLowerCase().includes(searchText.toLocaleLowerCase())) ||
                            (x.Issuer['CN'] && x.Issuer['CN'].toLocaleLowerCase().includes(searchText.toLocaleLowerCase()))
                        );
                    });
                },
                show: function show() {
                    Common.UI.Window.prototype.show.apply(this, arguments);
                    var t = this;
                },
                renderSettings: function renderSettings() {
                    var _this = this;
                    this.signType = new Common.UI.ComboBox({
                        el: $('#cryptoprosign-type-hub')[0],
                        cls: 'input-group-nr',
                        id: 'cryptoprosign-type',
                        style: 'width: 100%;',
                        editable: false,
                        menuCls: 'scrollable-menu',
                        menuStyle: 'min-width: 55px;max-height: 270px;',
                        data: [
                            {
                                value: this.model.attach,
                                displayValue: this.txtAttach,
                            },
                            {
                                value: this.model.detach,
                                displayValue: this.txtDetach,
                            },
                            { // R7 [
                                value: this.model.pades,
                                displayValue: this.txtPAdES,
                            }, // R7 ]
                        ],
                    }).on('selected', function (combo, record) {
                        _this.resetCheckboxSignVisual()

                        // _this.chSignVisual.setValue('unchecked')
                        if (record.value === _this.model.attach || record.value === _this.model.pades) { // R7
                            // $('#cryptoprosign-visual-hub').removeClass("inactive");
                            if (_this.chSignVisual.getValue() === 'checked') {
                                $("#cryptoprosign-sign").removeClass("inactive");
                                $("#cryptoprosign-select").addClass("inactive");
                            }
                        } else {
                            // $('#cryptoprosign-visual-hub').addClass("inactive");
                        }
                    });
                    this.signType.setValue(this.model.attach);
                    this.signStandard = new Common.UI.ComboBox({
                        el: $('#cryptoprosign-standart-hub')[0],
                        cls: 'input-group-nr',
                        id: 'cryptoprosign-type',
                        style: 'width: 100%;',
                        editable: false,
                        menuCls: 'scrollable-menu',
                        menuStyle: 'min-width: 55px;max-height: 110px;',
                        data: [
                            {
                                value: this.model.cms,
                                displayValue: this.txtCms,
                            },
                            // {
                            //   value: this.model.xLong1, R7
                            //   displayValue: this.txtXlong1
                            // }
                        ],
                    }).on('selected', function (combo, record) {
                        
                        if (record.value === _this.model.xLong1) {
                            $('#cryptoprosign-tsp-hub').removeClass('cryptoprosign-deactivated');
                            $('#cryptoprosign-tsp').removeAttr('disabled');
                        } else {
                            $('#cryptoprosign-tsp-hub').addClass('cryptoprosign-deactivated');
                            $('#cryptoprosign-tsp').attr('disabled', true);
                        }
                    });
                    this.signStandard.setValue(this.model.cms);

                    // [R7 - cryptoProvider
                    this.cryptoProvider = new Common.UI.ComboBox({
                        el: $('#crypto-provider-hub')[0],
                        cls: 'input-group-nr',
                        id: 'crypto-provider',
                        style: 'width: 100%;',
                        editable: false,
                        menuCls: 'scrollable-menu',
                        menuStyle: 'min-width: 55px;max-height: 270px;',
                        data: this.model.getProviderList(),
                    })
                    .on('selected', function (combo, record) {
                        // console.log(combo, record);
                        _this.model.getList(record.value);
                    });

                    this.cryptoProvider.setValue(this.model.getProviderList()[0].value);
                    // R7]

                    this.chSignVisual = new Common.UI.CheckBox({
                        el: $('#cryptoprosign-visual-hub')[0],
                        labelText: this.txtSignVisual,
                    }).on('change', function (event) {
                        var isCheckboxChecked = event.checked;
                        if (isCheckboxChecked) {
                            $("#cryptoprosign-select").removeClass("inactive");
                            $("#cryptoprosign-sign").addClass("inactive");
                        } else {
                            $("#cryptoprosign-sign").removeClass("inactive");
                            $("#cryptoprosign-select").addClass("inactive");
                        }
                    });
                    this.resetCheckboxSignVisual()
                },
                renderList: function renderList(list) {
                    this.model.set('selectedIndex', -1);
                    this.model.set('selectedId', '');
                    $('#cryptoprosign-select').attr('disabled', '');
                    this.showDetailCert();
                    $('#cryptoprosign-listbox .cryptoprosign-list').empty();
                    if (list.length) {
                        $('#cryptoprosign-listbox .cryptoprosign-noresults').hide();
                    }
                    list.forEach(function (item) {
                        $('#cryptoprosign-listbox .cryptoprosign-list').append(
                            '<div id="'
                                .concat(item.SerialNumber, '" class="cryptoprosign-item ')
                                .concat(
                                    +item.NotAfter > Date.now() ? 'cryptoprosign-active' : 'cryptoprosign-inactive',
                                    '"><div class="cryptoprosign-subject">',
                                )
                                .concat(item.Subject['CN'], '</div><div class="cryptoprosign-issuer">')
                                .concat(item.Issuer['CN'], '</div><div></div></div>'),
                        );
                    });
                },
                showSignplace: function () {
                    $('#cryptoprosign-sign-place').remove();
                    const self = this;
                    let ownerData = this.model.getCertInfo(this.model.get('selectedId'));
                    let SerialNumber;
                    let Subject;
                    let NotAfter;
                    let NotBefore;
                    let SigningTime;
                    let CN;
                    if (ownerData) {
                        SerialNumber = ownerData.SerialNumber;
                        Subject = ownerData.Subject;
                        NotAfter = ownerData.NotAfter;
                        NotBefore = ownerData.NotBefore;
                        SigningTime = ownerData.SigningTime;
                        CN = ownerData.Subject.CN;
                    }

                    var pageSize = window.DE.getController('Viewport').getApi().asc_GetSectionProps();
                    var canvasWidght = pageSize.get_W() || 210;
                    var canvasHeight = pageSize.get_H() || 297;

                    const MAX_SIZE_SIGN_PLACE = 505;

                    const RATE = MAX_SIZE_SIGN_PLACE / (canvasWidght > canvasHeight ? canvasWidght : canvasHeight);
                    const CANVAS_WIDHT = canvasWidght * RATE;
                    const CANVAS_HEIGHT = canvasHeight * RATE;
                    const WIDHT_5_MM_IN_PIXELS = Math.trunc(5 * RATE);
                    const HEIGHT_5_MM_IN_PIXELS = Math.trunc(5 * RATE);

                    const FONT_SIZE_FOR_FORMATS = {
                        A4: -21,
                        A5: -15.4,
                        A6: -10.8,
                    };

                    self.watermark = {
                        font_height: FONT_SIZE_FOR_FORMATS[this.format.format || 'A4'],
                    };

                    const showCanvas = `display: none`;
                    const dragableDiv = `<div id="cryptoprosign-sign-place" height="${CANVAS_HEIGHT}px" width="${CANVAS_WIDHT}px" style='height:${CANVAS_HEIGHT}px;  width:${CANVAS_WIDHT}px; border: 1px solid #cbcbcb; position:relative; background-color: #fff'></div>`;
                    const colorBorderRect = 'rgba(0, 0, 255, 0.8)';
                    const FONT_SIZE_WATERMARK = 7;
                    const fontSizeSignHead = FONT_SIZE_WATERMARK;
                    const fontSizeOwner = FONT_SIZE_WATERMARK;
                    const fontSizeSerialNumber = FONT_SIZE_WATERMARK;
                    const NotBeforeData = JSON.stringify(NotBefore).slice(1, 11);
                    const NotAfterData = JSON.stringify(NotAfter).slice(1, 11);

                    const contentRect = `<div style='display:flex; flex-direction: column; white-space: nowrap; overflow: hidden;'>
<div style='font-size:${fontSizeSignHead}px; align-self: center; color: ${colorBorderRect}'>ДОКУМЕНТ ПОДПИСАН</div>
<div style='font-size:${fontSizeSignHead}px; align-self: center; color: ${colorBorderRect}'>ЭЛЕКТРОННОЙ ПОДПИСЬЮ</div>
<div style='font-size:${fontSizeOwner}px; margin-right: auto; color: ${colorBorderRect}'>Сертификат: <span style='font-size:${fontSizeSerialNumber}px'>${SerialNumber}</span></div>
<div style='font-size:${fontSizeOwner}px; margin-right: auto; color: ${colorBorderRect}'>Владелец: ${CN}</div>
<div style='font-size:${fontSizeOwner}px; margin-right: auto; color: ${colorBorderRect}'>Действителен: c ${NotBeforeData} до ${NotAfterData}</div>
</div>`;
                    const w = 200;
                    const h = 55;

                    $('#btn-choising-place-sign').on('click', function () {
                        self.choisingPlaceCryptoprosign();
                    });
                    $('#cryptoprosign-watermark-location').append(dragableDiv);
                    const dragWraperDiv = document.getElementById('cryptoprosign-sign-place');
                    $(dragWraperDiv).append(
                        `<div id="cryptoprosign-watermark-drogan" style='display: inline-flex; flex-direction: column; cursor:pointer; border: solid ${colorBorderRect} 1px; opacity: 0.85; height: ${h}px; width: ${w}px; position: absolute; left: ${WIDHT_5_MM_IN_PIXELS}px; top: ${HEIGHT_5_MM_IN_PIXELS}px; padding: 2px;'>${contentRect}</div>`,
                    );

                    const dragDiv = document.getElementById('cryptoprosign-watermark-drogan');
                    const cryptoprosignModal = $('#cryptoprosign-modal')[0];

                    var clientX, clientY, startXWatermark, startYWatermark, diffXWindow, diffYWindow;

                    function mousedown(e) {
                        dragWraperDiv.onmousemove = mousemove;
                        dragWraperDiv.onmouseup = mouseup;

                        var diffXWindow = 0;
                        var diffYWindow = 0;

                        clientX = e.clientX;
                        clientY = e.clientY;
                        startXWatermark = getIntFromStr(dragDiv.style.left);
                        startYWatermark = getIntFromStr(dragDiv.style.top);

                        var posXWindow = getIntFromStr(cryptoprosignModal.style.left);
                        var posYWindow = getIntFromStr(cryptoprosignModal.style.top);

                        function mousemove(e) {
                            // diff pos window
                            var curPosXWindow = getIntFromStr(cryptoprosignModal.style.left);
                            if (posXWindow != curPosXWindow) diffXWindow = posXWindow - curPosXWindow;

                            var curPosYWindow = getIntFromStr(cryptoprosignModal.style.top);
                            if (posYWindow != curPosYWindow) diffYWindow = posYWindow - curPosYWindow;

                            // diff pos cursor
                            const diffX = e.clientX - clientX + diffXWindow;
                            const diffY = e.clientY - clientY + diffYWindow;

                            let x = startXWatermark + diffX;
                            if (x < WIDHT_5_MM_IN_PIXELS) x = WIDHT_5_MM_IN_PIXELS;
                            if (x > CANVAS_WIDHT - w - WIDHT_5_MM_IN_PIXELS) x = CANVAS_WIDHT - w - WIDHT_5_MM_IN_PIXELS;

                            let y = startYWatermark + diffY;
                            if (y < HEIGHT_5_MM_IN_PIXELS) y = HEIGHT_5_MM_IN_PIXELS;
                            if (y > CANVAS_HEIGHT - h - HEIGHT_5_MM_IN_PIXELS) y = CANVAS_HEIGHT - h - HEIGHT_5_MM_IN_PIXELS;

                            // set new pos watermark
                            dragDiv.style.left = `${x}px`;
                            dragDiv.style.top = `${y}px`;
                            updatePosWatermark();
                        }

                        function mouseup() {
                            dragWraperDiv.onmousemove = function () {};
                            dragWraperDiv.onmouseup = function () {};
                        }
                    }

                    function updatePosWatermark() {
                        const popWindowLeftCorner = parseElementCornerValue('left', cryptoprosignModal);
                        const popWindowTopCorner = parseElementCornerValue('top', cryptoprosignModal);
                        const dragDivLeftCorner = parseElementCornerValue('left', dragDiv);
                        const dragDivTopCorner = parseElementCornerValue('top', dragDiv);
                        self.watermark['x'] = (dragDivLeftCorner / CANVAS_WIDHT) * 100;
                        self.watermark['y'] = (dragDivTopCorner / CANVAS_HEIGHT) * 100;
                        self.watermark['x2'] = ((dragDivLeftCorner + w) / CANVAS_WIDHT) * 100;
                        self.watermark['y2'] = ((dragDivTopCorner + h) / CANVAS_HEIGHT) * 100;

                        function parseElementCornerValue(param, currentParseEl) {
                            const popWindowCornerStr = currentParseEl.style[param];
                            const popWindowCornerLength = popWindowCornerStr.length;
                            return parseInt(popWindowCornerStr.substr(0, popWindowCornerLength - 2));
                        }
                    }

                    function getIntFromStr(str) {
                        return +/\d+/.exec(str);
                    }

                    dragDiv.onmousedown = mousedown;
                    updatePosWatermark();

                    // resize window
                    const ADDITIONAL_WIDTH_WINDOW = 12;
                    const WINDOW_WIDTH = Math.ceil(
                        $('#cryptoprosign-watermark-location')[0].clientWidth +
                            $('#cryptoprosign-watermark-settings')[0].clientWidth +
                            ADDITIONAL_WIDTH_WINDOW,
                    );
                    $('#cryptoprosign-modal').css('width', `${WINDOW_WIDTH}px`);

                    const ADDITIONAL_HEIGHT_WINDOW = 103;
                    const WINDOW_HEIGHT = Math.ceil($('#cryptoprosign-watermark')[0].clientHeight + ADDITIONAL_HEIGHT_WINDOW);
                    $('#cryptoprosign-modal').css('height', `${WINDOW_HEIGHT}px`);
                },
                showDetailCert: function showDetailCert(el) {
                    var $dls = $('#cryptoprosign-info dl');
                    for (var i = 0; i < $dls.length; i++) {
                        $($dls[i]).find('dd').html(this.txtCertNoData);
                    }
                    if (el) {
                        $('#cryptoprosign-info').removeClass('cryptoprosign-noresult');
                        $('#cryptoprosign-settings').removeClass('cryptoprosign-noresult');
                        $($dls[0])
                            .find('dd')
                            .html(
                                +el.NotAfter > Date.now()
                                    ? `<strong style="color:#5B9F27">${this.txtCertIsValid}</strong>`
                                    : `<strong style="color:#F53F15">${this.txtCertIsInvalid}</strong>`,
                            );
                        $($dls[1]).find('dd').text(el.Subject['CN']);
                        $($dls[2]).find('dd').text(el.Subject['O']);
                        $($dls[3]).find('dd').text(el.Issuer['CN']);
                        $($dls[4]).find('dd').text(el.NotBefore.toLocaleString('ru-RU'));
                        $($dls[5]).find('dd').text(el.NotAfter.toLocaleString('ru-RU'));
                        $($dls[6]).find('dd').text(el.SerialNumber.replace(/^0x/, ''));
                    } else {
                        $('#cryptoprosign-info').addClass('cryptoprosign-noresult');
                        $('#cryptoprosign-settings').addClass('cryptoprosign-noresult');
                    }
                },
                subscribeEvents: function subscribeEvents() {
                    var _this2 = this;
                    var model = this.model;
                    var self = this;
                    $('#cryptoprosign-listbox .cryptoprosign-list').on('click', '.cryptoprosign-item', function () {
                        var $el = $('#cryptoprosign-listbox .cryptoprosign-list .cryptoprosign-item');
                        $el.removeClass('cryptoprosign-selected');
                        var selectedIndex = model.get('selectedIndex');
                        model.set('selectedId', '');
                        self.resetSettings();
                        for (var i = 0, el = $el[i]; i < $el.length; el = $el[++i]) {
                            if (el === this) {
                                if (selectedIndex !== i) {
                                    $(this).addClass('cryptoprosign-selected');
                                    model.set('selectedId', this.id);
                                    selectedIndex = i;
                                } else {
                                    selectedIndex = -1;
                                }
                                model.set('selectedIndex', selectedIndex);
                                break;
                            }
                        }
                        var cert = model.getCertInfo(model.get('selectedId'));
                        self.showDetailCert(cert);
                        if (cert && +cert.NotAfter > Date.now()) {
                            $('#cryptoprosign-sign').removeAttr('disabled');
                            $('#cryptoprosign-select').removeAttr('disabled');
                        } else {
                            $('#cryptoprosign-sign').attr('disabled', '');
                            $('#cryptoprosign-select').attr('disabled', '');
                        }
                    });
                    var $search = $('#cryptoprosign-search');
                    $search.on('input change', function () {
                        var v = $search.val();
                        _this2.renderList(_this2.search(v));
                    });
                },
                resetSettings: function resetSettings() {
                    this.signType.setValue(this.model.attach);
                    this.signStandard.setValue(this.model.cms);
                    $('#cryptoprosign-tsp').val('');
                    //$('#cryptoprosign-tsp').val('http://tax4.tensor.ru/tsp-tensor_gost2012/tsp.srf'); R7
                    // $("#cryptoprosign-tsp-hub").addClass("cryptoprosign-deactivated");
                    this.resetCheckboxSignVisual()
                    // this.chSignVisual.setValue('unchecked')
                    // if (this.signType.getValue() === this.model.attach) {
                    //     $('#cryptoprosign-visual-hub').removeClass("inactive");
                    // } else {
                    //     $('#cryptoprosign-visual-hub').addClass("inactive");
                    // }
                },
                resetCheckboxSignVisual: function resetSettings() {
                    this.chSignVisual.setValue('unchecked')
                    // R7 [
                    $('#cryptoprosign-visual-hub').removeClass("inactive");
                    /*
                    if (this.signType.getValue() === this.model.attach) {
                        $('#cryptoprosign-visual-hub').removeClass("inactive");
                    } else {
                        $('#cryptoprosign-visual-hub').addClass("inactive");
                    }
                    */ 
                    // R7 ]
                },
                addSignatureList: function addSignatureList() {
                    try {
                        var sourceList = this.model.getList();
                        this.model.set('list', sourceList);
                        this.renderList(sourceList);
                    } catch (err) {
                        console.log(err)
                        function isString(value) {
                            return typeof value === 'string' || value instanceof String;
                        }

                        var msg = 'ECPMASLGL';

                        if (isString(err)) {
                            msg = err
                        }

                        if (err && err.message) {
                            msg = Common.Locale.translateTemplate(err.message)
                        }

                        if (err && err.error) {
                            msg = err.error
                        }

                        new DE.Views.CryptoProDialog({
                            txtTitle: this.txtTitle,
                            txtStatus: this.txtErrorGetCertsList,
                            typeMsg: err ? 'error' : null,
                            details: {
                                [this.model.txtAdditionalInfoError]: msg
                            },
                        }).show();
                    }
                },
                onBtnClick: function onBtnClick(event) {
                    this._handleInput(event.currentTarget.attributes['result'].value);
                },
                _handleInput: function _handleInput(state) {
                    clearTimeout(this.timer);
                    if (state === 'sign') {
                        this.watermark = this.watermark || {};
                        this.watermark['page'] = this.cmbPage.getValue() || 1;
                        var signType = this.signType.getValue();

                        // if (this.model.get('cosignFilePath')) {
                        //     signType = this.model.get('signType')
                        // }

                        this.model.sign({
                            selectedId: this.model.get('selectedId'),
                            signType: signType,
                            signStandard: this.signStandard.getValue(),
                            visualStamp : this.chSignVisual.getValue() === 'checked' ? true : false,
                            tspUrl: '', //$("#cryptoprosign-tsp")[0].value,
                            watermark: this.watermark,
                        });
                    }
                    if (state === 'select') {
                        // var isHttpsUrl = function isHttpsUrl(str) {
                        //   var pattern = new RegExp("^https?://"); // protocol
                        //   return pattern.test(str);
                        // };
                        // var tspUrl = $("#cryptoprosign-tsp")[0].value;
                        // if (this.signStandard.getValue() === this.txtXlong1) {
                        //   if (!isHttpsUrl(tspUrl)) {
                        //     return new DE.Views.CryptoProDialog({
                        //       txtTitle: "Подпись документа",
                        //       txtStatus: "Укажите верный адрес службы штампов времени!",
                        //       typeMsg: "error"
                        //     }).show();
                        //   }
                        // }
                        $('#cryptoprosign-select').addClass('inactive');
                        $('#cryptoprosign-sign').removeClass('inactive');
                        $('#cryptoprosign-certs').addClass('inactive');
                        $('#cryptoprosign-watermark').removeClass('inactive');
                        $('#cryptoprosign-sign-place').empty();
                        this.showSignplace();
                        return;
                    }
                    this.model.destroy();
                    this.close();
                },
                CertSerialN: 'Serial number',
                txtAttach: 'Public services',
                txtCancel: 'Cancel',
                txtCertInfo: 'Certificate details',
                txtCertIsInvalid: 'The certificate is invalid',
                txtCertIssued: 'Issued',
                txtCertIsValid: 'The certificate is valid',
                txtCertNoData: 'No data',
                txtCertOrganisation: 'Organization',
                txtCertOwner: 'Certificate owner',
                txtCertPublisher: 'Publisher',
                txtCertStatus: 'Status',
                txtCertValidData: 'Sell by',
                txtCertWasnotChoised: 'Certificate not selected',
                txtCms: 'CMS',
                txtDetach: 'Disconnected',
                txtErrorGetCertsList: 'Error getting list of certificates',
                txtLocationSign: 'Digital signature location',
                txtNoResults: 'No results',
                txtOk: 'Ok',
                txtPAdES: 'Affiliated',
                txtPageForSign: 'Page',
                txtProvider: 'Crypto provider',
                txtProviderCryptoPRO: 'Crypto PRO',
                txtProviderNative: 'Native',
                txtProviderOpenSSL: 'OpenSSL',
                txtSearchCertOnList: 'Search by list of certificates',
                txtSelect: 'Choose',
                txtSign: 'Sign',
                txtSignSettings: 'Signature settings',
                txtSignStandard: 'Signature standard',
                txtSignType: 'Type of signature',
                txtSignVisual: 'Signature visualization',
                txtTitle: 'Sign in PDF',
                txtTryAgain: 'Try again',
                txtTsp: 'Time stamp service address',
                txtVerify: 'Check',
                txtXlong1: 'CAdES-X Long Type 1',
            },
            DE.Views.CryproProSign || {},
        ),
    )
}) // R7 ]