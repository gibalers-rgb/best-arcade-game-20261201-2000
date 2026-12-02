// Comet Courier — make.fun entry hand-in (Node 22, standard library only).
//
// The game lives in game/ as plain static files a desktop browser loads
// offline (game/index.html plus its ES modules, no library, no network
// request). This program copies game/ and screenshots/ from beside this
// file into /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, the summary the
// judge reads. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fresh output every run: stale files from an earlier run must never leak in.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: game/ at most 993 entries and 48 MiB, index.html at
// most 1 MiB, screenshots at most 4 files of 256 KiB each, dossier text at
// most 160 KiB. buildDossier refuses anything over them; fail loudly here
// so a bad entry is caught locally instead of at grading time.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(
    `Comet Courier handed in: ${out}/dossier.json written (${dossier.length} bytes, ${shots.length} screenshots).`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
