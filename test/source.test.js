const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolveSource } = require('../util.source');

test('an exact version installs @wawjs/waw-<name> at that version', () => {
	assert.deepEqual(resolveSource('sem', '26.0.2'), {
		type: 'npm',
		pkg: '@wawjs/waw-sem',
		version: '26.0.2',
	});
});

test('a package name with an exact version installs that package', () => {
	const source = resolveSource('pay', '@acme/waw-pay@1.4.0');
	assert.equal(source.pkg, '@acme/waw-pay');
	assert.equal(source.version, '1.4.0');
	assert.equal(source.warning, undefined);
});

test('ranges are refused', () => {
	for (const value of ['^26.0.0', '~26.0.0', '26.x', '*', 'latest', '@wawjs/waw-sem@^26.0.0']) {
		assert.throws(() => resolveSource('sem', value), /exact version/, value);
	}
});

test('"npm" and bare package names still work, with a warning', () => {
	const npm = resolveSource('core', 'npm');
	assert.equal(npm.pkg, '@wawjs/waw-core');
	assert.equal(npm.version, '');
	assert.match(npm.warning, /not pinned/);

	const bare = resolveSource('core', '@wawjs/waw-core');
	assert.equal(bare.pkg, '@wawjs/waw-core');
	assert.match(bare.warning, /not pinned/);
});

test('git organizations still work, with a deprecation warning', () => {
	const source = resolveSource('sem', 'waw');
	assert.equal(source.type, 'git');
	assert.equal(source.repo, 'https://github.com/WebArtWork/waw-sem.git');
	assert.match(source.warning, /deprecated/);
	assert.equal(resolveSource('x', 'itkp').repo, 'git@github.com:IT-Kamianets/waw-x.git');
});

test('an empty source is an error', () => {
	assert.throws(() => resolveSource('sem', ''), /no source/);
});
