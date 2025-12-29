/*
 * R7-Office
 * Copyright © 2024 JSC "R7" r7-office.ru
 */

define([
	'common/main/lib/util/LocalStorage',
	'common/main/lib/component/Banner',
], function () {
	var localStorage = Common.localStorage;
	var day = (24 * 60 * 60 * 1000);
	var activationTs = +new Date('2024-07-01');

	/*
	var mock = {"updateInfo": {
		"updateId": "21005",
		"updateDate": "2024-05-03T12:00:00Z",
		"releaseDate": "2024-05-03",
		"imageUrl": "https://preview.r7-space.ru/editor202421.jpg",
		"updateUrl": "https://preview-space.vercel.app/?product=101",
		"topic": "Версия 2024.1.3.422",
		"text": "С этим обновлением возможно легко ссылаться на ячейки из других книг, включив ссылки на ячейки в аргументы формулы.Также возможно ссылаться на диапазон ячеек, улучшая способность анализировать и сопоставлять данные из разных источников.....",
		"version": "2024.1.3.422"
	}};
	//*/

	async function cycle () {
		const isDesktop = !!window['AscDesktopEditor'];
		if (!isDesktop) {
			return;
		}

		if (localStorage.getItem('UpdateNotify_enabled') === 'false') {
			return;
		}

		const PRODUCT_RELEASE = '{{PRODUCT_RELEASE}}'.toLowerCase();
		if (PRODUCT_RELEASE === 'sber') {
			return;
		}

		setTimeout(cycle, day);

		var now = +new Date();
		if (now < activationTs) return;

		try {
			var rs = await fetch('https://preview.r7-space.ru/app/editor');
		}
		catch (e) {
			/* возможна ситуация, когда данный бекенд выключен,
			 * принято решение заглушить возникающие при этом ошибки (напр. cors)
			 */
			return;
		}

		var data = await rs.json();

		if (! data.updateInfo) throw new TypeError('no_updateInfo');
		var info = data.updateInfo;

		var recentInfo = storage.load();
		if (shouldShow(info, recentInfo)) {
			storage.save(info);
			show(info);
		}
	}

	function shouldShow (infoNext, infoPrev) {
		var next, prev;

		next = +infoNext.updateId;
		prev = +infoPrev.updateId;
		if (next > prev) return true;

		next = +new Date(infoNext.updateDate);
		prev = +new Date(infoPrev.updateDate);
		if (next > prev) return true;

		return false;
	}

	function show (info) {
		var config = {
			description: info.text,
			image: null,
			link: info.updateUrl,
			owner: $('#viewport'),
			title: info.topic,
			updateId: info.updateId,
		};

		var img = new Image();
		img.src = info.imageUrl;

		img.onload = () => {
			config.image = img;

			var banner = new Common.UI.Banner(config);
			banner.show();
		}
	}

	var storage = {
		load () {
			var def = {
				updateId: -1,
				updateDate: (new Date(0)).toISOString(),
			};

			var v = localStorage.getItem('UpdateNotify_recent');
			if (!v) return def;

			try {
				v = JSON.parse(v);
			}
			catch (e) {
				return def;
			}

			if (!v) return def;
			return v;
		},
		save (info) {
			var v = {
				updateId: info.updateId,
				updateDate: info.updateDate,
			};
			v = JSON.stringify(v);
			localStorage.setItem('UpdateNotify_recent', v);
			localStorage.save();
		},
	};

	Common.Controllers || (Common.Controllers = {});
	Common.Controllers.UpdateNotify = Backbone.Controller.extend(_.extend({
		// initialize () {
		// },
		onLaunch: cycle,
	}));
});
