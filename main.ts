// Mosslight Cove hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json there with the vendored make.fun library.
// If the dossier builder refuses the entry, every cap or rule the
// entry breaks is listed on stderr and the exit code is 1, so a local
// run shows exactly what to fix before submitting.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Caps mirroring the scorer: dossier text budget, at most four
// screenshots of 256 KiB, and game/ entry, size and path limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log(`dossier.json written to ${join(outputDir, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outputDir, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting -------------------------------------------------
// buildDossier stops at its first refusal; the walk below collects all
// of them in one pass so nothing has to be fixed one run at a time.

function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listEntries(path: string, shown: string, problems: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

function gameProblems(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isDirectory(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory');
    return problems;
  }
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  let entries = 0;
  let totalBytes = 0;
  let indexBytes: number | undefined;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    for (const entry of listEntries(rel === '' ? gameDir : join(gameDir, rel), 'game/', problems)) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > maxPath) {
        problems.push(`dossier cap: game/${path} path is ${Buffer.byteLength(path)} bytes (max ${maxPath})`);
      }
      const stat = lstatSync(join(gameDir, path));
      if (stat.isDirectory()) {
        stack.push(path);
      } else if (stat.isFile()) {
        totalBytes += stat.size;
        if (path === 'index.html') indexBytes = stat.size;
      } else {
        problems.push(`dossier: game/${path} is a link or special file (plain files only)`);
      }
    }
  }
  if (entries > maxEntries) {
    problems.push(`dossier cap: game/ has ${entries} entries (max ${maxEntries})`);
  }
  if (totalBytes > maxBytes) {
    problems.push(`dossier cap: game/ files total ${totalBytes} bytes (max ${maxBytes})`);
  }
  if (indexBytes === undefined) {
    problems.push('dossier: game/index.html is missing');
  } else if (indexBytes > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html is ${indexBytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }
  return problems;
}

function screenshotProblems(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (!isDirectory(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory');
    return problems;
  }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  const names = listEntries(shotsDir, 'screenshots/', problems)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (names.length === 0) problems.push('dossier: screenshots/ holds no image');
  if (names.length > maxShots) {
    problems.push(`dossier cap: screenshots/ has ${names.length} files (max ${maxShots}): ${names.join(', ')}`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name} has an invalid name`);
    }
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > maxBytes) {
      problems.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${maxBytes})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = [...gameProblems(dir, caps), ...screenshotProblems(dir, caps)];
  } catch {
    problems = [];
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const lines = problems.map((p) => `  ${p}`).join('\n');
  return [
    `main.ts: no dossier.json written: ${problems.length} problem${problems.length === 1 ? '' : 's'} found:`,
    lines,
    `(buildDossier stopped at: ${err.message})`,
  ].join('\n');
}
