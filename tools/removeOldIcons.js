const fs = require("fs");
const path = require("path");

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

function clear(directory) {
	const files = getFilesInDirectory(directory);
	const svgFiles = files.filter(file => file.endsWith(".svg"));
	const svgFilesSet = svgFiles.map(file => path.parse(file).name).reduce((acc, next) => {
		acc.add(next);
		return acc;
	}, new Set());

	const svgDuplicates = files
		.filter(file => !file.endsWith(".svg"))
		.filter(file => svgFilesSet.has(path.parse(file).name));

	svgDuplicates.forEach(file => {
		fs.unlinkSync(path.join(directory, file));
	});
}

clear("./apps/common/main/resources/img/toolbar");
clear("./apps/documenteditor/main/resources/img/toolbar");
clear("./apps/spreadsheeteditor/main/resources/img/toolbar");
clear("./apps/presentationeditor/main/resources/img/toolbar");
