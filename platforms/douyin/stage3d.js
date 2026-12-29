import {
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, BoxGeometry, CylinderGeometry, ConeGeometry,
  SphereGeometry, TorusGeometry, CircleGeometry, PlaneGeometry, DoubleSide, AdditiveBlending,
} from 'three';

function mat(color, opts) {
  return new MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.25 }, opts || {}));
}
function basic(color, opts) {
  return new MeshBasicMaterial(Object.assign({ color }, opts || {}));
}
function mk(geo, material, x, y, z) {
  const m = new Mesh(geo, material);
  m.position.set(x || 0, y || 0, z || 0);
  return m;
}

export function createStage3D() {
  const group = new Group();
  // 羊皮纸沙盘底盘
  const floor = mk(new CircleGeometry(3.15, 48), mat('#d6bd8e', { roughness: 0.95, metalness: 0.0 }), 0, -1.7, 0);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const floorRing = mk(new TorusGeometry(3.0, 0.06, 8, 64), basic('#8a6c42'), 0, -1.66, 0);
  floorRing.rotation.x = Math.PI / 2;
  group.add(floorRing);
  const floorRing2 = mk(new TorusGeometry(2.35, 0.03, 6, 64), basic('#c43e2b'), 0, -1.63, 0);
  floorRing2.rotation.x = Math.PI / 2;
  group.add(floorRing2);
  // 等高线装饰
  for (let i = 0; i < 3; i++) {
    const ring = mk(new TorusGeometry(0.7 + i * 0.45, 0.018, 6, 48), basic('#b79b6e'), -0.9, -1.62, 1.2 - i * 0.9);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.4, 1, 0.7);
    group.add(ring);
  }

  // 斡耳朵大帐
  const camp = new Group();
  const body = mk(new CylinderGeometry(1.12, 1.25, 0.98, 20), mat('#efe2c8', { roughness: 0.85 }), 0, -0.95, 0);
  camp.add(body);
  const roof = mk(new ConeGeometry(1.42, 0.95, 20), mat('#c43e2b', { roughness: 0.6, metalness: 0.15 }), 0, 0.02, 0);
  camp.add(roof);
  const roofBand = mk(new TorusGeometry(1.2, 0.07, 8, 28), basic('#f2c14e'), 0, -0.42, 0);
  roofBand.rotation.x = Math.PI / 2;
  camp.add(roofBand);
  const crown = mk(new ConeGeometry(0.22, 0.42, 10), basic('#f2c14e'), 0, 0.66, 0);
  camp.add(crown);
  const door = mk(new BoxGeometry(0.42, 0.62, 0.1), mat('#8c2d2d'), 0, -1.18, 1.2);
  camp.add(door);
  const doorGold = mk(new BoxGeometry(0.5, 0.08, 0.12), basic('#f2c14e'), 0, -0.84, 1.22);
  camp.add(doorGold);
  for (let i = -1; i <= 1; i += 2) {
    const rope = mk(new CylinderGeometry(0.025, 0.025, 1.1, 6), basic('#7e5a3c'), i * 0.55, -1.05, 1.24);
    rope.rotation.z = i * 0.28;
    camp.add(rope);
  }
  group.add(camp);

  // 四座防御塔棋子（木雕 / 铜雕 / 珐琅）
  const towers = [];
  const towerDefs = [
    { x: -2.15, z: 0.9, color: '#33302e', accent: '#f2c14e', h: 1.55 },
    { x: 2.1, z: 0.75, color: '#7e5a3c', accent: '#c43e2b', h: 1.35 },
    { x: -1.55, z: -1.35, color: '#d4a13b', accent: '#2d8a6e', h: 1.3 },
    { x: 1.65, z: -1.4, color: '#1f7a8c', accent: '#ff9f1c', h: 1.45 },
  ];
  for (const d of towerDefs) {
    const g = new Group();
    g.position.set(d.x, -1.68, d.z);
    const base = mk(new CylinderGeometry(0.34, 0.4, 0.22, 14), mat(d.color), 0, 0.11, 0);
    g.add(base);
    const body = mk(new BoxGeometry(0.38, d.h, 0.38), mat(d.color), 0, 0.22 + d.h / 2, 0);
    g.add(body);
    const trim = mk(new BoxGeometry(0.44, 0.08, 0.44), basic(d.accent), 0, 0.3 + d.h * 0.55, 0);
    g.add(trim);
    const roof = mk(new ConeGeometry(0.4, 0.42, 4), mat(d.accent, { metalness: 0.45 }), 0, 0.22 + d.h + 0.2, 0);
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
    // 旗
    const pole = mk(new CylinderGeometry(0.02, 0.02, 0.62, 6), basic('#f2c14e'), 0.2, 0.22 + d.h + 0.42, 0);
    g.add(pole);
    const flag = mk(new PlaneGeometry(0.36, 0.2), basic(d.accent, { side: DoubleSide }), 0.39, 0.22 + d.h + 0.56, 0);
    g.add(flag);
    g.userData.flag = flag;
    g.userData.baseY = -1.68;
    g.userData.phase = d.x + d.z;
    towers.push(g);
    group.add(g);
  }

  // 名将金徽棋子与白纛
  const hero = new Group();
  hero.position.set(0.0, -1.68, 1.95);
  const hbase = mk(new CylinderGeometry(0.3, 0.36, 0.2, 16), mat('#33302e'), 0, 0.1, 0);
  hero.add(hbase);
  const hring = mk(new TorusGeometry(0.33, 0.035, 8, 24), basic('#f2c14e'), 0, 0.21, 0);
  hring.rotation.x = Math.PI / 2;
  hero.add(hring);
  const hbody = mk(new CylinderGeometry(0.16, 0.22, 0.62, 10), mat('#efe2c8'), 0, 0.56, 0);
  hero.add(hbody);
  const hhead = mk(new SphereGeometry(0.15, 12, 10), mat('#d4a13b'), 0, 0.98, 0);
  hero.add(hhead);
  const hcone = mk(new ConeGeometry(0.2, 0.24, 10), mat('#f2c14e', { metalness: 0.6 }), 0, 1.16, 0);
  hero.add(hcone);
  const hpole = mk(new CylinderGeometry(0.022, 0.022, 1.75, 6), basic('#f2c14e'), 0.26, 1.0, 0);
  hero.add(hpole);
  const hpennant = mk(new PlaneGeometry(0.62, 0.32), basic('#f6ecd4', { side: DoubleSide }), 0.58, 1.66, 0);
  hero.add(hpennant);
  hero.userData.flag = hpennant;
  group.add(hero);

  // 环绕敌骑（红/暗色小棋子）
  const raiders = [];
  for (let i = 0; i < 7; i++) {
    const r = new Group();
    const col = i % 2 === 0 ? '#b02a1a' : '#3a3d42';
    const body = mk(new ConeGeometry(0.16, 0.42, 8), mat(col), 0, 0.21, 0);
    r.add(body);
    const ring = mk(new TorusGeometry(0.22, 0.025, 6, 16), basic(i % 2 === 0 ? '#ff6b1a' : '#8a99a8'), 0, 0.02, 0);
    ring.rotation.x = Math.PI / 2;
    r.add(ring);
    r.userData.a0 = (i / 7) * Math.PI * 2;
    r.userData.rad = 2.15 + (i % 3) * 0.22;
    raiders.push(r);
    group.add(r);
  }

  // 火光光球
  const glow = mk(new SphereGeometry(0.42, 16, 12), basic('#ffb347', { transparent: true, opacity: 0.75, blending: AdditiveBlending }), 0, -0.7, 0);
  group.add(glow);

  let pulse = 0;
  let pulseTarget = 0;
  function tap() { pulseTarget = 1.4; }

  function update(time, elapsed, reduced) {
    pulse += (pulseTarget - pulse) * Math.min(1, elapsed * 6);
    pulseTarget = Math.max(0, pulseTarget - elapsed * 1.2);
    const rot = reduced ? 0 : Math.sin(time * 0.22) * 0.16;
    group.rotation.y = rot;
    camp.position.y = Math.sin(time * 0.9) * 0.02;
    for (let i = 0; i < towers.length; i++) {
      const tw = towers[i];
      tw.position.y = tw.userData.baseY + Math.sin(time * 1.3 + tw.userData.phase) * 0.045 + pulse * 0.12;
      const flag = tw.userData.flag;
      if (flag) flag.rotation.y = Math.sin(time * 2.4 + i) * 0.35;
    }
    hero.position.y = -1.68 + Math.sin(time * 1.1 + 1) * 0.03 + pulse * 0.16;
    if (hero.userData.flag) hero.userData.flag.rotation.y = Math.sin(time * 2.1) * 0.42;
    for (let i = 0; i < raiders.length; i++) {
      const r = raiders[i];
      const a = r.userData.a0 + (reduced ? 0 : time * 0.22);
      r.position.set(Math.cos(a) * r.userData.rad, -1.66, Math.sin(a) * r.userData.rad * 0.72 - 0.25);
      r.position.y += Math.sin(time * 3 + i) * 0.035;
      r.rotation.y = -a;
    }
    glow.scale.setScalar(1 + pulse * 0.5 + Math.sin(time * 2.2) * 0.05);
    glow.material.opacity = 0.55 + pulse * 0.35;
    camp.scale.setScalar(1 + pulse * 0.06);
  }

  return { group, update, tap };
}
