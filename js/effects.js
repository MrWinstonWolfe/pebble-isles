import * as THREE from '../vendor/three.module.js';
import { blockIcon } from './textures.js';

const pixelTexture = canvas => {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const canvasTexture = (size, paint) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const glow = (stops) => canvasTexture(128, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [at, colour] of stops) r.addColorStop(at, colour);
  g.fillStyle = r; g.fillRect(0, 0, s, s);
});

// A sky that fades from deep colour overhead to the haze at the horizon, with sun or moon, stars and clouds.
export function makeSky(scene) {
  const dome = new THREE.Group(); // travels with the camera, so it is always far away
  scene.add(dome);
  const ball = new THREE.SphereGeometry(220, 32, 24);
  ball.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ball.attributes.position.count * 3), 3));
  const behind = o => ({ fog: false, depthWrite: false, ...o }); // never hides anything, and blocks still hide it
  const add = (mesh, order) => { mesh.renderOrder = order; mesh.frustumCulled = false; dome.add(mesh); return mesh; };
  add(new THREE.Mesh(ball, new THREE.MeshBasicMaterial(behind({ vertexColors: true, side: THREE.BackSide }))), 10); // after the blocks, so only the sky you can see is painted

  const points = [], rand = (i, m) => ((i * m) % 1000) / 1000;
  for (let i = 0; i < 420; i++) {
    const a = rand(i, 617) * Math.PI * 2 + i, up = .06 + rand(i, 383) * .94, flat = Math.sqrt(1 - up * up);
    points.push(Math.cos(a) * flat * 210, up * 210, Math.sin(a) * flat * 210);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const stars = add(new THREE.Points(starGeo, new THREE.PointsMaterial(behind({ color: '#ffffff', size: 2.4, sizeAttenuation: false, transparent: true }))), -9);

  const disc = map => new THREE.Sprite(new THREE.SpriteMaterial(behind({ map, transparent: true })));
  const sun = add(disc(glow([[0, '#ffffff'], [.2, '#fff6b0'], [.24, 'rgba(255,233,130,.55)'], [1, 'rgba(255,233,130,0)']])), -8);
  const moon = add(disc(canvasTexture(128, (g, s) => {
    g.fillStyle = 'rgba(200,215,255,.14)'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
    g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill();
    g.fillStyle = '#c9cde8'; for (const [x, y, r] of [[52, 52, 9], [78, 70, 7], [58, 80, 5], [76, 46, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  })), -8);
  const where = new THREE.Vector3(.86, .42, .29).normalize().multiplyScalar(200);
  sun.position.copy(where); sun.scale.setScalar(90);
  moon.position.set(-.5, .55, -.67).normalize().multiplyScalar(200); moon.scale.setScalar(48);

  const top = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9 });
  const under = new THREE.MeshBasicMaterial({ color: '#d6e4f5', transparent: true, opacity: .9 });
  const faces = [under, under, top, under, under, under];
  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const w = 4 + (i + j) % 3 * 2, d = 3 + (i * j) % 3 * 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2 + (j % 2) * .5, d), faces);
      m.position.set(j * 2.8 - 4.2, (j % 2) * .45, (j % 2) * 2.4 + (j === 3 ? -2 : 0));
      c.add(m);
    }
    c.position.set((i * 37) % 170 - 35, 41 + i % 3 * 2.2, (i * 53) % 140 - 22);
    c.userData.x = c.position.x; clouds.push(c); scene.add(c);
  }

  const horizon = new THREE.Color(), above = new THREE.Color(), mix = new THREE.Color();
  return {
    set({ sky, fog }, { cloudy, sunny, night }) {
      horizon.set(fog); above.set(sky);
      if (!night) above.offsetHSL(.015, .12, -.14); else above.offsetHSL(0, 0, -.02);
      const at = ball.attributes.position, col = ball.attributes.color;
      for (let i = 0; i < at.count; i++) {
        const up = Math.max(0, at.getY(i) / 220);
        mix.copy(horizon).lerp(above, Math.min(1, Math.pow(up, .55) * 1.35));
        col.setXYZ(i, mix.r, mix.g, mix.b);
      }
      col.needsUpdate = true;
      sun.visible = sunny; moon.visible = night; stars.visible = night;
      for (const c of clouds) c.visible = cloudy;
    },
    show(v) { dome.visible = v; },
    update(now, eye) {
      dome.position.copy(eye);
      stars.material.opacity = .8 + Math.sin(now / 700) * .2;
      for (const c of clouds) c.position.x = ((c.userData.x + now / 1200 + 40) % 180) - 40;
    },
  };
}

