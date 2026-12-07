#!/usr/bin/env node
// Fails on emoji in UI source, and on colours or durations written outside the
// tokens. Usage: minigame-check <file or folder>...
//
// A line may be excused with an `emoji-ok` or `token-ok` comment that says why.
// Whole files go in minigame-check.json: { "emoji": [...], "tokens": [...] },
// with paths relative to the folder the check runs in.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

const posix = (path) => path.split(sep).join('/');

const SOURCE = /\.(css|html|jsx?|mjs|tsx?|json)$/;
// Data, not interface: topology, translations of country names and the like are
// excused in minigame-check.json instead.
const SKIP =
  /(^|\/)(node_modules|dist|coverage|__screenshots__)(\/|$)|\.test\.|\.spec\.|-topo\.json$|package(-lock)?\.json$|tsconfig[^/]*\.json$|minigame-check\.json$/;

/** Where emoji, colours and durations are allowed to live. */
const ALWAYS = {
  emoji: ['glyphs.ts', 'shareText.ts'],
  tokens: ['tokens.css', 'tokens.ts'],
};

const EMOJI = /(?![©®™])\p{Extended_Pictographic}/u;
const COLOUR =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?)\(/i;
const CSS_TIME = /(?<![\w.-])(?!0m?s\b)\d*\.?\d+m?s\b/;
const SCRIPT_TIME =
  /\b(?:\w*(?:duration|delay)\w*|autoClose)\s*(?:[:=]\s*\{?)\s*[1-9]|['"`][^'"`]*(?<![\w.-])\d*\.?\d+m?s\s+(?:ease|linear|cubic)/i;

const allow = existsSync('minigame-check.json')
  ? JSON.parse(readFileSync('minigame-check.json', 'utf8'))
  : {};

function* files(path) {
  if (SKIP.test(posix(path))) return;
  if (statSync(path).isDirectory()) {
    for (const entry of readdirSync(path)) yield* files(join(path, entry));
  } else if (SOURCE.test(path)) yield path;
}

const excused = (kind, file) =>
  ALWAYS[kind].includes(basename(file)) ||
  (allow[kind] ?? []).includes(posix(relative('.', file)));

const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error('Usage: minigame-check <file or folder>...');
  process.exit(2);
}

const problems = [];
let checked = 0;
for (const target of targets) {
  for (const file of files(target)) {
    checked += 1;
    const time = file.endsWith('.css') ? CSS_TIME : SCRIPT_TIME;
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, index) => {
        const report = (what) =>
          problems.push(`${file}:${index + 1}  ${what}: ${line.trim()}`);
        if (
          EMOJI.test(line) &&
          !line.includes('emoji-ok') &&
          !excused('emoji', file)
        )
          report('emoji');
        if (line.includes('token-ok') || excused('tokens', file)) return;
        if (COLOUR.test(line)) report('hard-coded colour');
        if (time.test(line)) report('hard-coded duration');
      });
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(
    `\n${problems.length} problem(s). Use the tokens, Tabler icons or glyphs.`,
  );
  process.exit(1);
}
console.log(`minigame-check: ${checked} files, no problems.`);
