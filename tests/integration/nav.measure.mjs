// Measures how many chasing dead reach a stationary player when a building
// blocks the straight line. Prints { reached, total, meanTime }.
import { launch, newGame } from './harness.mjs';

export async function measureNav({ seed = 3, trials = 60, seconds = 45 } = {}) {
  const g = await launch({ seed });
  try {
    await newGame(g.ev);
    return await g.ev(`(() => {
      populate = () => {};
      P.hp = 1e9; harm = () => {};
      let reached = 0, total = 0, times = [], stuck = [];
      for (let t = 0; t < ${trials * 40} && total < ${trials}; t++) {
        // player somewhere outdoors in town
        let px = (rand() - 0.5) * 300, pz = (rand() - 0.5) * 300;
        if (!town(px, pz) || collision(px, pz, 0.5) || roomAt({ x: px, z: pz })) continue;
        let a = rand() * Math.PI * 2, r = 12 + rand() * 18;
        let zx = px + Math.sin(a) * r, zz = pz + Math.cos(a) * r;
        if (collision(zx, zz, 0.4) || roomAt({ x: zx, z: zz })) continue;
        P.x = px; P.z = pz;
        if (clearLine({ x: zx, z: zz }, P)) continue; // only blocked cases
        zombies = [];
        let q = newDead(zx, zz);
        q.angry = 1e9; q.pace = 1; q.a = angle(q, P);
        total++;
        let time = 0, ok = false;
        for (; time < ${seconds}; time += 0.02) {
          think(0.02); clock += 0.02;
          if (dist(q, P) < 1.4) { ok = true; break; }
        }
        if (ok) { reached++; times.push(time); } else stuck.push([+zx.toFixed(1), +zz.toFixed(1), +px.toFixed(1), +pz.toFixed(1)]);
      }
      return { reached, total, meanTime: times.reduce((a, b) => a + b, 0) / max(1, times.length), stuck: stuck.slice(0, 5) };
    })()`);
  } finally {
    await g.close();
  }
}
if (import.meta.url === 'file://' + process.argv[1]) console.log(await measureNav());
