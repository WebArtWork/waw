// util.install.js
const fs = require('node:fs');
const path = require('node:path');

const readJson = file => {
	try {
		return JSON.parse(fs.readFileSync(file, 'utf8'));
	} catch {
		return {};
	}
};

// Installs one npm module into its own folder, `home`, and returns the module's folder. `run(spec)` runs
// `npm i <spec>` there.
//
// npm reads `overrides` only from the folder it installs into, never from a dependency. So when the installed
// module declares `overrides` in its package.json, waw writes them into `home/package.json` and installs that
// version again. A module uses them to pin a safe version of something one of its dependencies holds back.
// They are written again when the version changes, and applied on the next start if an install was cut short.
//
// With an exact version the installed copy is replaced when another one is asked for. Without a version the
// first install is kept.
const installIsolated = ({ home, pkgName, version = '', run, log = () => {} }) => {
	const dir = path.join(home, 'node_modules', pkgName);
	const manifest = path.join(home, 'package.json');
	const installed = () => readJson(path.join(dir, 'package.json'));
	const key = overrides => JSON.stringify(overrides || {});
	const outdated = () => key(installed().overrides) !== key(readJson(manifest).overrides);

	const current = fs.existsSync(dir) ? installed().version || '' : null;
	const missing = current === null || (!!version && current !== version);

	if (!missing && !outdated()) return dir;

	fs.mkdirSync(home, { recursive: true });

	if (missing) {
		// A module named without a version stays at the one installed first, also when a rebuild was cut short.
		const pinned = version || readJson(manifest).waw?.version;
		const spec = pinned ? `${pkgName}@${pinned}` : pkgName;
		log(spec, current);
		// The overrides of the version installed before must not apply to this one.
		if (version) fs.rmSync(manifest, { force: true });
		run(spec);
	}

	if (outdated()) {
		const { version: exact, overrides } = installed();
		fs.writeFileSync(
			manifest,
			JSON.stringify(
				{ private: true, overrides: overrides || {}, waw: { version: exact } },
				null,
				'\t',
			) + '\n',
		);
		// npm does not reliably apply overrides to a tree that is already installed.
		fs.rmSync(path.join(home, 'node_modules'), { recursive: true, force: true });
		run(`${pkgName}@${exact}`);
	}

	return dir;
};

module.exports = { installIsolated };
