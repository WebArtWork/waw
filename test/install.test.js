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
