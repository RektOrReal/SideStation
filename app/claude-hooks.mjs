// Adds or removes Side Station's hooks in your Claude Code settings. Run: node claude-hooks.mjs on|off
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
const file = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'settings.json');
const mine = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'claude-hooks.json'), 'utf8')).hooks;
const s = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
if (existsSync(file)) copyFileSync(file, file + '.before-deck');
const isDeck = g => (g.hooks || []).some(h => /^http:\/\/127\.0\.0\.1:8080\/hook\//.test(h.url || ''));
s.hooks ??= {};
for (const e of Object.keys(mine)) { // remove ours first so running "on" twice never duplicates
  s.hooks[e] = (s.hooks[e] || []).filter(g => !isDeck(g));
  if (process.argv[2] !== 'off') s.hooks[e].push(...mine[e]);
  if (!s.hooks[e].length) delete s.hooks[e];
}
if (!Object.keys(s.hooks).length) delete s.hooks;
writeFileSync(file, JSON.stringify(s, null, 2));
console.log(process.argv[2] === 'off' ? 'Side Station hooks removed.' : 'Side Station hooks added.', 'New Claude sessions pick this up. Backup:', file + '.before-deck');
