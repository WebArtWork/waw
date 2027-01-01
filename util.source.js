// Resolves a `config.modules` entry ({ <name>: <source> }) to where waw gets the module from.
//
//   "26.0.3"              -> npm @wawjs/waw-<name> at exactly 26.0.3 (the recommended form)
//   "@scope/pkg@1.2.3"    -> npm package at exactly that version
//   "npm"                 -> npm @wawjs/waw-<name>, latest at first install (not pinned)
//   "@scope/pkg" or "pkg" -> npm package, latest at first install (not pinned)
//   "waw" or "itkp"       -> git clone of the module repository (deprecated)

const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

const gitOrgs = {
	waw: 'https://github.com/WebArtWork/waw-{NAME}.git',
	itkp: 'git@github.com:IT-Kamianets/waw-{NAME}.git',
};

const splitPackage = spec => {
	// "@scope/pkg@1.2.3" -> ["@scope/pkg", "1.2.3"], "pkg" -> ["pkg", ""]
	const at = spec.lastIndexOf('@');
	if (at > 0) return [spec.slice(0, at), spec.slice(at + 1)];
	return [spec, ''];
};

const resolveSource = (name, value) => {
	const source = String(value ?? '').trim();

	if (gitOrgs[source]) {
		return {
			type: 'git',
			repo: gitOrgs[source].replace('{NAME}', name),
			warning: `module "${name}" comes from git ("${source}"), which is deprecated and not pinned. Use an exact npm version, for example "${name}": "26.0.0".`,
		};
	}

	if (EXACT.test(source)) {
		return { type: 'npm', pkg: `@wawjs/waw-${name}`, version: source };
	}

	if (!source) {
		throw new Error(
			`module "${name}" in config.json has no source. Use an exact version, for example "${name}": "26.0.0".`,
		);
	}

	// A range or a tag in place of a package name: "^26.0.0", "26.x", "*", "latest".
	if (/^[\d^~<>=*]/.test(source) || source === 'latest') {
		throw new Error(
			`module "${name}": "${source}" must be an exact version (no ^, ~, * or ranges), for example "26.0.0".`,
		);
	}

	const [pkg, version] = source === 'npm' ? [`@wawjs/waw-${name}`, ''] : splitPackage(source);

	if (version && !EXACT.test(version)) {
		throw new Error(
			`module "${name}": "${source}" must use an exact version (no ^, ~, * or ranges).`,
		);
	}

	return {
		type: 'npm',
		pkg,
		version,
		...(version
			? {}
			: {
					warning: `module "${name}" is not pinned ("${source}"): each machine keeps the version it installed first. Use an exact version, for example "${name}": "26.0.0".`,
				}),
	};
};

module.exports = { resolveSource, gitOrgs, EXACT };
