// Original Prism Cube search policy. The vendored MIT kernel is unchanged.
import { Cube } from './vendor/two-phase/cube.mjs';
import { solve } from './vendor/two-phase/twophase.mjs';
import { rotateCube, unrotateMoves } from './axes.mjs';

export const WORK_LIMITS = Object.freeze({ forward: 2_000_000, inverse: 2_000_000,
  recovery: 8_000_000, axis: 2_000_000 });

export function inverseCube(cube) {
  const inverse = new Cube();
  for (let i = 0; i < 8; i++) {
    inverse.cp[cube.cp[i]] = i;
    inverse.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inverse.ep[cube.ep[i]] = i;
    inverse.eo[cube.ep[i]] = cube.eo[i];
  }
  return inverse;
}

export const inverseMoves = (moves) => moves.slice().reverse()
  .map((move) => 3 * ((move / 3) | 0) + 2 - move % 3);

export function simplify(moves) {
  const out = [];
  for (const move of moves) {
    const face = (move / 3) | 0;
    if (out.length && ((out[out.length - 1] / 3) | 0) === face) {
      const turns = ((out.pop() % 3) + move % 3 + 2) % 4;
      if (turns) out.push(face * 3 + turns - 1);
    } else out.push(move);
  }
  return out;
}

/** Every pass has an exact node ceiling; no timer or machine-dependent choices. */
export function solvePrism(cube) {
  if (cube.isSolved()) return { moves: [], nodes: 0, selected: 'solved', passes: [] };
  let best = null;
  let selected = null;
  let nodes = 0;
  const passes = [];
  function search(view, name, budget, maxLength, invert = false, first = false, axis = 0) {
    const result = solve(view, { maxLength, nodes: budget, first });
    nodes += result.nodes;
    passes.push({ name, nodes: result.nodes, found: result.moves !== null });
    if (result.moves === null) return;
    const candidate = simplify(unrotateMoves(invert ? inverseMoves(result.moves) : result.moves, axis));
    if (!cube.clone().apply(candidate).isSolved()) throw new Error(`Invalid ${name} candidate`);
    // Stable tie rule: keep the earlier pass's answer.
    if (best === null || candidate.length < best.length) {
      best = candidate;
      selected = name;
    }
  }
  search(cube, 'forward', WORK_LIMITS.forward, 22);
  if (best === null || best.length > 1) {
    search(inverseCube(cube), 'inverse', WORK_LIMITS.inverse,
      best === null ? 22 : best.length - 1, true);
  }
  if (best === null) search(cube, 'recovery', WORK_LIMITS.recovery, 24, false, true);
  // Round 2: preserve the complete round-1 prefix before trying the other phase axes.
  for (let axis = 1; axis <= 2 && (best === null || best.length > 1); axis++) {
    const view = rotateCube(cube, axis);
    search(view, `axis${axis}-forward`, WORK_LIMITS.axis, best === null ? 22 : best.length - 1,
      false, false, axis);
    if (best === null || best.length > 1) {
      search(inverseCube(view), `axis${axis}-inverse`, WORK_LIMITS.axis,
        best === null ? 22 : best.length - 1, true, false, axis);
    }
  }
  if (best === null) throw new Error('No solution within the fixed work limits');
  return { moves: best, nodes, selected, passes };
}
