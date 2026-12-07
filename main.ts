// Prism Cube, round 1 entry with round 2 instance/output validation. Node 22, standard library only.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName, parseMoves } from './vendor/two-phase/cube.mjs';
import { solvePrism } from './search.mjs';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
function parity(permutation) {
  let value = 0;
  for (let i = 0; i < permutation.length; i++) {
    for (let j = i + 1; j < permutation.length; j++) value ^= Number(permutation[i] > permutation[j]);
  }
  return value;
}
const ids = readdirSync(input, { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
for (const id of ids) {
  const cube = Cube.fromFacelets(readFileSync(join(input, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  // The shared parser identifies cubies but does not enforce physical reachability.
  if (cube.co.reduce((a, b) => a + b, 0) % 3 !== 0
      || cube.eo.reduce((a, b) => a + b, 0) % 2 !== 0
      || parity(cube.cp) !== parity(cube.ep)) {
    throw new Error(`${id}/cube.txt is physically unreachable`);
  }
  const result = solvePrism(cube);
  const answer = result.moves.map(moveName).join(' ') + '\n';
  if (Buffer.byteLength(answer, 'utf8') >= 1024) throw new Error(`${id}: answer too large`);
  const parsed = parseMoves(answer);
  if (parsed === null || !cube.clone().apply(parsed).isSolved()) {
    throw new Error(`${id}: serialized answer does not solve the original cube`);
  }
  mkdirSync(join(output, id), { recursive: true });
  writeFileSync(join(output, id, 'solution.txt'), answer, 'utf8');
  console.error(JSON.stringify({ id, length: result.moves.length, nodes: result.nodes,
    selected: result.selected, passes: result.passes }));
}
