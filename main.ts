// Lampblack: the hand-in program (Node 22, standard library only). It copies the playable game (game/) and the
// four screenshots taken from that game (screenshots/) into /output, then writes /output/dossier.json with the
// vendored make.fun library, which is the summary the judge reads. Nothing here depends on the clock or on randomness,
// so two runs write the same bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play it with `node serve.ts` and open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The contest's own caps (RULES.txt, "Gate"): the library refuses anything over them.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every file under `dir`, as paths relative to `dir` with forward slashes, in a fixed (sorted) order. */
function walkFiles(dir: string): string[] {
  const found: string[] = [];
  const visit = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile()) found.push(relative(dir, full).split(sep).join('/'));
    }
  };
  visit(dir);
  return found;
}

/** What the hand-in holds, as one readable summary line per fact (printed, never written into the output). */
function describeHandIn(gameDir: string, shotDir: string): string[] {
  const files = walkFiles(gameDir);
  const own = files.filter((f) => f.endsWith('.js') && !f.startsWith('vendor/'));
  const bytes = (rel: string): number => statSync(join(gameDir, rel)).size;
  const ownBytes = own.reduce((sum, f) => sum + bytes(f), 0);
  return [
    `game files: ${files.length} (${own.length} own scripts, ${ownBytes} bytes of own source)`,
    `vendored: ${files.filter((f) => f.startsWith('vendor/')).join(', ') || 'none'}`,
    `screenshots: ${walkFiles(shotDir).join(', ')}`,
  ];
}

/**
 * Own source files (not vendored, not *.min.js) that mention a network address. The gate reads index.html and the
 * scripts it reaches and refuses anything loaded over the network, so this catches a stray URL before the grader does.
 */
function findNetworkReferences(gameDir: string): string[] {
  const hits: string[] = [];
  for (const rel of walkFiles(gameDir)) {
    if (rel.startsWith('vendor/') || rel.endsWith('.min.js') || !/\.(html|js|css)$/.test(rel)) continue;
    const text = readFileSync(join(gameDir, rel), 'utf8');
    for (const [index, line] of text.split('\n').entries()) {
      if (/(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(line) && !/^\s*(\/\/|\*)/.test(line)) hits.push(`${rel}:${index + 1}: ${line.trim().slice(0, 90)}`);
    }
  }
  return hits;
}

const HAND_IN_TITLE = 'LAMPBLACK: 13 rooms, 12 lure lamps, 4 keys, 5 lessons, 4 stalkers, 210 s of oil, lightning storm';

/** The sentence block that heads the run's console report: what this entry is, for whoever reads the grader log. */
const DOSSIER_NOTE = [
  'LAMPBLACK - top-down lantern horror on one 2D canvas, no libraries, no network, every picture and sound made in code.',
  'A thirteen-room house in the dark: 12 lure lamps, 4 locks and keys, 8 loose boards, 210 s of oil. Your lantern beam is ray-cast, so walls and cupboards throw real shadows.',
  'The Guest comes to light: an open lantern draws it to you, a match on a room lamp draws it away. Each key teaches it one of 5 lessons; the third wakes the blind Listener, which comes only to sound.',
  'Screenshots, each under a lightning bolt: the Guest hunting the lantern with a Ceiling Grin in its hatch, a lure with the Guest, Listener and the Widow in the flash, the death record with the Widow's lunge, and the escape record (OUT BEFORE DAWN), each with a pulse graph and a forensic path.',
  'Storm: random lightning floods the house through the boarded windows. A strike reveals you to the Guest and the stalkers to you, calls the Widow (seen only in flashes, lunges when close, frozen by your beam), and wakes the Ceiling Grins that lurk in 5 ceiling hatches. Every screenshot shows a bolt.',
  `Title: ${HAND_IN_TITLE}`,
];

function main(): void {
  const gameDir = join(here, 'game');
  const shotDir = join(here, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) throw new Error('game/index.html is missing');
  const stray = findNetworkReferences(gameDir);
  if (stray.length > 0) {
    console.error(`network references in the game's own source:\n${stray.join('\n')}`);
    process.exitCode = 1;
    return;
  }

  mkdirSync(out, { recursive: true });
  cpSync(gameDir, join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(shotDir, join(out, 'screenshots'), { recursive: true });

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
    return;
  }
  for (const line of DOSSIER_NOTE) console.log(line);
  for (const line of describeHandIn(gameDir, shotDir)) console.log(line);
}

main();
