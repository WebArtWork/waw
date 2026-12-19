// Adds a changeset to a Dependabot pull request when it changes the `dependencies` of a published package.
// Run by .github/workflows/dependabot-changeset.yml from the base branch's copy of this script, with the pull
// request checked out in the folder given as the first argument. It only reads JSON and writes one file:
// nothing from the pull request is executed.
//
//   node scripts/dependabot-changeset.mjs <pull-request-checkout> <base-ref>
//
// Prints the changeset path when one was written, nothing otherwise.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [checkout, baseRef = 'origin/master'] = process.argv.slice(2);
if (!checkout) throw new Error('usage: dependabot-changeset.mjs <checkout> [base-ref]');

const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' });
// Compare with the point the branch started from, not the base branch now: updates merged into the base
// branch after the branch was created are not part of this pull request.
const mergeBase = git('merge-base', 'HEAD', baseRef).trim();
const readBase = file => {
	try {
		return JSON.parse(git('show', `${mergeBase}:${file}`));
	} catch {
		return {};
	}
};

// Published manifests: the root package.json of a single package, or packages/*/package.json of workspaces.
const rootPkg = JSON.parse(fs.readFileSync(path.join(checkout, 'package.json'), 'utf8'));
const manifests = rootPkg.workspaces
	? rootPkg.workspaces.map(dir => `${dir}/package.json`)
	: ['package.json'];

const changed = [];
const updates = [];
for (const file of manifests) {
	const full = path.join(checkout, file);
	if (!fs.existsSync(full)) continue;
	const head = JSON.parse(fs.readFileSync(full, 'utf8'));
	if (head.private) continue;
	const before = readBase(file).dependencies || {};
	const after = head.dependencies || {};
	const names = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
		name => before[name] !== after[name],
	);
	if (!names.length) continue;
	changed.push(head.name);
	for (const name of names) {
		updates.push(`\`${name}\` ${before[name] || 'added'} to ${after[name] || 'removed'}`);
	}
}

if (!changed.length) process.exit(0);

const changesetDir = path.join(checkout, '.changeset');
const branch = git('rev-parse', '--abbrev-ref', 'HEAD').trim();
const name = `dependabot-${branch.replace(/^dependabot\//, '').replace(/[^a-zA-Z0-9.-]+/g, '-')}.md`;
const target = path.join(changesetDir, name);

const unique = [...new Set(updates)];
const body = [
	'---',
	...changed.map(pkg => `'${pkg}': patch`),
	'---',
	'',
	`Dependency update: ${unique.join(', ')}.`,
	'',
].join('\n');

if (fs.existsSync(target) && fs.readFileSync(target, 'utf8') === body) process.exit(0);
fs.mkdirSync(changesetDir, { recursive: true });
fs.writeFileSync(target, body);
console.log(path.relative(checkout, target).replace(/\\/g, '/'));
