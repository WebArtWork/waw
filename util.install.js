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

// `"$name"` in an override means "the version I depend on". The install folder has no dependencies of its own,
// so the reference is replaced with the module's own spec.
const resolveReferences = (overrides, dependencies) =>
	Object.fromEntries(
		Object.entries(overrides).map(([name, value]) => {
			if (value && typeof value === 'object')
				return [name, resolveReferences(value, dependencies)];
			if (typeof value !== 'string' || !value.startsWith('$')) return [name, value];
			const spec = dependencies[value.slice(1)];
			if (!spec)
				throw new Error(`override ${name}: "${value}" is not a dependency of the module`);
			return [name, spec];
		}),
	);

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
	const declared = () => {
		const pkg = installed();
		// Every field npm reads a "$name" reference from; a later one wins, in npm's order.
		return resolveReferences(pkg.overrides || {}, {
			...pkg.peerDependencies,
			...pkg.dependencies,
			...pkg.optionalDependencies,
			...pkg.devDependencies,
		});
	};
	const key = overrides => JSON.stringify(overrides || {});
	// Overrides count as applied only after the install that used them has finished.
	const outdated = () => {
		const { overrides, waw } = readJson(manifest);
		return key(declared()) !== key(overrides) || waw?.applied === false;
	};

	const current = fs.existsSync(dir) ? installed().version || '' : null;
	const missing = current === null || (!!version && current !== version);

	if (!missing && !outdated()) return dir;

	fs.mkdirSync(home, { recursive: true });

	if (missing) {
		// A module named without a version stays at the one installed first, also when a rebuild was cut short.
		// The folder may hold what was recorded for another package, named here before.
		const recorded = readJson(manifest).waw;
		const pinned = version || (recorded?.name === pkgName ? recorded.version : '');
		const spec = pinned ? `${pkgName}@${pinned}` : pkgName;
		log(spec, current);
		// The overrides of the version installed before must not apply to this one.
		if (version || recorded?.name !== pkgName) fs.rmSync(manifest, { force: true });
		run(spec);
	}

	if (outdated()) {
		const exact = installed().version;
		const overrides = declared();
		const record = applied =>
			fs.writeFileSync(
				manifest,
				JSON.stringify(
					{ private: true, overrides, waw: { name: pkgName, version: exact, applied } },
					null,
					'\t',
				) + '\n',
			);
		record(false);
		// npm does not reliably apply overrides to a tree that is already installed.
		fs.rmSync(path.join(home, 'node_modules'), { recursive: true, force: true });
		run(`${pkgName}@${exact}`);
		record(true);
	}

	return dir;
};

module.exports = { installIsolated };
