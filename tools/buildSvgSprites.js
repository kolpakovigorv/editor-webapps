const fs = require("fs");
const path = require("path");
const {parseSync: parseSvg, stringify: stringifySvg} = require("svgson");
const _ = require("lodash");

/**
 * @param svg
 * @param {string} id - Идентификатор по которому в дальнейшем можно будет обратиться к картинке
 */
function wrapInSymbolTag(svg, id) {
	svg.name = "symbol";
	svg.attributes.id = id;

	if (!svg.attributes.viewBox) {
		svg.attributes.viewBox = svg.attributes.width && svg.attributes.height
			? `0 0 ${svg.attributes.width} ${svg.attributes.height}`
			: "0 0 20 20";
	}

	delete svg.attributes["xmlns:xlink"];
	delete svg.attributes.xmlns;
	delete svg.attributes.version;
	delete svg.attributes.height;
	delete svg.attributes.width;
}

/**
 * Добавляет стиль содержащий fill и строке завязанные на css переменную --icon-fill-color
 * @param svg
 */
function parametrizeSvg(svg) {
	const fillWasChanged = changeBlackFillToFillParam(svg, "icon-fill-color");

	// Кейс, когда не нашли fill или stroke и нужно добавить их самостоятельно
	const id = svg.attributes.id || "";
	if (!fillWasChanged && (id.startsWith("svg-icon") || id.startsWith("chart-"))) {
		svg.children.forEach(child => {
			child.attributes.style = `fill:var(--icon-fill-color);`;
		});
	}
}

const BLACK_FILL_PROPERTY = ["black", "#000", "#000000", "#212529"];

/**
 * Заменяет все вхождения черной заливки (используется по-умолчанию) на параметр из paramName
 * @param {Object} svg
 * @param {string} paramName
 */
function changeBlackFillToFillParam(svg, paramName) {
	if (!svg.children) {
		return false;
	}

	let fillWasChanged = false;
	for (const child of svg.children) {
		if (!child.attributes) {
			continue;
		}

		if (child.attributes.fill || child.attributes.stroke) {
			fillWasChanged = true;
		}

		if (BLACK_FILL_PROPERTY.includes(child.attributes.fill)) {
			const oldStyle = child.attributes.style || "";

			child.attributes.style = oldStyle.length
				? `${oldStyle}; fill:var(--${paramName});`
				: `fill:var(--${paramName});`;

			delete child.attributes.fill;
		}

		if (BLACK_FILL_PROPERTY.includes(child.attributes.stroke)) {
			const oldStyle = child.attributes.style || "";

			child.attributes.style = oldStyle.length
				? `${oldStyle}; stroke:var(--${paramName});`
				: `stroke:var(--${paramName});`;

			delete child.attributes.stroke;
		}

		fillWasChanged = fillWasChanged || changeBlackFillToFillParam(child, paramName);
	}

	return fillWasChanged;
}

/**
 * @param dirPath
 * @return {{nameWithExtension: string, name: string, path: string}[]}
 */
function getAllSvgImages(dirPath) {
	const allImages = getFilesInDirectory(dirPath).map(relativePath => ({
		path: path.join(dirPath, relativePath),
		nameWithExtension: path.basename(relativePath),
		name: path.parse(relativePath).name
	}));

	return allImages.filter(image => image.nameWithExtension.endsWith(".svg"));
}

/**
 * @param {any[]} svgImages - Директория для обхода в глубину и сбора картинок
 */
function getSvgSymbolsJson(svgImages) {
	return _(svgImages)
		.map(svgImage => {
			const svgJson = parseSvg(fs.readFileSync(svgImage.path, "utf8"));
			const isAllChildrenSymbols = svgJson.children.every(child => child.name === "symbol" || child.name === "defs");

			if (!isAllChildrenSymbols) {
				svgJson.attributes.id = svgImage.name;
			}

			return isAllChildrenSymbols ?
				svgJson.children.filter(child => child.name === "symbol") :
				[svgJson];
		})
		.flatten()
		.map(svgJson => {
			parametrizeSvg(svgJson);
			wrapInSymbolTag(svgJson, svgJson.attributes.id);

			return svgJson;
		})
		.value();
}

let currentDefId = 1;

function getNextDefId() {
	return `id${currentDefId++}`;
}

