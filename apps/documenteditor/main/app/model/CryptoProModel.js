define('documenteditor/main/app/model/CryptoProModel',['backbone'], function (Backbone) {
    'use strict';
    DE.Models = DE.Models || {};
    DE.Models.CryptoProModel = Backbone.Model.extend(_.extend(
        {
            initialize: function initialize() {
                this.set({isSupportWatermark: true})
            },
            defaults: {
                selectedIndex: -1,
                selectedId: '',
                list: [],
                cosignFilePath: '',
                isSupportWatermark: true
            },

            // isHideWatermark: function () {
            //     if (this.get('cosignFilePath')) {
            //         return true
            //     }
            //     // if (!this.get('isSupportWatermark')) {
            //     //     return true
            //     // }
            //     return false
            // },

            getList: function getList(provider) { // R7 
                var list = [];
                var providerType = 0; // R7
                var res = JSON.parse(
                    window.AscDesktopEditor.execCommand(
                        'kzn_unit',
                        JSON.stringify({
                            method: 'get_list',
                            args: { // R7 [
                                provider : provider || (providerType === 0) ? "CryptoPRO" : ((providerType === 1) ? "Native" : "OpenSSL") // R7
                            } // R7 ]
                        }),
                    ),
                );

                if (res && res.error != null) {
                    console.error(res.error);
                    throw new Error(res.error)
                } else {
                    list = this.parseInfo(res.data);
                    list = this.transformList(list);
                }
                return list;
            },
            // [R7 - getProviderList
            getProviderList: function getProviderList() {
                try {
                
                    var list = [];
                    var res = JSON.parse(
                        window.AscDesktopEditor.execCommand(
                            'kzn_unit',
                            JSON.stringify({
                                method: 'get_providers',
                                args: null
                            }),
                        ),
                    );
                    // console.log('getProviderList - res ', res);
                    if (res && res.data && res.data.length) {
                        var newRes = res.data.map(function(provider) {
                            var providerTranslateTxt = '';
                            switch (provider) {
                                case 'CryptoPRO': providerTranslateTxt = 'КриптоПРО'; break;
                                case 'Native'   : providerTranslateTxt = 'Родной'   ; break;
                                case 'OpenSSL'  : providerTranslateTxt = 'OpenSSL'  ; break;
                                default: providerTranslateTxt = 'КриптоПРО'; break;
                            }
                            return { value: provider, displayValue: providerTranslateTxt };
                        });
                        // console.log('getProviderList - new res ', newRes);
                        list = newRes;
                    }
                    return list;
                } catch (err) {
                    console.warn(err)
                }
            },
            // R7]
            sign: function sign(data) {
                var _this = this;
                var signId = data.selectedId;

                if (!signId) return;
                var certInfo = this.getCertInfo(signId);
                if (!certInfo) {
                    console.error('No certInfo data. data', data);
                    return;
                }
                var watermarkKeys = Object.keys(data['watermark'] || {});

                if (this.get('cosignFilePath')) { // Соподпись
                } else { // Подпись
                    if (data.signType === this.attach && data.visualStamp) { // Присоединенная
                        if (!['x', 'y', 'x2', 'y2', 'page', 'font_height'].every((el) => watermarkKeys.includes(el)) ) {
                            console.error('No watermark data. data:', data);
                            return;
                        }
                    }
                }

                // function rmFile(path) {
                //     var req = JSON.stringify({
                //         method: 'rm',
                //         args: {
                //             file: path,
                //         },
                //     });
                //     window.AscDesktopEditor.execCommand('kzn_unit', req);
                // }

                // function renameFile(fileIn, fileOut) {
                //     var req = JSON.stringify({
                //         method: 'mv',
                //         args: {
                //             file_in: fileIn,
                //             file_out: fileOut,
                //         },
                //     });
                //     window.AscDesktopEditor.execCommand('kzn_unit', req);
                // }

                function showStatus(status, isError, details) {
                    new DE.Views.CryptoProDialog({
                        txtTitle: _this.txtTitle,
                        txtStatus: status,
                        typeMsg: isError ? 'error' : null,
                        details: details,
                    }).show();
                }
                var signDocument = async function signDocument(file, signType, signStandard, tspUrl, signInfo, watermark, visualStamp) {
                    var attachType = 0; // R7 [
                    if (signType === _this.detach) {
                        attachType = 0;
                    }
                    if (signType === _this.attach) {
                        attachType = 1;
                    }
                    if (signType === _this.pades) {
                        attachType = 2;
                    }
                    var providerType = 0; // R7 ]
                    // var fileSig = file;
                    // if (!isAttach) {
                    //     fileSig = file.replace(/.pdf$/, '.pdf.sgn');
                    // }
                    return new Promise(function (resolve, reject) {
                        try {
                        
                            const serialNumber = certInfo.SerialNumber.replace(/^0x/, '').toLowerCase();
                            const owner = certInfo.Subject.CN;
                            const notBefore = JSON.stringify(certInfo.NotBefore).slice(1, 11);
                            const notAfter = JSON.stringify(certInfo.NotAfter).slice(1, 11);
                            const txtWatermark = `Действителен: с ${notBefore} до ${notAfter}`;
                            let cosign = _this.get('cosignFilePath') ? true : false

                            let request = {
                                method:"sign",
                                args: {
                                  sign_info: {
                                    provider : (providerType === 0) ? "CryptoPRO" : ((providerType === 1) ? "Native" : "OpenSSL"), // R7
                                    search_string: window.btoa(unescape(encodeURIComponent(certInfo.SerialNumber))),
                                    cades_type: (signStandard === _this.xLong1) ? "CadesXLongType1":"CadesBes", // R7
                                    tsp_url: tspUrl, 
                                    ocsp_url: "ocsp url", 
                                    attach_type: (attachType === 0) ? "Detached" : ((attachType === 1) ? "Attached" : "PAdES"), // R7
                                    cosign: cosign,
                                    watermark: {
                                      clickable: false, 
                                      page: data['watermark'].page -1,
                                      x: watermark.x,
                                      y: watermark.y,
                                      x2: watermark.x2,
                                      y2: watermark.y2,
                              
                                      strings: [{
                                        isBase64: true,
                                        text: window.btoa(unescape(encodeURIComponent("ДОКУМЕНТ ПОДПИСАН"))),
                                        font_size: 9,
                                        font: "Liberation Mono",
                                        alignment: "Center"
                                      },
                                      {
                                        isBase64: true,
                                        text: window.btoa(unescape(encodeURIComponent("ЭЛЕКТРОННОЙ ПОДПИСЬЮ"))),
                                        font_size: 9,
                                        font: "Liberation Mono",
                                        alignment: "Center"
                                      },
                                      {
                                        isBase64: true,
                                        text: window.btoa(unescape(encodeURIComponent(`Сертификат: ${serialNumber}`))),
                                        font_size: 10,
                                        font: "Liberation Mono",
                                        alignment: "Left"
                                      },
                                      {
                                        isBase64: true,
                                        text: window.btoa(unescape(encodeURIComponent(`Владелец: ${owner}`))),
                                        font_size: 10,
                                        font: "Liberation Mono",
                                        alignment: "Left"
                                      },
                                      { // R7 [
                                        isBase64: true,
                                        text: window.btoa(unescape(encodeURIComponent(`Дата подписи: <sign_date:%d.%m.%y %R>`))),
                                        font_size: 10,
                                        font: "Liberation Mono",
                                        alignment: "Left"
                                      },// R7 ]
                                      {
                                        isBase64: true,
                                        text: window.btoa(unescape(encodeURIComponent(`Действителен: с ${notBefore} до ${notAfter}`))),
                                        font_size: 10,
                                        font: "Liberation Mono",
                                        alignment: "Left"
                                      }],
                                    }
                                  },

                                  file: window.btoa(unescape(encodeURIComponent(file))),
                                //   output_file: window.btoa(unescape(encodeURIComponent(fileSig)))

                                }
                            }

                            if (cosign) {
                                //delete request.args.sign_info['tsp_url'] R7
                                delete request.args.sign_info['ocsp_url']
                                delete request.args.sign_info['cades_type']
                            }

                            if (cosign || !visualStamp) {
                                delete request.args.sign_info['watermark']
                            }

                            console.log('request', request)
                            var _data = JSON.parse(window.AscDesktopEditor.execCommand('kzn_unit', JSON.stringify(request)));
                            
                             // if exist error on step sign
                            if (!_data || (_data && _data.error && _data.error[0])) {
                                return reject(new Error(_data && _data.error.join(' ')));
                            } // verify document

                            // if (isAttach) {
                                // rmFile(file);
                                // renameFile(fileSig, file);
                            // }
                            try {
                                // R7 [
                                var verifyFile = file;
                                // resolve(_this.verify(verifyFile));
                                if (_data && _data.data) {
                                    verifyFile=decodeURIComponent(escape(window.atob(_data.data)));
                                }
                                resolve(_this.verify(verifyFile, providerType));
                                // R7 ]
                            } catch (err) {
                                reject(err);
                            }
                        } catch (err) {
                            reject(err);
                        }
                    });
                };
                var waitWindow = new Common.UI.LoadMask({
                    owner: $('#viewport'),
                });
                waitWindow.setTitle(_this.txtTitle);
                waitWindow.show();
                function withPdfChecking(file) { // R7
                    if (!file) return waitWindow.hide();
                    signDocument(file, data.signType, data.signStandard, data.tspUrl, certInfo, data.watermark, data.visualStamp).then(
                        function (data) {
                            waitWindow.hide()
                            showStatus(_this.txtShowStatus, false, data.details)
                        },
                        function (err) {
                            console.log(err)
                            waitWindow.hide();

                            function isString(value) {
                                return typeof value === 'string' || value instanceof String;
                            }

                            var details = {
                                [_this.txtDocument]: file
                            };

                            if (err && isString(err)) {
                                details[_this.txtAdditionalInfoError] = err
                            }
                            if (err && err.message) {
                                details[_this.txtAdditionalInfoError] = Common.Locale.translateTemplate(err.message)
                            }
                            if (err && err.error && err.error[0]) {
                                details[_this.txtAdditionalInfoError] = err.error
                            }
                            return showStatus(_this.txtShowErrorStatus, true, details);
                        },
                    );
                }
                if (this.get('cosignFilePath')) {
                    withPdfChecking(this.get('cosignFilePath')) // R7
                } else {
                    // R7 [
                    if (data.signType === this.attach) {
                        window.AscDesktopEditor.LocalFileSaveAs('saveas=true,recentsadd=false', '', '', 0x0200 + 0x0009, withPdfChecking);
                    } else {
                        window.AscDesktopEditor.LocalFileSaveAs('saveas=true', '', '', 0x0200 + 0x0009, withPdfChecking);
                    }
                    // R7 ]
                }
            },
            verify: function verify(path, providerType) {
                var _this2 = this;

                // var result;
                // try {
                //     var FORMATS = ['.sgn', '.dat']
                //     var endPath = path.slice(-4)
                
                //     for (var i = 0, len = FORMATS.length; i < len; i++) {
                //         var format = FORMATS[i]

                //         if (endPath === format) {
                //             throw new Error(
                //             `Cryptopro model verify: this file already has the ${format} extension`
                //             )
                //         }
                
                //         var pathSign = path + format;
                //         result = JSON.parse(
                //             window.AscDesktopEditor.execCommand(
                //             'kzn_unit',
                //             JSON.stringify({
                //                 method: 'exists',
                //                 args: {
                //                 file: window.btoa(unescape(encodeURIComponent(pathSign))),
                //                 },
                //             }),
                //             ),
                //         );
                //         if (result && result.data && result.data == 1) {
                //             path = pathSign;
                //             break
                //         }
                //     }
                // } catch (err) {
                //     console.log(err);
                // }
                //var providerType = 0; // R7
                var status;
                if (undefined === providerType || undefined === providerType) {
                status = JSON.parse(
                    window.AscDesktopEditor.execCommand(
                    'kzn_unit',
                    JSON.stringify({
                        method: 'verify',
                        args: {
                        file: window.btoa(unescape(encodeURIComponent(path))),
                        },
                    }),
                    ),
                )
                } else {
                status = JSON.parse(
                    window.AscDesktopEditor.execCommand(
                    'kzn_unit',
                    JSON.stringify({
                        method: 'verify',
                        args: {
                        provider : (providerType === 0) ? "CryptoPRO" : ((providerType === 1) ? "Native" : "OpenSSL"),
                        file: window.btoa(unescape(encodeURIComponent(path))),
                        },
                    }),
                    ),
                )
                }
                if (!status || (status && status.error && status.error.length && !status.data)) {
                    throw new Error(status.error || 'Cryptopro: Couldnt get the verification result')
                }
                status['details'] = [];
                status.data.forEach(function (item) {
                    var details = {}
                    var SUCCESS = 'success'
                    var ERROR = 'error'

                    if (item && item.Signer || item.Subject || item.Issuer) {
                        if ('Verifyed' in item) {
                            details['_icon'] = item.Verifyed ? SUCCESS : ERROR
                        }

                        try {
                            var list = _this2.parseInfo([item])
                            list = _this2.transformList(list)
                    
                            if (list && list[0]) {
                            if (list[0].Issuer && list[0].Issuer.CN) {
                                details[_this2.txtCertCentr] = list[0].Issuer.CN
                            }
                    
                            if (list[0].Subject && list[0].Subject.CN) {
                                details[_this2.txtCertSubject] = list[0].Subject.CN
                            }
                            if (list[0].Signer) {
                                details[_this2.txtCertSubject] = list[0].Signer
                            }
                            }
                    
                            var signingTime = _this2.parseUtcDate(list && list[0] && list[0].SigningTime).toLocaleString('ru-RU')
                            if (signingTime && !signingTime.includes('Invalid Date')) {
                            details[_this2.txtCertSignTime] = signingTime
                            }
                        } catch (err) {
                            details[_this2.txtAdditionalInfoError] = err
                        }
                    }
                
                    if (details._icon) {
                        status['details'].push(details);
                    }
                });

                if (status && status.error && status.error.length) {
                    status['details'].push({ 
                        [_this2.txtAdditionalInfoError]: status.error.join(' ')
                    });

                }
                return status;
            },
            // R7 [
            extract: function extract(path) {
                var _this2 = this;
                var providerType = 0;
                var execresult = window.AscDesktopEditor.execCommand(
                    'kzn_unit',
                    JSON.stringify({
                        method: 'extract',
                        args: {
                        provider : (providerType === 0) ? "CryptoPRO" : ((providerType === 1) ? "Native" : "OpenSSL"),
                        file: window.btoa(unescape(encodeURIComponent(path))),
                        },
                    }));
                var status = JSON.parse(execresult);
                if (!status || (status && status.error && status.error.length && !status.data)) {
                    throw new Error(status.error || 'Cryptopro: Couldnt get the extraction result')
                }
                status['details'] = [];

                if (status && status.error && status.error.length) {
                    status['details'].push({ 
                        [_this2.txtAdditionalInfoError]: status.error.join(' ')
                    });

                }
                return status;
            },
            // R7 ]
            transformList: function transformList(list) {
                var _this3 = this;
                return list.map(function (x) {
                    try {
                        if (x.Signer) {
                            x.Signer = _this3.parseInfo([x.Signer]);
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMTLSR')
                    }

                    try {
                        if (x.Issuer) {
                            x.Issuer = _this3.parseSignRaw(x.Issuer);
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMTLI')
                    }

                    try {
                        if (x.Subject) {
                            x.Subject = _this3.parseSignRaw(x.Subject);
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMTLS')
                    }

                    try {
                        if (x.NotAfter) {
                            x.NotAfter = _this3.parseUtcDate(x.NotAfter);
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMTLNA')
                    }

                    try {
                        if (x.NotBefore) {
                            x.NotBefore = _this3.parseUtcDate(x.NotBefore);
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMTLNB')
                    }
                    return x;
                });
            },
            parseInfo: function parseInfo(list) {
                if (!Array.isArray(list)) {
                    throw new Error('ECPMPINA')
                }

                return list.map(function (i) {
                    try {
                        if (i.Signer) {
                            i.Signer = b64parse(i.Signer)
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMPIPSR')
                    }
                    
                    try {
                        if (i.Issuer) {
                            i.Issuer = b64parse(i.Issuer)
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMPIPI')
                    }

                    try {
                        if (i.Subject) {
                            i.Subject = b64parse(i.Subject)
                        }
                    } catch (err) {
                        console.error(err)
                        throw new Error('ECPMPIPS')
                    }

                    function b64parse(str) {
                        return atob(str)
                            .split('')
                            .map(function (x) {
                                var c = x.charCodeAt();
                                if (c >= 192) {
                                    return c - 192 + 1040;
                                }
                                return c;
                            })
                            .map(function (c) {
                                return String.fromCharCode(c);
                            })
                            .join('');
                    }
                    return i;
                });
            },
            getCertInfo: function getCertInfo(id) {
                var certInfo = this.get('list').find(function (element) {
                    return element.SerialNumber === id;
                });
                return certInfo;
            },
            parseUtcDate: function (date) {
                const regex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2}) UTC$/;
                if (regex.test(date)) {
                    return new Date(
                        date.replace(regex, (_, p1, p2, p3, p4, p5, p6) =>
                            new Date(Date.UTC(+p3, +p2 - 1, +p1, +p4, +p5, +p6)).toISOString(),
                        ),
                    );
                }
                date = new Date(date);
                if (!+date) {
                    return new Date('0000-00-00');
                }
                return date;
            },
            parseSignRaw: function parseSignRaw(raw) {
                return Object.fromEntries(
                    raw
                        .split(/^(?:([А-ЯA-Z]+)=)|(?:, ([А-ЯA-Z]+)=)/)
                        .filter(Boolean)
                        .reduce(function (p, n, i, a) {
                            return i % 2 === 0 ? p.concat([[n, a[i + 1]]]) : p;
                        }, [])
                        .map(function (x) {
                            x[1] = x[1].replace(/^"/, '').replace(/"$/, '');
                            return x;
                        }),
                );
            },
            txtAdditionalInfoError: 'Additional information',
            txtCertCentr: 'Center',
            txtCertSignTime: 'Signature time',
            txtCertSubject: 'Signatory',
            txtDocument: 'Document',
            txtShowErrorStatus: 'An error occurred during the document signing process!',
            txtShowStatus: 'The document has been signed!',
            txtTitle: 'Signing the document',
            attach: 'attach',
            detach: 'detach',
            cms: 'bes',
            pades: 'pades', // R7
            xLong1: 'x_long_1'
        },
        DE.Models.CryptoProModel || {},
    ))
});