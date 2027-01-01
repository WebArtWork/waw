const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { installIsolated } = require('../util.install');

const pkgName = '@wawjs/waw-demo';

// A stand-in for npm: writes the asked version and records the overrides it could see.
const setup = overridesByVersion => {
	const home = fs.mkdtempSync(path.join(os.tmpdir(), 'waw-install-'));
	const calls = [];
	const run = spec => {
		const version = spec.slice(pkgName.length + 1) || '2.0.0';
		let seen;
		try {
			seen = JSON.parse(fs.readFileSync(path.join(home, 'package.json'), 'utf8')).overrides;
		} catch {}
		calls.push([spec, seen]);
		const dir = path.join(home, 'node_modules', pkgName);
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(
			path.join(dir, 'package.json'),
			JSON.stringify({ version, overrides: overridesByVersion[version] }),
		);
	};
	const install = version => installIsolated({ home, pkgName, version, run });
	return { home, calls, install };
};

const clean = home => fs.rmSync(home, { recursive: true, force: true });

test('a module without overrides is installed once', () => {
	const { home, calls, install } = setup({});
	try {
		install('1.0.0');
		install('1.0.0');
		assert.deepEqual(calls, [[`${pkgName}@1.0.0`, undefined]]);
		assert.ok(!fs.existsSync(path.join(home, 'package.json')));
	} finally {
		clean(home);
	}
});

test('declared overrides are written to the install folder and installed again, once', () => {
	const { home, calls, install } = setup({ '1.0.0': { ws: '8.23.4' } });
	try {
		install('1.0.0');
		install('1.0.0');
		assert.deepEqual(calls, [
			[`${pkgName}@1.0.0`, undefined],
			[`${pkgName}@1.0.0`, { ws: '8.23.4' }],
		]);
	} finally {
		clean(home);
	}
});

test('another version does not keep the overrides of the one before', () => {
	const { home, calls, install } = setup({ '1.0.0': { ws: '8.23.4' } });
	try {
		install('1.0.0');
		install('1.1.0');
		assert.deepEqual(calls.at(-1), [`${pkgName}@1.1.0`, undefined]);
		assert.ok(!fs.existsSync(path.join(home, 'package.json')));
	} finally {
		clean(home);
	}
});

test('a module installed without its overrides gets them on the next start, at the same version', () => {
	const { home, calls, install } = setup({ '2.0.0': { ws: '8.23.4' } });
	try {
		install('');
		fs.rmSync(path.join(home, 'package.json'));
		calls.length = 0;
		install('');
		assert.deepEqual(calls, [[`${pkgName}@2.0.0`, { ws: '8.23.4' }]]);
	} finally {
		clean(home);
	}
});

test('a module without a version keeps the first one when the second install fails', () => {
	const { home } = setup({});
	const specs = [];
	let fail = true;
	const run = spec => {
		specs.push(spec);
		if (fail && specs.length === 2) throw new Error('offline');
		const dir = path.join(home, 'node_modules', pkgName);
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(
			path.join(dir, 'package.json'),
			JSON.stringify({ version: '2.0.0', overrides: { ws: '8.23.4' } }),
		);
	};
	try {
		assert.throws(() => installIsolated({ home, pkgName, run }), /offline/);
		fail = false;
		installIsolated({ home, pkgName, run });
		assert.equal(specs[2], `${pkgName}@2.0.0`);
	} finally {
		clean(home);
	}
});

const fakeInstall = (home, name, manifest) => {
	const dir = path.join(home, 'node_modules', name);
	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(manifest));
};

const written = home => JSON.parse(fs.readFileSync(path.join(home, 'package.json'), 'utf8'));

test('a "$name" override is replaced with the dependency the module declares', () => {
	const { home } = setup({});
	const run = () =>
		fakeInstall(home, pkgName, {
			version: '1.0.0',
			dependencies: { ws: '8.23.4' },
			overrides: { pm2: { ws: '$ws' } },
		});
	try {
		installIsolated({ home, pkgName, version: '1.0.0', run });
		assert.deepEqual(written(home).overrides, { pm2: { ws: '8.23.4' } });
	} finally {
		clean(home);
	}
});

test('the version recorded for one package is not asked of another', () => {
	const { home } = setup({});
	const other = '@acme/waw-other';
	const specs = [];
	const runner = (name, version) => spec => {
		specs.push(spec);
		fakeInstall(home, name, { version, overrides: { ws: '8.23.4' } });
	};
	try {
		installIsolated({ home, pkgName, run: runner(pkgName, '1.0.0') });
		specs.length = 0;
		installIsolated({ home, pkgName: other, run: runner(other, '3.0.0') });
		assert.equal(specs[0], other);
		assert.equal(written(home).waw.name, other);
	} finally {
		clean(home);
	}
});

test('a "$name" override may name a dev or peer dependency', () => {
	const { home } = setup({});
	const run = () =>
		fakeInstall(home, pkgName, {
			version: '1.0.0',
			devDependencies: { ws: '8.23.4' },
			peerDependencies: { semver: '7.8.6' },
			overrides: { ws: '$ws', semver: '$semver' },
		});
	try {
		installIsolated({ home, pkgName, version: '1.0.0', run });
		assert.deepEqual(written(home).overrides, { ws: '8.23.4', semver: '7.8.6' });
	} finally {
		clean(home);
	}
});

test('a rebuild that stops after writing the module is run again', () => {
	const { home } = setup({});
	let calls = 0;
	const run = () => {
		calls += 1;
		fakeInstall(home, pkgName, { version: '1.0.0', overrides: { ws: '8.23.4' } });
		if (calls === 2) throw new Error('interrupted');
	};
	const install = () => installIsolated({ home, pkgName, version: '1.0.0', run });
	try {
		assert.throws(install, /interrupted/);
		install();
		install();
		assert.equal(calls, 3);
		assert.equal(written(home).waw.applied, true);
	} finally {
		clean(home);
	}
});
