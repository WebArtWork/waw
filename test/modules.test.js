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
