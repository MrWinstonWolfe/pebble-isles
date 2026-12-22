import * as THREE from '../vendor/three.module.js';
import { World, BLOCK, SX, SY, SZ, FAR, WATER_LEVEL } from './world.js';
import { move, raycast, overlapsBlock, EYE } from './physics.js';
import { MISSIONS, newProgress, loadProgress, record, stars, unlockedBlocks, done, loadBag } from './missions.js';
import { cleanCode } from './protocol.js';
import { makeAtlas, blockIcon, NAMES } from './textures.js';
import { buildChunk, CHUNK } from './mesh.js';
import { CHARACTERS, faceCanvas, makeAvatar, spawnAnimals, moveAnimals } from './creatures.js';
import { host, join } from './net.js';
import { play, setSound } from './sound.js';
import { makeSky, makeParticles, makeHand } from './effects.js';

const $ = id => document.getElementById(id);
const SAVE = 'pebble-isles-save', LOOK = 'pebble-isles-look';
const CLOUDS = 32, REACH = 7;
const TREASURE = { [BLOCK.APPLE]: 'fruit', [BLOCK.ORANGE]: 'fruit', [BLOCK.GOLD]: 'gold', [BLOCK.EMERALD]: 'emerald', [BLOCK.DIAMOND]: 'diamond' };
const touchDevice = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touching', touchDevice);

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd0ff');
scene.fog = new THREE.Fog('#bfe4ff', 50, 120);
const camera = new THREE.PerspectiveCamera(75, 1, .08, 300);
camera.rotation.order = 'YXZ';
const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

const atlas = makeAtlas();
const tex = new THREE.CanvasTexture(atlas);
tex.magFilter = tex.minFilter = THREE.NearestFilter;
tex.colorSpace = THREE.SRGBColorSpace;
tex.generateMipmaps = false;
const solidMat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: .5 });
const waterMat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, opacity: .65, depthWrite: false });

// endless sea around the islands
{
  const sea = new THREE.MeshBasicMaterial({ color: '#3f8fe0', transparent: true, opacity: .75, depthWrite: false });
  const strip = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), sea);
    m.rotation.x = -Math.PI / 2; m.position.set(x, WATER_LEVEL + .85, z); scene.add(m);
  };
  strip(SX / 2, -150, 600, 300); strip(SX / 2, SZ + 150, 600, 300); strip(-150, SZ / 2, 300, SZ); strip(SX + 150, SZ / 2, 300, SZ);
}
const highlight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: '#000' }));
highlight.visible = false;
scene.add(highlight);
const sky = makeSky(scene), particles = makeParticles(scene, atlas), hand = makeHand(camera, atlas);
scene.add(camera);

// ---------- state ----------
let world = null, animals = [], bag = loadBag(), progress = newProgress(), friends = new Set(), seed = 0, code = '';
let net = null, role = 'solo', partner = null, playing = false, look = 0;
let mode = 'dig', selected = BLOCK.PLANK, flying = false, vy = 0, saveTimer = 0, lastSent = 0, farSent = false;
const player = { x: 0, y: 0, z: 0, yaw: Math.PI / 2, pitch: -.15 };
const chunks = new Map();

const store = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing: nothing is kept */ } },
};
function save() {
  clearTimeout(saveTimer); saveTimer = 0;
  if (world && role !== 'guest') store.set(SAVE, { seed, code, edits: world.edits(), p: progress, bag, friends: [...friends] });
}
const saveSoon = () => { saveTimer ||= setTimeout(save, 1500); };
addEventListener('pagehide', save);
addEventListener('visibilitychange', () => document.hidden && save());

function rebuild(cx, cz) {
  const key = cx + ',' + cz, old = chunks.get(key);
  if (old) for (const m of old) { scene.remove(m); m.geometry.dispose(); }
  const g = buildChunk(world, cx, cz);
  const meshes = [new THREE.Mesh(g.solid, solidMat), new THREE.Mesh(g.water, waterMat)];
  scene.add(...meshes);
  chunks.set(key, meshes);
}
function refreshAround(x, z) {
  const keys = new Set([-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [x + a, z + b]))
    .filter(([a, b]) => a >= 0 && b >= 0 && a < SX && b < SZ).map(([a, b]) => `${Math.floor(a / CHUNK)},${Math.floor(b / CHUNK)}`));
  for (const k of keys) rebuild(...k.split(',').map(Number));
}

