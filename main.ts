// MAGNETSPAN — entry hand-in for best-physics-sandbox-game-20261129-0300.
// Node 22, standard library only. It copies this repo's game/ and
// screenshots/ into /output (or MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the kit's vendored library.
// Serve the game locally first with `node serve.ts`, then:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Pre-flight: refuse early with a readable message instead of letting
// buildDossier fail halfway through a half-copied output directory.
function magnetPreflight(): string | null {
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    return 'game/index.html is missing — the page a browser opens';
  }
  if (!existsSync(join(repoRoot, 'screenshots'))) {
    return 'screenshots/ is missing — 3 or 4 real renders of the game';
  }
  return null;
}

const preflightProblem = magnetPreflight();
if (preflightProblem) {
  console.error(`main.ts: ${preflightProblem}`);
  process.exitCode = 1;
} else {
  magnetHandIn();
}

function magnetHandIn(): void {
  magnetCopyTree();
  magnetWriteDossier();
}

function magnetCopyTree(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

function magnetWriteDossier(): void {
  // The gate's caps for a game entry: dossier text, screenshot count and
  // size, game file count and bytes, and the longest path under game/.
  const magnetCaps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };

  try {
    const dossierText = buildDossier(outDir, magnetCaps);
    writeFileSync(join(outDir, 'dossier.json'), dossierText);
    console.log(`MAGNETSPAN dossier written to ${join(outDir, 'dossier.json')}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
