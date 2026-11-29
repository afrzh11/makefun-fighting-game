// Clash of Embers — entry program (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json with the vendored make.fun
// library's buildDossier. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; game/ over 993 files or 48 MiB, or a path over 1000
// bytes; game/ counts beside /output's own 1000-entry cap).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}

// Every refusal buildDossier would make of the copied tree, one line each,
// so a local run shows them all instead of only the first.
function listRefusals(dir) {
  const found = [];
  const gameDir = join(dir, 'game');
  const countTree = (path, rel) => {
    let entries = 0;
    let bytes = 0;
    const walk = (p, r) => {
      for (const e of readdirSync(p, { withFileTypes: true })) {
        const childRel = r ? `${r}/${e.name}` : e.name;
        entries++;
        if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
          found.push(`dossier cap: game/${childRel} is a path over ${caps.game_path_max_bytes} bytes`);
        }
        const full = join(p, e.name);
        if (e.isDirectory()) walk(full, childRel);
        else if (e.isFile()) bytes += lstatSync(full).size;
        else found.push(`dossier: game/${childRel} is a symbolic link or special file`);
      }
    };
    if (!existsSync(path)) { found.push('dossier: game/ is missing'); return; }
    walk(path, '');
    if (entries > caps.game_max_files) found.push(`dossier cap: game/ has ${entries} files and directories (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes) found.push(`dossier cap: game/ files come to ${bytes} bytes (max ${caps.game_max_bytes})`);
    if (!existsSync(join(path, 'index.html'))) found.push('dossier: game/index.html is missing');
  };
  countTree(gameDir, '');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) { found.push('dossier: screenshots/ is missing'); return found; }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
  if (shots.length > caps.screenshots.max) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots.max})`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name} has an invalid name`);
    if (lstatSync(join(shotsDir, name)).size > caps.screenshots.max_bytes) {
      found.push(`dossier cap: screenshots/${name} is over ${caps.screenshots.max_bytes} bytes`);
    }
  }
  return found;
}