function loadWorld(newSeed, edits) {
  for (const a of animals) scene.remove(a.mesh);
  seed = newSeed;
  world = new World(seed, edits);
  for (let cx = 0; cx < SX / CHUNK; cx++) for (let cz = 0; cz < SZ / CHUNK; cz++) rebuild(cx, cz);
  animals = spawnAnimals(new World(seed), scene); // homes come from the untouched world, the same on both devices
  for (const a of animals) a.heart.visible = friends.has(a.id);
}
function goHome() {
  Object.assign(player, { x: world.spawn.x, y: world.spawn.y, z: world.spawn.z, yaw: -Math.PI / 2, pitch: -.15 });
  // if someone has built over the start, appear on top
  while (world.solid(Math.floor(player.x), Math.floor(player.y), Math.floor(player.z)) || world.solid(Math.floor(player.x), Math.floor(player.y) + 1, Math.floor(player.z))) player.y++;
  vy = 0;
}

// ---------- messages on screen ----------
let toastTimer = 0;
function toast(text, ms = 2600) {
  $('toast').textContent = text; $('toast').style.opacity = 1;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').style.opacity = 0, ms);
}
function drawBar() {
  const blocks = unlockedBlocks(progress);
  if (!blocks.includes(selected)) selected = blocks[0];
  $('bar').replaceChildren(...blocks.map(b => {
    const c = blockIcon(atlas, b);
    c.title = NAMES[b]; c.dataset.block = b; c.className = b === selected ? 'on' : '';
    c.onpointerdown = e => { e.preventDefault(); choose(b); setMode('build'); };
    return c;
  }));
  hand.show(mode === 'build' ? selected : 0);
}
function choose(b) {
  selected = b;
  for (const c of $('bar').children) c.classList.toggle('on', +c.dataset.block === b);
  toast(NAMES[b], 900);
  hand.show(mode === 'build' ? b : 0);
}
function setMode(m) {
  mode = m;
  $('mode').textContent = m === 'dig' ? 'Digging' : 'Building';
  hand.show(m === 'build' ? selected : 0);
}
let panel = '';
function showPanel(name) {
  panel = name;
  const el = $('panel');
  el.hidden = !name;
  if (!name) return;
  el.replaceChildren();
  const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; el.append(e); return e; };
  if (name === 'missions') {
    add('h2', `Star missions: ${stars(progress)} of ${MISSIONS.length}`);
    for (const m of MISSIONS) add('li', `${done(progress, m) ? '\u2605' : '\u2606'} ${m.text}${m.need > 1 ? ` (${progress[m.id]}/${m.need})` : ''}`, done(progress, m) ? 'done' : '');
    add('p', 'Stars unlock new blocks. 4 stars wins a crown!');
  } else if (role === 'guest') {
    add('h2', 'You are playing together');
    add('p', 'You joined your friend\u2019s world.');
  } else {
    add('h2', 'Play together');
    add('p', 'On the other tablet or computer, open the game, type this code and press "Join a friend":');
    add('div', code || '.....', 'bigcode');
    add('p', partner ? 'Your friend is here!' : 'Keep this game open while you play together.');
  }
}
function updateStars() {
  $('stars').textContent = stars(progress);
  for (const [k, v] of Object.entries(bag)) $('bag-' + k).textContent = v;
  if (partner) partner.mesh.userData.crown.visible = stars(progress) >= 4;
  if (panel) showPanel(panel);
}
function celebrate(wonIds) {
  for (const id of wonIds) toast(`\u2605 Star! ${MISSIONS.find(m => m.id === id).text}`, 3500);
  if (wonIds.length) { play('star'); drawBar(); }
  updateStars();
}
// The host (or a solo player) keeps the score.
function award(...ids) {
  const won = ids.flatMap(id => record(progress, id)).map(m => m.id);
  celebrate(won);
  net?.send({ t: 'progress', p: progress, bag });
  saveSoon();
}

