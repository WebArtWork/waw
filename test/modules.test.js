const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const modulesFile = path.join(__dirname, '..', 'util.modules.js');

const project = modules => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'waw-test-'));
	fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({}));
	for (const [name, meta] of Object.entries(modules)) {
		fs.mkdirSync(path.join(dir, 'server', name), { recursive: true });
		fs.writeFileSync(path.join(dir, 'server', name, 'module.json'), JSON.stringify(meta));
	}
	return dir;
};

const order = dir =>
	JSON.parse(
		execFileSync(
			process.execPath,
			[
				'-e',
				`console.log(JSON.stringify(require(${JSON.stringify(modulesFile)}).map(m => m.__name)))`,
			],
			{ cwd: dir, encoding: 'utf8' },
		),
	);

test('local modules load in before/after order', () => {
	const dir = project({
		alpha: { name: 'Alpha', after: 'beta' },
		beta: { name: 'Beta' },
		gamma: { name: 'Gamma', before: '*' },
	});
	try {
		const names = order(dir);
		assert.deepEqual(names.sort(), ['alpha', 'beta', 'gamma']);
		const loaded = order(dir);
		assert.equal(loaded[0], 'gamma');
		assert.ok(loaded.indexOf('beta') < loaded.indexOf('alpha'));
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test('folders without module.json are skipped', () => {
	const dir = project({ alpha: { name: 'Alpha' } });
	fs.mkdirSync(path.join(dir, 'server', 'notes'));
	try {
		assert.deepEqual(order(dir), ['alpha']);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test('a local module folder may be a link to a folder elsewhere', () => {
	const dir = project({ alpha: { name: 'Alpha' } });
	const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'waw-linked-'));
	fs.writeFileSync(path.join(outside, 'module.json'), JSON.stringify({ name: 'Linked' }));
	fs.writeFileSync(path.join(outside, 'linked.api.js'), 'module.exports = () => {};');
	// 'junction' needs no admin rights on Windows; other systems ignore the type.
	fs.symlinkSync(outside, path.join(dir, 'server', 'linked'), 'junction');
	try {
		assert.deepEqual(order(dir).sort(), ['alpha', 'linked']);
		const files = JSON.parse(
			execFileSync(
				process.execPath,
				[
					'-e',
					`const m = require(${JSON.stringify(modulesFile)}).find(m => m.__name === 'linked');` +
						'console.log(JSON.stringify(m.files.map(f => require("path").basename(f)).sort()))',
				],
				{ cwd: dir, encoding: 'utf8' },
			),
		);
		assert.deepEqual(files, ['linked.api.js', 'module.json']);
	} finally {
		fs.rmSync(path.join(dir, 'server', 'linked'), { recursive: true, force: true });
		fs.rmSync(dir, { recursive: true, force: true });
		fs.rmSync(outside, { recursive: true, force: true });
	}
});

test('a broken link in the module folder is skipped', () => {
	const dir = project({ alpha: { name: 'Alpha' } });
	const gone = fs.mkdtempSync(path.join(os.tmpdir(), 'waw-gone-'));
	fs.symlinkSync(gone, path.join(dir, 'server', 'gone'), 'junction');
	fs.rmSync(gone, { recursive: true, force: true });
	try {
		assert.deepEqual(order(dir), ['alpha']);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});
