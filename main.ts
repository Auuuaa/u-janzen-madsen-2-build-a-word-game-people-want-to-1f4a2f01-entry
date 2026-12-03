// Chainsmith's hand-in: a Node 22 program (standard library only) that copies this
// repository's game/ and screenshots/ into /output and writes /output/dossier.json
// with the vendored make.fun library, so the gate can check the entry and the judge
// can read it. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps for a game entry: the dossier text, the screenshots, and the
// size and count limits on game/ itself. buildDossier refuses anything over them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written to ${out} (${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${explainRefusal(out, err)}`);
  process.exitCode = 1;
}

// ---- why buildDossier refused, in plain words ----

/** Walk one directory tree and count its entries, files and bytes, links included. */
function walkTree(root: string): { entries: number; bytes: number; links: string[]; long: string[] } {
  const found = { entries: 0, bytes: 0, links: [] as string[], long: [] as string[] };
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      found.entries += 1;
      if (Buffer.byteLength(path) > 1000) found.long.push(path);
      const full = join(root, path);
      let stat;
      try {
        stat = lstatSync(full);
      } catch {
        continue;
      }
      if (stat.isSymbolicLink()) found.links.push(path);
      else if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) found.bytes += stat.size;
    }
  }
  return found;
}

/** Every refusal buildDossier would make of the copied output, one line each. */
function explainRefusal(outDir: string, err: Error): string {
  const lines: string[] = [];
  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir)) lines.push('game/ is missing');
  else {
    const tree = walkTree(gameDir);
    if (tree.entries > 993) lines.push(`game/ has ${tree.entries} files and directories (max 993)`);
    if (tree.bytes > 50331648) lines.push(`game/ is ${tree.bytes} bytes (max 50,331,648)`);
    if (tree.links.length > 0) lines.push(`game/ holds links, not plain files: ${tree.links.slice(0, 3).join(', ')}`);
    if (tree.long.length > 0) lines.push(`game/ has paths over 1000 bytes: ${tree.long.slice(0, 3).join(', ')}`);
    if (!existsSync(join(gameDir, 'index.html'))) lines.push('game/index.html is missing');
    else if (lstatSync(join(gameDir, 'index.html')).size > 1048576) lines.push('game/index.html is over 1 MiB');
  }
  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir)) lines.push('screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) lines.push('screenshots/ holds no image');
    if (shots.length > 4) lines.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`screenshots/${name}: bad name`);
      if (lstatSync(full).size > 262144) lines.push(`screenshots/${name} is over 256 KiB`);
      const head = readFileSync(full).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (lines.length === 0) return err.message;
  return `buildDossier refuses this entry (${lines.length} reason${lines.length === 1 ? '' : 's'}):\n` +
    lines.map((line) => `  ${line}`).join('\n') +
    `\n(buildDossier stopped at the first it met: ${err.message})`;
}