// ---------- changing blocks ----------
function applyBlock(x, y, z, b) {
  if (!world.set(x, y, z, b)) return false;
  refreshAround(x, z);
  return true;
}
function score(was, b, y) {
  if (b !== BLOCK.AIR) return award('build', ...(y >= CLOUDS ? ['high'] : []));
  const found = TREASURE[was];
  if (found) bag[found]++;
  // picking fruit is not digging
  award(...(found === 'fruit' ? [] : ['dig']), ...(found ? [found] : was === BLOCK.CHEST ? ['chest'] : []));
}
const FOUND = { fruit: 'Yum! You picked a fruit.', gold: 'Gold!', emerald: 'You found an emerald!', diamond: 'DIAMOND!' };
function change(x, y, z, b) {
  const was = world.get(x, y, z);
  if (!applyBlock(x, y, z, b)) return;
  play(b !== BLOCK.AIR ? 'place' : was === BLOCK.CHEST || TREASURE[was] ? 'treasure' : 'dig');
  if (b === BLOCK.AIR) {
    particles.burst(x, y, z, was);
    if (was === BLOCK.CHEST) toast('Treasure!');
    else if (TREASURE[was]) toast(FOUND[TREASURE[was]], 1800);
  }
  hand.swing();
  net?.send({ t: 'set', x, y, z, b });
  if (role !== 'guest') score(was, b, y);
}

function befriend(a) {
  play('friend');
  if (friends.has(a.id)) return toast(`The ${a.name.toLowerCase()} is your friend!`, 1200);
  friends.add(a.id); a.heart.visible = true;
  toast(`You made friends with a ${a.name.toLowerCase()}!`);
  if (role === 'guest') net.send({ t: 'heart', id: a.id });
  else { net?.send({ t: 'heart', id: a.id }); award('friend'); }
}

