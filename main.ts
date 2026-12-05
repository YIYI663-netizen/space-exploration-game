// Drift Survey — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a
// desktop browser and play; it loads nothing from the network). This program
// packages that site for make.fun: it copies game/ and screenshots/ into the
// output directory and writes dossier.json there with buildDossier from the
// vendored library, so the sealed scorer can check the entry's files.
//
// Run it the way the grader does, with MAKEFUN_OUTPUT_DIR standing in for
// /output when you try it yourself:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game locally with:  node serve.ts   (then http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces on this competition's entries; buildDossier
// refuses anything over them, and a refusal here is the same one the grader
// would give, so it is better read locally than after submitting.
const ENTRY_CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

function handIn(): void {
  // The output directory is rebuilt from the repository's own files only, so
  // two runs over the same commit write byte-identical output.
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
  const shotsDir = join(repoDir, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outputDir, ENTRY_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`main.ts: handed in game/ and screenshots/ to ${outputDir}, dossier.json ${dossier.length} bytes`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the entry does not pass the dossier caps: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
