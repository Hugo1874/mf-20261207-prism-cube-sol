// Original Prism Cube axis views: proper 120-degree rotations, with colour relabelling.
import { Cube, FACES } from './vendor/two-phase/cube.mjs';

// Coordinates: R = +x, U = +y, F = +z. Rows/columns follow the official facelet net.
const normals = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const right = [[1, 0, 0], [0, 0, -1], [1, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
const down = [[0, 0, 1], [0, -1, 0], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
const cycle = ([x, y, z]) => [y, z, x];
const key = (position, normal) => position.join(',') + '/' + normal.join(',');
const stickers = normals.flatMap((normal, face) => Array.from({ length: 9 }, (_, i) => ({
  normal,
  position: normal.map((n, axis) => n + right[face][axis] * (i % 3 - 1)
    + down[face][axis] * (((i / 3) | 0) - 1)),
})));
const indices = new Map(stickers.map((s, i) => [key(s.position, s.normal), i]));
const rotatedSticker = stickers.map((s) => indices.get(key(cycle(s.position), cycle(s.normal))));
// U -> R -> F -> U, D -> L -> B -> D; determinant +1 preserves turn powers.
const rotatedFace = [1, 2, 0, 4, 5, 3];
const originalFace = [2, 0, 1, 5, 3, 4];

/** Rotate both sticker locations and colour names so the solved cube remains solved. */
export function rotateCube(cube, turns) {
  let facelets = cube.toFacelets();
  for (let k = 0; k < turns; k++) {
    const out = new Array(54);
    for (let i = 0; i < 54; i++) {
      out[rotatedSticker[i]] = FACES[rotatedFace[FACES.indexOf(facelets[i])]];
    }
    facelets = out.join('');
  }
  const view = Cube.fromFacelets(facelets);
  if (view === null) throw new Error('Invalid rotated cube');
  return view;
}

/** Map a solution in a rotated view back to the original face names. */
export function unrotateMoves(moves, turns) {
  return moves.map((move) => {
    let face = (move / 3) | 0;
    for (let k = 0; k < turns; k++) face = originalFace[face];
    return face * 3 + move % 3;
  });
}