const ray = new THREE.Raycaster();
function aim(nx, ny) {
  camera.updateMatrixWorld();
  ray.setFromCamera({ x: nx, y: ny }, camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  const hit = raycast(world, o, d, REACH);
  let animal = null, best = hit ? hit.t + .5 : REACH;
  for (const a of animals) {
    const centre = a.mesh.position.clone(); centre.y += a.tall;
    const along = centre.clone().sub(o).dot(d);
    if (along > 0 && along < best && ray.ray.distanceToPoint(centre) < .7) { animal = a; best = along; }
  }
  return { hit, animal };
}
function act(action, nx = 0, ny = 0) {
  const { hit, animal } = aim(nx, ny);
  if (animal) return befriend(animal);
  if (!hit) return;
  if (hit.b === BLOCK.CHEST || action === 'dig') {
    if (hit.b === BLOCK.BEDROCK) return toast('That rock is too hard!', 1200);
    return change(hit.x, hit.y, hit.z, BLOCK.AIR);
  }
  const at = hit.b === BLOCK.FLOWER || hit.b === BLOCK.TUFT ? hit : hit.place;
  if (!at || !world.inside(at.x, at.y, at.z)) return;
  if (overlapsBlock(player, at.x, at.y, at.z) || (partner && overlapsBlock(partner.target, at.x, at.y, at.z))) return;
  change(at.x, at.y, at.z, selected);
}

// ---------- the other player ----------
function addPartner(who) {
  removePartner();
  const mesh = makeAvatar(who);
  mesh.position.set(world.spawn.x, world.spawn.y, world.spawn.z);
  scene.add(mesh);
  partner = { mesh, look: who, target: { ...world.spawn, yaw: 0 } };
  updateStars();
}
function removePartner() {
  if (partner) scene.remove(partner.mesh);
  partner = null;
}
function onPosition(m) {
  if (!partner || partner.look !== m.look) addPartner(m.look);
  Object.assign(partner.target, { x: m.x, y: m.y, z: m.z, yaw: m.yaw });
}

function hostMessage(m) {
  if (m.t === 'pos') onPosition(m);
  else if (m.t === 'set') {
    const was = world.get(m.x, m.y, m.z);
    const allowed = m.b === BLOCK.AIR ? was !== BLOCK.AIR && was !== BLOCK.BEDROCK : unlockedBlocks(progress).includes(m.b);
    if (allowed && applyBlock(m.x, m.y, m.z, m.b)) score(was, m.b, m.y);
    else net.send({ t: 'set', x: m.x, y: m.y, z: m.z, b: was }); // undo on their screen
  } else if (m.t === 'heart' && animals[m.id] && !friends.has(m.id)) {
    friends.add(m.id); animals[m.id].heart.visible = true; award('friend');
  } else if (m.t === 'event' && m.id === 'far') award('far');
}
function invite() {
  if (net) return;
  role = 'host';
  net = host(code, {
    onCode: c => { code = c; save(); if (panel === 'invite') showPanel('invite'); },
    onJoin: () => {
      net.send({ t: 'welcome', seed, edits: world.edits(), p: progress, bag, friends: [...friends] });
      toast('Your friend has arrived!'); play('friend');
      lastSent = 0;
    },
    onMessage: hostMessage,
    onLeave: () => { removePartner(); toast('Your friend has left.'); if (panel === 'invite') showPanel('invite'); },
    onError: () => { net?.close(); net = null; role = 'solo'; showPanel(''); toast('Could not connect. Check the internet and try again.', 4000); },
  });
}

function guestMessage(m) {
  if (m.t === 'welcome') {
    progress = loadProgress(m.p);
    bag = loadBag(m.bag);
    friends = new Set(m.friends.filter(Number.isInteger));
    loadWorld(m.seed, m.edits);
    start();
    toast('You joined your friend!');
  } else if (!world) return;
  else if (m.t === 'pos') onPosition(m);
  else if (m.t === 'set') applyBlock(m.x, m.y, m.z, m.b);
  else if (m.t === 'heart' && animals[m.id]) { friends.add(m.id); animals[m.id].heart.visible = true; }
  else if (m.t === 'progress') {
    const next = loadProgress(m.p);
    const won = MISSIONS.filter(x => done(next, x) && !done(progress, x)).map(x => x.id);
    progress = next;
    bag = loadBag(m.bag);
    celebrate(won);
  }
}

// ---------- starting and stopping ----------
function start() {
  playing = true;
  flying = false; farSent = false; setFly(false); setMode('dig');
  goHome();
  if (role === 'guest') player.x += 1;
  $('title').hidden = true; $('hud').hidden = false;
  $('hint').textContent = 'Click to look. Left click dig, right click build. WASD move, Space jump, F fly, 1-9 blocks, Esc to use buttons.';
  drawBar(); updateStars(); showPanel('');
}
function stop(message = '') {
  save();
  net?.close(); net = null; role = 'solo'; playing = false;
  removePartner();
  document.exitPointerLock?.();
  $('hud').hidden = true; $('title').hidden = false;
  $('status').textContent = message;
}
function playSolo(fresh) {
  const saved = fresh ? null : store.get(SAVE);
  role = 'solo';
  progress = loadProgress(saved?.p);
  bag = loadBag(saved?.bag);
  friends = new Set(Array.isArray(saved?.friends) ? saved.friends : []);
  code = cleanCode(saved?.code || store.get(SAVE)?.code || '');
  loadWorld(Number.isInteger(saved?.seed) ? saved.seed : crypto.getRandomValues(new Uint32Array(1))[0], Array.isArray(saved?.edits) ? saved.edits : []);
  start(); save();
  if (stars(progress) === 0) toast('Press the star to see your missions!', 4000);
}

$('play').onclick = () => { play('place'); playSolo(false); };
$('fresh').onclick = () => {
  if (store.get(SAVE) && !confirm('Start a brand new world? Your old world and stars will be gone for good.')) return;
  playSolo(true);
};
$('join').onclick = () => {
  const c = cleanCode($('code').value);
  if (c.length !== 5) return $('status').textContent = 'Type the 5 letter code from the other screen.';
  play('place');
  $('status').textContent = 'Looking for your friend...';
  net?.close(); role = 'guest'; world = null;
  net = join(c, {
    onMessage: guestMessage,
    onLeave: () => stop('The game with your friend ended. Ask them to open it again, then join.'),
    onError: why => { net = null; role = 'solo'; $('status').textContent = why === 'full' ? 'That world already has two players.' : 'Could not find that world. Check the code, and that the other game is open.'; },
  });
};
$('looks').replaceChildren(...CHARACTERS.map((c, i) => {
  const b = document.createElement('button');
  b.append(faceCanvas(c), c.name);
  b.onclick = () => { look = i; store.set(LOOK, i); for (const [j, x] of [...$('looks').children].entries()) x.classList.toggle('on', j === i); };
  return b;
}));
$('looks').children[CHARACTERS[store.get(LOOK)] ? store.get(LOOK) : 0].click();

$('missionsBtn').onclick = () => showPanel(panel === 'missions' ? '' : 'missions');
$('invite').onclick = () => { if (role !== 'guest') invite(); showPanel(panel === 'invite' ? '' : 'invite'); };
$('home').onclick = () => { goHome(); showPanel(''); };
$('menu').onclick = () => stop();
let sound = true;
$('soundBtn').onclick = () => { sound = !sound; setSound(sound); $('soundBtn').textContent = sound ? 'Sound on' : 'Sound off'; };
for (const b of document.querySelectorAll('#top button')) b.addEventListener('click', () => b.blur());

// ---------- controls ----------
const keys = new Set();
let stride = 0, jumpHeld = false, downHeld = false, stickX = 0, stickY = 0;
function setFly(v) { flying = v; vy = 0; $('fly').textContent = v ? 'Land' : 'Fly'; $('down').hidden = !v; }
addEventListener('keydown', e => {
  if (!playing) return;
  keys.add(e.code);
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyF' && !e.repeat) setFly(!flying);
  const n = e.code.startsWith('Digit') ? +e.code.slice(5) - 1 : -1;
  const blocks = unlockedBlocks(progress);
  if (n >= 0 && n < blocks.length) choose(blocks[n]);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); jumpHeld = downHeld = false; });