/**
 * Если svg содержит defs тэг содержащий какие-либо объекты (градиенты, например),
 * 1. У них заменяются ID на инкрементальный для того, чтобы они в дальнейшей не пересекались.
 * 2. Все содержимое defs данного изображения извлекается в общий defs для всего спрайта.
 * @param svgImage
 * @return {any[]}
 */
function extractDefs(svgImage) {
	const defs = svgImage.children.find(child => child.name === "defs");

	if (!defs) {
		return [];
	}

	const originIds = defs.children.map(def => def.attributes.id);
	const oldIdToNewIdMap = originIds.reduce((map, nextId) => {
		map[nextId] = getNextDefId();

		return map;
	}, {});

	replaceUsedDefsIds(svgImage, oldIdToNewIdMap);

	defs.children.forEach(def => {
		def.attributes.id = oldIdToNewIdMap[def.attributes.id];
	});

	svgImage.children = svgImage.children.filter(child => child.name !== "defs");

	return defs.children;
}

function replaceUsedDefsIds(svg, oldIdToNewIdMap) {
	if (!svg.children) {
		return;
	}

	const oldIds = Object.keys(oldIdToNewIdMap);
	for (const child of svg.children) {
		if (!child.attributes) {
			continue;
		}

		const fillUsedId = oldIds.find(oldId => child.attributes.fill?.includes(`#${oldId}`));
		const strokeUsedId = oldIds.find(oldId => child.attributes.stroke?.includes(`#${oldId}`));

		if (fillUsedId) {
			child.attributes.fill = `url(#${oldIdToNewIdMap[fillUsedId]})`;
		}

		if (strokeUsedId) {
			child.attributes.stroke = `url(#${oldIdToNewIdMap[fillUsedId]})`;
		}

		replaceUsedDefsIds(child, oldIdToNewIdMap);
	}
}

/**
 * @param {string} dir
 * @return {string[]}
 */
function getFilesInDirectory(dir) {
	let results = [];

	function readDir(directory) {
		const list = fs.readdirSync(directory);
		list.forEach((file) => {
			const filePath = path.join(directory, file);
			const stat = fs.statSync(filePath);

			if (stat && stat.isDirectory()) {
				readDir(filePath);
			} else {
				results.push(path.relative(dir, filePath));
			}
		});
	}

	readDir(dir);
	return results;
}

function buildEnum(symbols, resultEnumPath) {
	const enumFileContent = `
(function (window) {
	/**
	 * @export
	 * @enum {string}
	 */
	window.IconType = {
		${symbols.map(image => `${_.camelCase(image.attributes.id)}: "${image.attributes.id}",`).join("\n\t\t")}
	};
})(window);
	`;

	fs.writeFileSync(resultEnumPath, enumFileContent);
}

/**
 * @param {string[]} dirs - Список директорий для сбора svg файлов
 * @param {string} resultSpritePath - Путь до спрайта с результатом
 * @param {string} resultEnumPath - Путь до файла с enum
 */
function buildSprite(dirs, resultSpritePath, resultEnumPath) {
	const svgImages = _(dirs)
		.map(getAllSvgImages)
		.flatten()
		.groupBy(img => img.name)
		.map(imgs => {
			imgs.sort((a, b) => a.path.length - b.path.length);

			return imgs[0]
		})
		.value();

	const symbolJsons = getSvgSymbolsJson(svgImages);
	const defs = _.flatten(symbolJsons.map(svg => extractDefs(svg)));

	const rootJson = {
		name: "svg",
		type: "element",
		value: "",
		attributes: {
			xmlns: "http://www.w3.org/2000/svg"
		},
		children: [
			{
				name: "defs",
				type: "element",
				value: "",
				children: [...symbolJsons, ...defs]
			}
		]
	}

	fs.writeFileSync(resultSpritePath, stringifySvg(rootJson), {
		mode: 0o666
	});
	buildEnum(symbolJsons, resultEnumPath);
}

const editors = ["documenteditor", "presentationeditor", "spreadsheeteditor"];
const editorName = process.argv[2];

if (editorName === "all") {
	editors.forEach(editorName => buildForEditor(editorName));
} else if (editors.includes(editorName)) {
	buildForEditor(editorName);
} else {
	process.exit(1);
}

function buildForEditor(editorName) {
	buildSprite([
			`./apps/${editorName}/main/resources/img/toolbar`,
			"./apps/common/main/resources/img/toolbar",
		],
		`./apps/${editorName}/main/resources/img/toolbar-icons.svg`,
		`./apps/${editorName}/main/resources/img/toolbar-icons.js`,
	);
}


