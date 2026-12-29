// Pose du héros qui glisse sur la glace : les jambes ne bougent plus, le corps se place et garde l'équilibre.
const { sin, cos } = Math;
const HIP = 0.3; // hauteur des hanches : le haut du corps bascule autour d'elles

/**
 * Trois poses. turn : de combien il se met de profil ; low : de combien il se baisse ; tilt : buste vers l'avant ;
 * legs : jambes [vers l'avant, écartées] ; arms : bras [vers l'avant, écartés] ; sway : balancement des bras.
 */
export const GLIDES = {
  equilibre: { turn: 1.05, low: 0.09, tilt: 0.14, legs: [0, 0.72], arms: [-0.15, 1.6], sway: 0.18 },
  accroupi: { turn: 0.45, low: 0.15, tilt: 0.7, legs: [-0.35, 0.3], arms: [1.1, 0.35], sway: 0.05 },
  assis: { turn: 0.5, low: 0.22, tilt: -0.3, legs: [-1.45, 0.3], arms: [-0.4, 2.2], sway: 0.22 },
};
export const GLIDE = { ...GLIDES.equilibre };

/** Applique la pose par-dessus la marche ; `s.glide` va de 0 (debout) à 1. Remet tout droit à 0. */
export function glidePose(j, s) {
  const k = s.glide ?? 0;
  if (!k && !j.body.userData.glided) return;
  j.body.userData.glided = k > 0;
  const { low, tilt, legs, arms, sway } = GLIDE;
  const a = tilt * k;
  const w = sin(s.t * 7) * sway * k;
  // buste, tête, bras, cape, épée : ils basculent ensemble autour des hanches
  for (const n of ['body', 'head', 'armL', 'armR', 'cape', 'back']) {
    const o = j[n];
    const { x, y, z } = o.userData.rest;
    const up = y - HIP;
    const bob = n === 'body' || n === 'head' ? o.position.y - y : 0;
    o.position.set(x, HIP + up * cos(a) - z * sin(a) - low * k + bob, z * cos(a) + up * sin(a));
  }
  j.body.rotation.x = a;
  j.back.rotation.x = a;
  if (k) j.cape.rotation.x += a + 0.45 * k; // l'air la soulève
  j.head.rotation.x = a * 0.35;
  j.head.rotation.y = -(s.side ?? 0) * 0.75; // il regarde où il va
  for (const [d, leg, arm] of [[-1, j.legL, j.armL], [1, j.legR, j.armR]]) {
    leg.position.y = leg.userData.rest.y - low * k;
    leg.rotation.x += legs[0] * k;
    leg.rotation.z = d * legs[1] * k;
    arm.rotation.x += (arms[0] + a) * k;
    arm.rotation.z = d * arms[1] * k + w;
  }
}