addEventListener('wheel', e => {
  if (!playing || e.target.closest('#panel, #bar')) return;
  const blocks = unlockedBlocks(progress);
  choose(blocks[(blocks.indexOf(selected) + Math.sign(e.deltaY) + blocks.length) % blocks.length]);
}, { passive: true });
const turn = (dx, dy, k) => {
  player.yaw -= dx * k;
  player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch - dy * k));
};
const view = $('view');
view.addEventListener('contextmenu', e => e.preventDefault());
let drag = null;
view.addEventListener('pointerdown', e => {
  if (!playing) return;
  e.preventDefault();
  if (e.pointerType === 'mouse') {
    showPanel('');
    if (document.pointerLockElement === view) return act(e.button === 2 ? 'place' : 'dig');
    view.requestPointerLock?.()?.catch?.(() => {});
    // without mouse capture, dragging still looks around and a click still acts
  } else {
    document.body.classList.add('touching');
    if (drag) return;
  }
  showPanel('');
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, at: performance.now(), mouse: e.pointerType === 'mouse', button: e.button };
  try { view.setPointerCapture(e.pointerId); } catch { /* not allowed while the mouse is captured */ }
});
view.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && document.pointerLockElement === view) return turn(e.movementX, e.movementY, .0025);
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  turn(dx, dy, .006);
});
const release = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const tap = e.type === 'pointerup' && drag.moved < 12 && performance.now() - drag.at < 450;
  const d = drag; drag = null;
  if (!tap || !playing || document.pointerLockElement === view) return;
  if (d.mouse) act(d.button === 2 ? 'place' : 'dig', e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  else act(mode === 'dig' ? 'dig' : 'place', e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
};
view.addEventListener('pointerup', release);
view.addEventListener('pointercancel', release);

const stick = $('stick');
let stickId = null;
const stickMove = e => {
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  stickX = x; stickY = y;
  $('knob').style.transform = `translate(${x * 40}px, ${y * 40}px)`;
};
stick.addEventListener('pointerdown', e => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickMove(e); });
stick.addEventListener('pointermove', e => e.pointerId === stickId && stickMove(e));
const stickEnd = e => { if (e.pointerId !== stickId) return; stickId = null; stickX = stickY = 0; $('knob').style.transform = ''; };
stick.addEventListener('pointerup', stickEnd);
stick.addEventListener('pointercancel', stickEnd);
const hold = (id, set) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => set(false));
};
hold('jump', v => jumpHeld = v);
hold('down', v => downHeld = v);
$('fly').addEventListener('pointerdown', e => { e.preventDefault(); setFly(!flying); });
$('mode').addEventListener('pointerdown', e => { e.preventDefault(); setMode(mode === 'dig' ? 'build' : 'dig'); });

