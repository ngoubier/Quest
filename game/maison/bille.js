// LA BILLE : elle tombe droit jusqu'au prochain mur ; `solve` cherche le chemin le plus court et compte les impasses.
export const N = 7, DOWN = [[0, -1], [-1, 0], [0, 1], [1, 0]]; // le bas de l'écran, vu dans la pièce : posé, mur gauche, plafond, mur droit
export const fall = (walls, goal, c, r, k) => { const [a, b] = DOWN[k]; for (;;) { if (c === goal[0] && r === goal[1]) return [c, r]; const x = c + a, y = r + b; if (x < 0 || y < 0 || x >= N || y >= N || walls.has(x + y * N)) return [c, r]; c = x; r = y; } };
export function solve(walls, goal, start, k0 = 0) { // distances depuis le but, sur tous les états atteignables
  const id = (s) => s.join(), first = [...fall(walls, goal, ...start, k0), k0], seen = new Map([[id(first), 0]]), list = [first], back = new Map();
  for (let i = 0; i < list.length; i++) { const [c, r, k] = list[i]; if (c === goal[0] && r === goal[1]) continue; for (const d of [1, 3]) { const n = (k + d) % 4, t = [...fall(walls, goal, c, r, n), n]; if (!back.has(id(t))) back.set(id(t), []); back.get(id(t)).push(id(list[i])); if (!seen.has(id(t))) { seen.set(id(t), seen.get(id(list[i])) + 1); list.push(t); } } }
  const ends = list.filter(([c, r]) => c === goal[0] && r === goal[1]), can = new Set(ends.map(id)), q = [...can]; for (const s of q) for (const p of back.get(s) ?? []) if (!can.has(p)) can.add(p), q.push(p);
  return { best: ends.length ? Math.min(...ends.map((s) => seen.get(id(s)))) : -1, states: list.length, dead: list.filter((s) => !can.has(id(s))).length };
}
/** Le prochain levier à tirer : 1 (vers la gauche) ou 3 (vers la droite). */
export function advice(walls, goal, c, r, k) { const start = [c, r, k], id = (s) => s.join(), seen = new Set([id(start)]); let list = [[start, 0]]; while (list.length) { const next = []; for (const [[a, b, q], first] of list) for (const d of [1, 3]) { const n = (q + d) % 4, t = [...fall(walls, goal, a, b, n), n]; if (t[0] === goal[0] && t[1] === goal[1]) return first || d; if (!seen.has(id(t))) seen.add(id(t)), next.push([t, first || d]); } list = next; } return 1; }