// Glints that slide across the sea, and gentle waves on water near the children.
export function makeWater(seaMat, waterMat) {
  const map = canvasTexture(128, (g, s) => {
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const x = (i * 53) % s, y = (i * 89) % s, w = 6 + (i * 7) % 14;
      g.fillStyle = i % 4 ? '#eeeeee' : '#ffffff';
      for (const dx of [0, -s]) g.fillRect(x + dx, y, w, 2);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  seaMat.map = map;
  const clock = { value: 0 };
  waterMat.onBeforeCompile = shader => {
    shader.uniforms.waveTime = clock;
    shader.vertexShader = 'uniform float waveTime;\nvarying float vWave;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvWave = sin(waveTime * 1.8 + position.x * .9 + position.z * .6) + sin(waveTime * 1.3 - position.x * .4 + position.z * 1.1);\ntransformed.y += vWave * .035;');
    shader.fragmentShader = 'varying float vWave;\n' + shader.fragmentShader.replace('#include <dithering_fragment>',
      '#include <dithering_fragment>\ngl_FragColor.rgb += max(0.0, vWave - 1.0) * .22;');
  };
  return {
    // give each stretch of sea picture coordinates that match the world, so the glints line up
    fit(mesh) {
      const at = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
      for (let i = 0; i < at.count; i++) uv.setXY(i, (mesh.position.x + at.getX(i)) / 14, (mesh.position.z - at.getY(i)) / 14);
    },
    update(now) {
      const t = (now % 1e7) / 1000;
      clock.value = t;
      map.offset.set((t * .025) % 1, (Math.sin(t * .2) * .08 + t * .01) % 1);
    },
  };
}

// Soft round shadows that stop children and creatures looking as if they float.
export function makeShadows(scene) {
  const map = glow([[0, 'rgba(0,0,0,.5)'], [.55, 'rgba(0,0,0,.32)'], [1, 'rgba(0,0,0,0)']]);
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 160);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const m = new THREE.Matrix4(), flat = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3();
  return {
    // things: [{ x, y, z, r }], ground(x, y, z) gives the height to lay the shadow on, or null
    update(things, ground) {
      let n = 0;
      for (const t of things) {
        if (n === 160) break;
        const g = ground(t.x, t.y, t.z);
        if (g === null) continue;
        const s = t.r * 2 * Math.max(.4, 1 - (t.y - g) * .18);
        mesh.setMatrixAt(n++, m.compose(at.set(t.x, g + .02, t.z), flat, size.set(s, 1, s)));
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// Little bits that fly off a block when it is dug.
export function makeParticles(scene, atlas) {
  const geo = new THREE.BoxGeometry(.13, .13, .13), mats = new Map(), live = [];
  const material = b => {
    if (!mats.has(b)) mats.set(b, new THREE.MeshBasicMaterial({ map: pixelTexture(blockIcon(atlas, b)), alphaTest: .5 }));
    return mats.get(b);
  };
  return {
    burst(x, y, z, b) {
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(geo, material(b));
        m.position.set(x + .2 + Math.random() * .6, y + .2 + Math.random() * .6, z + .2 + Math.random() * .6);
        m.userData = { v: new THREE.Vector3((Math.random() - .5) * 3, 1 + Math.random() * 3, (Math.random() - .5) * 3), life: .7 };
        scene.add(m); live.push(m);
      }
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const m = live[i], d = m.userData;
        d.life -= dt; d.v.y -= 12 * dt; m.position.addScaledVector(d.v, dt);
        if (d.life <= 0) { scene.remove(m); live.splice(i, 1); }
      }
    },
  };
}

// The player's arm, holding the chosen block while building.
export function makeHand(camera, atlas) {
  const root = new THREE.Group();
  // drawn last and without depth testing, so the arm never pokes into walls
  const mat = options => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, fog: false, ...options });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .27), ['#d99a6c', '#c4895d', '#e8ab7c', '#b57c52', '#d99a6c', '#c4895d'].map(color => mat({ color })));
  arm.rotation.set(.35, .25, 0);
  arm.renderOrder = 10;
  root.add(arm);
  let held = null, swinging = 0;
  const textures = new Map();
  camera.add(root);
  return {
    show(block) {
      if (held) { root.remove(held); held.geometry.dispose(); held.material.forEach(m => m.dispose()); held = null; }
      if (!block) return;
      if (!textures.has(block)) textures.set(block, pixelTexture(blockIcon(atlas, block)));
      const faces = [.8, .7, 1, .5, .9, .6].map(l => mat({ map: textures.get(block), color: new THREE.Color(l, l, l) }));
      held = new THREE.Mesh(new THREE.BoxGeometry(.17, .17, .17), faces);
      held.position.set(-.03, .1, -.2); held.rotation.set(.25, .7, 0); held.renderOrder = 11;
      root.add(held);
    },
    swing() { swinging = .25; },
    visible(v) { root.visible = v; },
    update(dt, stride) {
      swinging = Math.max(0, swinging - dt);
      const s = Math.sin(swinging / .25 * Math.PI);
      const side = Math.min(.45, camera.aspect * .26);
      root.position.set(side + Math.sin(stride) * .012 - s * .12, -.34 + Math.abs(Math.cos(stride)) * .012 + s * .05, -.62 - s * .1);
      root.rotation.x = -s * .7;
    },
  };
}