// ---------- game loop ----------
function update(dt) {
  let fx = stickX, fz = stickY;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) fx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) fx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) fz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) fz += 1;
  const len = Math.max(1, Math.hypot(fx, fz));
  const speed = (flying ? 9 : 4.6) * dt / len;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const dx = (fx * cos + fz * sin) * speed, dz = (fz * cos - fx * sin) * speed;
  const jump = jumpHeld || keys.has('Space');
  const wet = world.get(Math.floor(player.x), Math.floor(player.y + .4), Math.floor(player.z)) === BLOCK.WATER;
  if (flying) vy = ((jump ? 1 : 0) - (downHeld || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0)) * 7;
  else if (wet) vy = jump ? 3.5 : Math.max(-2.5, vy - 10 * dt);
  else vy = Math.max(-28, vy - 24 * dt);
  const grounded = !flying && move(world, { ...player }, 0, -.05, 0).grounded;
  if (grounded && jump && !wet) vy = 7.8;
  const flat = move(world, player, dx, 0, dz);
  // hop up single blocks so small fingers do not need the jump button
  if (flat.bumped && grounded && (dx || dz) && vy <= 0) {
    const probe = { x: player.x, y: player.y + 1.05, z: player.z };
    if (!move(world, probe, Math.sign(dx) * .15, 0, Math.sign(dz) * .15).bumped) vy = 7.8;
  }
  const fall = move(world, player, 0, vy * dt, 0);
  if ((fall.grounded && vy < 0) || (fall.ceiling && vy > 0)) vy = 0;
  player.y = Math.min(player.y, SY + 8);
  if (player.y < 0) goHome();

  const walking = !flying && grounded && (dx || dz);
  if (walking) stride += dt * 9;
  const bob = walking ? Math.abs(Math.sin(stride)) * .05 : 0;
  hand.update(dt, walking ? stride : 0);
  camera.position.set(player.x, player.y + EYE + bob, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  const seen = aim(0, 0).hit;
  highlight.visible = !!seen && !document.body.classList.contains('touching');
  if (seen) highlight.position.set(seen.x + .5, seen.y + .5, seen.z + .5);

  if (!farSent && !done(progress, MISSIONS.find(m => m.id === 'far')) && Math.hypot(player.x - FAR.x, player.z - FAR.z) < FAR.r * .75 && player.y > WATER_LEVEL) {
    farSent = true;
    if (role === 'guest') net.send({ t: 'event', id: 'far' }); else award('far');
  }
  if (partner) {
    const m = partner.mesh, t = partner.target, k = Math.min(1, dt * 12);
    m.position.lerp(new THREE.Vector3(t.x, t.y, t.z), k);
    m.rotation.y = t.yaw + Math.PI;
    const away = Math.hypot(player.x - world.spawn.x, player.z - world.spawn.z) > 8;
    if (role === 'host' && away && !done(progress, MISSIONS.find(x => x.id === 'together')) && Math.hypot(player.x - t.x, player.y - t.y, player.z - t.z) < 2.5) award('together');
  }
}
// positions are sent on a timer, so the other player still sees you if this window is behind another
setInterval(() => {
  if (playing && net && performance.now() - lastSent > 80) {
    lastSent = performance.now();
    net.send({ t: 'pos', x: player.x, y: player.y, z: player.z, yaw: player.yaw, look });
  }
}, 100);

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  if (world) {
    moveAnimals(animals, world, Date.now(), playing ? player : null);
    const step = Math.min(.05, (now - (frame.before || now)) / 1000);
    frame.before = now;
    sky.update(now);
    particles.update(step);
    hand.visible(playing);
    if (playing) update(dt);
    else {
      // slow fly-around behind the title screen
      const a = now / 14000;
      camera.position.set(34 + Math.sin(a) * 34, 32, 48 + Math.cos(a) * 34);
      camera.lookAt(34, 12, 48);
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
loadWorld(store.get(SAVE)?.seed ?? 2024, store.get(SAVE)?.edits ?? []);
requestAnimationFrame(frame);

window.pebble = { state: () => ({ role, playing, player: { ...player }, progress: { ...progress }, partner: partner && { ...partner.target }, code, edits: world.edits().length }), act, change, goHome, teleport: (x, y, z) => Object.assign(player, { x, y, z }), get world() { return world; } };
