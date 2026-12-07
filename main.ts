// Prism Cube, round 1. Node 22, standard library only.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './vendor/two-phase/cube.mjs';
import { initTables } from './vendor/two-phase/twophase.mjs';
import { solvePrism } from './search.mjs';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
const ids = readdirSync(input, { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
for (const id of ids) {
  const cube = Cube.fromFacelets(readFileSync(join(input, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const result = solvePrism(cube);
  const answer = result.moves.map(moveName).join(' ') + '\n';
  if (Buffer.byteLength(answer, 'utf8') >= 1024) throw new Error(`${id}: answer too large`);
  mkdirSync(join(output, id), { recursive: true });
  writeFileSync(join(output, id, 'solution.txt'), answer, 'utf8');
  console.error(JSON.stringify({ id, length: result.moves.length, nodes: result.nodes,
    selected: result.selected, passes: result.passes }));
}
