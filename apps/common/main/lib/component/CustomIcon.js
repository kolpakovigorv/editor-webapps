/*
 * R7-Office
 * Copyright © 2024 JSC "R7" r7-office.ru
 */

define(function () {
	"use strict";

	const SVG_NS = "http://www.w3.org/2000/svg";
	const AVAILABLE_ICONS_NAMES = Object.values(window.IconType);
	const DISPLAY_DEFAULT = "contents";
	const DISPLAY_NONE = "none";

	/**
	 * Вытаскивает из класса для иконки ее тип
	 * @param {string} iconCls
	 * @return {string}
	 * @private
	*/
	function getSvgIconName(iconCls, lang) {
		const classes = iconCls
			.split(/\s+/)
			.filter(cls => AVAILABLE_ICONS_NAMES.includes(cls));

		if (classes.length) {
			const classWithLang = lang === 'ru' && `${classes[0]}(${lang})`;

			if (classWithLang && AVAILABLE_ICONS_NAMES.includes(classWithLang)) {
				return AVAILABLE_ICONS_NAMES.filter(cls => cls === classWithLang)[0] 
			}

			return classes[0];
		}
	}

	class CustomIcon extends HTMLElement {
		static get observedAttributes() {
			return ["variant", "cls", "display"];
		}

		constructor() {
			super();

			this.svg = document.createElementNS(SVG_NS, "svg");
			this.use = document.createElementNS(SVG_NS, "use");

			this.svg.appendChild(this.use);
		}

		_clearCurrentNode() {
			while (this.firstChild) {
				this.removeChild(this.firstChild);
			}
		}

		/**
		 * @param {string} iconName
		 * @param {string} iconCls
		 * @private
		 */
		_setSVGIcon(iconName, iconCls) {
			/** @type {SVGElement|null} */
			let svg = null;
			/** @type {SVGUseElement|null} */
			let use = null;

			if (!this.firstChild || this.firstChild.nodeName.toLowerCase() !== "svg") {
				this._clearCurrentNode();

				svg = document.createElementNS(SVG_NS, "svg");
				use = document.createElementNS(SVG_NS, "use");

				svg.appendChild(use);
				this.appendChild(svg);
			} else {
				svg = this.firstElementChild;
				use = this.firstElementChild.firstElementChild;
			}

			svg.style.display = "inline";
			svg.setAttribute("class", `icon uni-scale ${iconCls}`);
			use.setAttribute("href", `#${iconName}`);
			use.setAttribute("class", "zoom-int");
		}

		/**
		 * @param {string} iconCls
		 * @private
		 */
		_setSimpleIcon(iconCls) {
			/** @type {HTMLElement|null} */
			let icon = null;

			if (!this.firstChild || this.firstChild.nodeName.toLowerCase() !== "i") {
				this._clearCurrentNode();

				icon = document.createElement("i");

				this.appendChild(icon);
			} else {
				icon = this.firstElementChild;
			}

			icon.setAttribute("class", `icon ${iconCls}`);
		}

		/**
		 * @param {string} iconCls
		 * @private
		 */
		_setIconData(iconCls, iconVariant) {
			const lang = Common.Locale.getCurrentLanguage();
			const iconName = getSvgIconName(iconCls, lang);

			if (iconVariant && iconVariant === 'png') {
				this._setSimpleIcon(iconCls);
				return
			}

			if (iconName) {
				this._setSVGIcon(iconName, iconCls);
			} else {
				if (!iconCls.includes("item-gradient") && iconCls && iconCls.trim() !== "icon") {
					console.warn(`Available icon name not found in icon class ${iconCls}`);
				}

				this._setSimpleIcon(iconCls);
			}
		}

		/**
		 * @param {boolean} visible
		 * @private
		 */
		_toggle(visible) {
			this.style.display = visible ? DISPLAY_DEFAULT : DISPLAY_NONE;
		}

		connectedCallback() {
			const iconCls = this.getAttribute("cls") || "";
			const iconVariant = this.getAttribute("variant") || "";

			this._setIconData(iconCls, iconVariant);

			this.style.display = DISPLAY_DEFAULT;
		}

		disconnectedCallback() {
			this._clearCurrentNode();
		}

		attributeChangedCallback(name, oldValue, newValue) {
			switch (name) {
				case "cls":
					this._setIconData(newValue);
					break;
				case "display":
					this._toggle(typeof newValue === "string" && newValue.toLowerCase() === "true");
					break;
			}
		}
	}

	customElements.define("custom-icon", CustomIcon);
});
