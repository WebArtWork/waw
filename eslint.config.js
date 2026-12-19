const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
	{ ignores: ['**/node_modules/**', 'server/**'] },
	js.configs.recommended,
	{
		files: ['**/*.js'],
		languageOptions: {
			ecmaVersion: 2025,
			sourceType: 'commonjs',
			globals: { ...globals.node },
		},
		rules: {
			'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
			'no-empty': ['error', { allowEmptyCatch: true }],
			'no-useless-assignment': 'off',
		},
	},
	{
		files: ['**/*.mjs'],
		languageOptions: { ecmaVersion: 2025, sourceType: 'module', globals: { ...globals.node } },
	},
];
