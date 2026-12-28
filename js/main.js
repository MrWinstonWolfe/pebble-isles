import * as THREE from '../vendor/three.module.js';
import { World, walkThrough, BLOCK, SX, SY, SZ, FAR, WATER_LEVEL } from './world.js';
import { move, raycast, overlapsBlock, EYE } from './physics.js';
import { MISSIONS, newProgress, loadProgress, record, stars, unlockedBlocks, done, loadBag } from './missions.js';
import { cleanCode } from './protocol.js';
import { makeAtlas, blockIcon, NAMES } from './textures.js';
import { buildChunk, CHUNK } from './mesh.js';
import { CHARACTERS, faceCanvas, makeAvatar, spawnAnimals, moveAnimals } from './creatures.js';
import { host, join } from './net.js';
import { whirl } from './storm.js';
import { play, setSound, say, hush, cry } from './sound.js';
import { LINES, nextLine, clipFor, bubble } from './talk.js';
import { makeSky, makeWater, makeShadows, makeParticles, makeHand } from './effects.js';
import { spawnPuffer, drawPuffer, creep, denSpots } from './puffer.js';
import { PLACES, PLACE_IDS, inPortal, inCloudGate, CLOUD_GATE } from './places.js';
import { spawnCritters, spawnMonsters, spawnOctopuses, moveCritters, spawnSea, moveSea } from './wildlife.js';
import { TOOLS, toolOf, plan, BLOCK_TOOLS, TOOL_BLOCKS } from './tools.js';
import { COUNT, MAX, HEAL, HEAL_WAIT, newMobs, stalk, swat, biteFor, pack, unpack, spawnChomper, drawChomper, makeStands, makeArms, dress } from './chomper.js';
import { THINGS, isThing, thingOf, thingBlock, facing } from './furniture.js';
import { makeFun } from './fun.js';
import { makeRides, onBouncyCastle } from './rides.js';
import { padUnder } from './turtle.js';
import { makePortals, label } from './portals.js';
import { CRITTERS, MONSTERS } from './protocol.js';
import { spawnResidents, makeScenery, PETS, makePet, movePet, makeCar } from './extras.js';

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
tex.magFilter = THREE.NearestFilter;
tex.minFilter = THREE.NearestMipmapNearestFilter; // stops the finer detail sparkling far away
tex.colorSpace = THREE.SRGBColorSpace;
const solidMat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: .5 });
const waterMat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, opacity: .65, depthWrite: false, side: THREE.DoubleSide }); // seen from below when diving
const seaMat = new THREE.MeshBasicMaterial({ color: '#3f8fe0', transparent: true, opacity: .75, depthWrite: false, side: THREE.DoubleSide });
const seaStrips = [];
const waves = makeWater(seaMat, waterMat);

// endless sea around the islands
{
  const strip = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), seaMat);
    seaStrips.push(m);
    m.rotation.x = -Math.PI / 2; m.position.set(x, WATER_LEVEL + .85, z); scene.add(m);
    waves.fit(m);
  };
  strip(SX / 2, -150, 600, 300); strip(SX / 2, SZ + 150, 600, 300); strip(-150, SZ / 2, 300, SZ); strip(SX + 150, SZ / 2, 300, SZ);
}
const highlight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: '#000' }));
highlight.visible = false;
scene.add(highlight);
const sky = makeSky(scene), shadows = makeShadows(scene), particles = makeParticles(scene, atlas), hand = makeHand(camera, atlas);
scene.add(camera);

// ---------- state ----------
let world = null, animals = [], bag = loadBag(), progress = newProgress(), friends = new Set(), seed = 0, code = '';
let net = null, role = 'solo', partner = null, playing = false, look = 0;
let mode = 'dig', selected = BLOCK.PLANK, flying = false, floating = false, vy = 0, saveTimer = 0, lastSent = 0, farSent = false;
const player = { x: 0, y: 0, z: 0, yaw: Math.PI / 2, pitch: -.15 };
const chunks = new Map();
// every place keeps its own world; saved ones are only built when somebody goes there
let worlds = new Map(), stored = {}, found = new Set(), place = 'home';
let puffers = [], sea = [], portals = null, armed = false, underwater = false, scenery = null;
let tool = null, monsters = new Set(), rides = null, onRide = null, octopuses = [], fishing = false, throwing = false;
const FISH = 'pebble-isles-fish';
const fun = makeFun(scene);
// Chomper Island: the monsters belong to the host's game; each device looks after its own child's hearts
const GEAR = 'pebble-isles-gear';
let mobs = null, mobViews = [], stands = [], gear = {}, hearts = MAX, healWait = 0, shieldHeld = false, lastBite = 0;
const arms = makeArms(camera);
const dirty = new Set(); // chunks waiting to be redrawn
const PET = 'pebble-isles-pet';
let petKind = 0, myPet = null, riding = -1, myCar = null, theirPet = null, theirCar = null;
// swaps a follower mesh when the choice changes
function follower(now, kind, make) {
  if (now && now.userData.kind === kind) return now;
  if (now) scene.remove(now);
  if (kind < 0) return null;
  const mesh = make(kind);
  mesh.userData.kind = kind;
  scene.add(mesh);
  return mesh;
}
function setPet(kind) {
  petKind = PETS[kind] ? kind : 0;
  store.set(PET, petKind);
  myPet = follower(myPet, petKind || -1, makePet);
}
function ride(colour) {
  riding = colour;
  myCar = follower(myCar, colour, makeCar);
  $('getout').hidden = colour < 0;
}
function worldFor(p) {
  if (!worlds.has(p)) worlds.set(p, new World(seed, stored[p] || [], p));
  return worlds.get(p);
}
const editsFor = p => worlds.get(p)?.edits() ?? stored[p] ?? [];
const otherPlaces = () => Object.fromEntries(PLACE_IDS.filter(p => p !== 'home').map(p => [p, editsFor(p)]).filter(([, e]) => e.length));

const store = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing: nothing is kept */ } },
};
function save() {
  clearTimeout(saveTimer); saveTimer = 0;
  if (world && role !== 'guest') store.set(SAVE, { seed, code, edits: editsFor('home'), places: otherPlaces(), p: progress, bag, friends: [...friends], found: [...found], monsters: [...monsters] });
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
  for (const k of keys) dirty.add(k);
}

function loadWorld(newSeed, edits, places) {
  seed = newSeed;
  stored = { home: edits };
  for (const p of PLACE_IDS) if (p !== 'home' && Array.isArray(places?.[p])) stored[p] = places[p];
  worlds = new Map();
  mobs = null;
  show('home');
}
function show(next) {
  for (const a of [...animals, ...puffers]) scene.remove(a.mesh);
  for (const f of sea) scene.remove(f.mesh);
  for (const v of mobViews) scene.remove(v.mesh);
  for (const s of stands) scene.remove(s.mesh);
  portals?.remove();
  scenery?.remove();
  rides?.remove();
  for (const o of octopuses) scene.remove(o.mesh);
  onRide = null; $('getout').hidden = true;
  ride(-1);
  hush();
  place = next;
  world = worldFor(place);
  dirty.clear();
  for (let cx = 0; cx < SX / CHUNK; cx++) for (let cz = 0; cz < SZ / CHUNK; cz++) rebuild(cx, cz);
  const pristine = () => new World(seed, [], place); // homes come from the untouched world, the same on both devices
  scenery = makeScenery(world, scene);
  animals = place === 'home' ? spawnAnimals(pristine(), scene) : place === 'critter' ? spawnCritters(pristine(), scene) : place === 'monster' ? spawnMonsters(pristine(), scene) : spawnResidents(pristine(), scene);
  for (const a of animals) a.heart.visible = place === 'home' ? friends.has(a.id) : place === 'critter' ? found.has(a.id) : place === 'monster' && monsters.has(a.id);
  // puffer pops live at home and on Monster Island, where catching one completes the set
  const untouched = place === 'home' || place === 'monster' ? pristine() : null;
  puffers = untouched ? denSpots(untouched, place === 'home' ? 3 : 1).map(([x, z]) => spawnPuffer(untouched, scene, MONSTERS - 1, x, z)) : [];
  for (const p of puffers) p.heart.visible = monsters.has(p.id);
  rides = makeRides(world, scene);
  octopuses = place === 'shark' ? spawnOctopuses(world, scene) : [];
  animals.push(...scenery.cars, ...rides.stands, ...octopuses);
  sea = place === 'shark' ? spawnSea(world, scene) : [];
  portals = makePortals(world, scene);
  const chompers = place === 'chomper';
  mobViews = chompers ? Array.from({ length: COUNT }, () => spawnChomper(scene)) : [];
  stands = chompers ? makeStands(world, scene, label) : [];
  if (chompers) { mobs ||= newMobs(world); for (const m of mobs) m.seen = m.bites; hearts = MAX; healWait = 0; }
  $('combat').hidden = !chompers;
  shieldHeld = false;
  drawHearts();
  const look = PLACES[place];
  scene.background.set(look.sky); scene.fog.color.set(look.fog); scene.fog.near = 50; scene.fog.far = 120;
  underwater = false;
  for (const m of seaStrips) m.visible = !!look.sea;
  if (look.sea) seaMat.color.set(look.sea);
  seaMat.opacity = place === 'lava' ? 1 : .75;
  const night = ['moon', 'laser', 'asteroid', 'christmas', 'turtle'].includes(place);
  const clear = !night && place !== 'tornado'; // the storm brings its own clouds
  sky.set(look, { cloudy: clear && place !== 'lava', sunny: clear, night });
  sky.show(true);
  $('bag-found').parentElement.hidden = place !== 'critter';
  $('bag-monsters').parentElement.hidden = place !== 'monster';
  $('bag-fish').parentElement.hidden = place !== 'shark' && !(mode === 'tool' && tool === 'rod');
}
// ---------- Chomper Island ----------
function drawHearts() {
  $('hearts').replaceChildren(...Array.from({ length: MAX / 2 }, (_, i) => {
    const h = document.createElement('i');
    h.textContent = '\u2665';
    h.className = hearts >= i * 2 + 2 ? 'full' : hearts === i * 2 + 1 ? 'half' : '';
    return h;
  }));
  $('armoured').hidden = !gear.armour;
  $('shieldBtn').hidden = !gear.shield;
}
const shielding = () => !!gear.shield && (shieldHeld || keys.has('KeyE'));
const gearBits = () => place === 'chomper' ? (gear.armour ? 1 : 0) | (gear.sword ? 2 : 0) | (gear.shield ? 4 : 0) | (shielding() ? 8 : 0) : 0;
function wear(stand) {
  play('treasure');
  if (gear[stand.gear]) return toast(`You already have your ${stand.name.toLowerCase()}.`, 1400);
  gear[stand.gear] = true;
  store.set(GEAR, gear);
  drawHearts();
  toast({ armour: 'Armour on! Bites hurt half as much.', sword: 'You have a sword! Tap a chomper to swing.', shield: 'You have a shield! Hold Shield (or the E key) to block.' }[stand.gear], 3500);
}
function popped(m) {
  fun.boom(new THREE.Vector3(m.x, m.y + .8, m.z));
  play('boom');
}
function attack(m) {
  if (!gear.sword) return toast('You need a sword! Get one from the camp.', 2000);
  if (Math.hypot(m.x - player.x, m.z - player.z) > 4) return toast('Too far away!', 900);
  arms.swing(); play('dig');
  if (role === 'guest') return net.send({ t: 'swat', id: m.id, d: 1 });
  if (swat(m, world, player, 1) === 'popped') { popped(m); toast('BOOM!', 1200); }
}
function bitten(m) {
  if (onRide || flying) return;
  const hurt = biteFor(player, m, { armour: gear.armour, shield: shielding() });
  if (!hurt) return;
  if (hurt === 'blocked') {
    play('place'); toast('Blocked!', 900);
    if (role === 'guest') net.send({ t: 'swat', id: m.id, d: 0 }); else swat(m, world, player, 0);
    return;
  }
  hearts = Math.max(0, hearts - hurt);
  lastBite = performance.now();
  play('chomp');
  document.body.classList.add('ouch'); setTimeout(() => document.body.classList.remove('ouch'), 250);
  if (hearts) toast('OUCH!', 800);
  else { hearts = MAX; respawn(); toast('The chompers got you! Back to camp with full hearts.', 3500); }
  drawHearts();
}
function heal() {
  if (hearts >= MAX) return toast('Your hearts are full!', 1000);
  if (healWait > 0) return toast('Still munching... wait a moment.', 900);
  hearts = Math.min(MAX, hearts + HEAL);
  healWait = HEAL_WAIT;
  play('friend'); toast('Yum! A healing apple. \u{1F34E}', 1200);
  drawHearts();
}
// runs every frame: the host moves the chompers, both devices draw them and feel their bites
function moveMobs(dt) {
  healWait = Math.max(0, healWait - dt);
  $('healBtn').classList.toggle('wait', healWait > 0);
  const friendHere = !!partner && partner.target.w === 'chomper';
  if (role !== 'guest' && playing && (place === 'chomper' || friendHere)) {
    mobs ||= newMobs(worldFor('chomper'));
    const here = [];
    if (place === 'chomper' && !flying) here.push(player);
    if (friendHere) here.push(partner.target);
    for (const m of mobs) stalk(m, worldFor('chomper'), here, dt);
  }
  if (place !== 'chomper' || !mobs) return;
  const t = performance.now() / 1000;
  mobs.forEach((m, i) => {
    if (m.bites !== m.seen) { m.seen = m.bites; if (playing) bitten(m); }
    drawChomper(mobViews[i], m, t);
  });
  for (const s of stands) s.item.rotation.y = gear[s.gear] ? 0 : s.item.rotation.y + dt;
}
function onMobs(list) {
  mobs ||= newMobs(worldFor('chomper'));
  list.forEach((a, i) => {
    const m = mobs[i];
    if (!m) return;
    const was = m.gone;
    unpack(m, a);
    if (place === 'chomper' && !was && m.gone) popped(m);
  });
}
function respawn() {
  Object.assign(player, { x: world.spawn.x, y: world.spawn.y, z: world.spawn.z, yaw: -Math.PI / 2, pitch: -.05 });
  // if someone has built over the start, appear on top
  while (world.solid(Math.floor(player.x), Math.floor(player.y), Math.floor(player.z)) || world.solid(Math.floor(player.x), Math.floor(player.y) + 1, Math.floor(player.z))) player.y++;
  // at home, look towards the nearest portal
  const near = place === 'home' && portals?.spots.slice(0, PLACE_IDS.length - 1).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
  if (near) player.yaw = Math.atan2(player.x - near.x, player.z - near.z);
  if (place === 'chomper') player.yaw = -Math.PI / 2; // facing the sword, shield and armour
  vy = 0; armed = false;
  onRide = null;
  ride(-1);
  myPet?.position.set(player.x, player.y, player.z);
}
function travel(to) {
  if (to !== place) show(to);
  respawn();
  play('friend');
  toast(PLACES[to].hello || (to === 'shark' ? 'Shark Bay! Swim with the fish, but watch for sharks.' : to === 'critter' ? 'Critter Island! Tap a creature to collect it.' : PLACES[to].name + '!'), 3500);
  updateStars();
  saveSoon();
}

// ---------- messages on screen ----------
let toastTimer = 0;
function toast(text, ms = 2600) {
  $('toast').textContent = text; $('toast').style.opacity = 1;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').style.opacity = 0, ms);
}
function drawBar() {
  const blocks = unlockedBlocks(progress);
  if (!blocks.includes(selected) && !isThing(selected)) selected = blocks[0];
  $('bar').replaceChildren(...blocks.map(b => {
    const c = blockIcon(atlas, b);
    c.title = NAMES[b]; c.dataset.block = b; c.className = b === selected ? 'on' : '';
    c.onpointerdown = e => { e.preventDefault(); choose(b); setMode('build'); };
    return c;
  }));
  showHeld();
}
// what the child is holding: a block in the arm, or a picture of the tool or household thing
function showHeld() {
  hand.show(mode === 'build' && !isThing(selected) ? selected : 0);
  $('held').textContent = mode === 'tool' ? toolOf(tool)[2] : mode === 'build' && isThing(selected) ? thingOf(selected)[1] : '';
}
function choose(b) {
  selected = b;
  for (const c of $('bar').children) c.classList.toggle('on', +c.dataset.block === b);
  toast(isThing(b) ? thingOf(b)[0] : NAMES[b], 900);
  showHeld();
}
function setMode(m) {
  mode = m;
  $('mode').textContent = m === 'dig' ? 'Digging' : m === 'build' ? 'Building' : 'Tool';
  showHeld();
}
let panel = '';
function showPanel(name) {
  panel = name;
  const el = $('panel');
  el.hidden = !name;
  if (!name) return;
  el.replaceChildren();
  const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; el.append(e); return e; };
  const item = (icon, label, on, pick) => {
    const b = add('button', '', on ? 'item on' : 'item');
    const i = document.createElement('span'); i.textContent = icon;
    b.append(i, label); b.onclick = pick;
  };
  if (name === 'tools') {
    add('h2', `Tool belt: ${TOOLS.length} tools`);
    for (const [key, label, icon, how] of TOOLS) item(icon, label, mode === 'tool' && tool === key, () => { tool = key; setMode('tool'); play('friend'); showPanel(''); toast(`${label}: ${how}`, 3200); });
  } else if (name === 'house') {
    add('h2', 'Things for your house');
    add('p', 'Pick one, then tap where it goes. It turns to face you.');
    THINGS.forEach(([label, icon], i) => item(icon, label, isThing(selected) && thingOf(selected)[0] === label, () => { choose(thingBlock(i)); setMode('build'); showPanel(''); }));
  } else if (name === 'map') {
    add('h2', 'Where shall we go?');
    for (const p of PLACE_IDS) {
      const b = add('button', PLACES[p].name, p === place ? 'pet on' : 'pet');
      b.style.borderColor = PLACES[p].colour;
      b.onclick = () => { showPanel(''); travel(p); };
    }
  } else if (name === 'pets') {
    add('h2', 'Choose a pet');
    PETS.forEach(([label], i) => { add('button', label, i === petKind ? 'pet on' : 'pet').onclick = () => { setPet(i); play('friend'); showPanel(''); if (i) toast(`Your ${label.toLowerCase()} is following you!`); }; });
  } else if (name === 'missions') {
    add('h2', `Star missions: ${stars(progress)} of ${MISSIONS.length}`);
    for (const m of MISSIONS) add('li', `${done(progress, m) ? '\u2605' : '\u2606'} ${m.text}${m.need > 1 ? ` (${progress[m.id]}/${m.need})` : ''}`, done(progress, m) ? 'done' : '');
    add('p', 'Stars unlock new blocks. 4 stars wins a crown!');
    add('p', `Creatures collected on Critter Island: ${found.size} of ${CRITTERS}`);
    add('p', `Monsters caught on Monster Island: ${monsters.size} of ${MONSTERS}`);
    add('p', `Fish caught: ${store.get(FISH) || 0}`);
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
  $('bag-found').textContent = `${found.size}/${CRITTERS}`;
  $('bag-monsters').textContent = `${monsters.size}/${MONSTERS}`;
  $('bag-fish').textContent = store.get(FISH) || 0;
  if (partner) partner.mesh.userData.crown.visible = stars(progress) >= 4;
  if (panel === 'missions' || panel === 'invite') showPanel(panel);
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
function applyBlock(x, y, z, b, p = place) {
  if (!worldFor(p).set(x, y, z, b)) return false;
  if (p === place) refreshAround(x, z);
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
function change(x, y, z, b, quiet = false) {
  const was = world.get(x, y, z);
  if (!applyBlock(x, y, z, b)) return;
  if (!quiet) play(b !== BLOCK.AIR ? 'place' : was === BLOCK.CHEST || TREASURE[was] ? 'treasure' : 'dig');
  if (b === BLOCK.AIR) {
    if (!quiet) particles.burst(x, y, z, was);
    if (isThing(was) && thingOf(was)[0] === 'Present') { toast('You opened a present! \u{1F381}', 2500); fun.firework(new THREE.Vector3(x + .5, y + .5, z + .5)); }
    else if (was === BLOCK.CHEST) toast('Treasure!');
    else if (TREASURE[was]) toast(FOUND[TREASURE[was]], 1800);
  }
  hand.swing();
  net?.send({ t: 'set', w: place, x, y, z, b });
  if (role !== 'guest') score(was, b, y);
}

function collect(a) {
  if (found.has(a.id)) return toast(`You already have ${a.name}!`, 1200);
  found.add(a.id); a.heart.visible = true;
  play('treasure');
  toast(found.size === CRITTERS ? `You collected all ${CRITTERS} creatures!` : `You found ${a.name}! ${found.size} of ${CRITTERS}`, 3500);
  net?.send({ t: 'catch', id: a.id });
  updateStars(); saveSoon();
}
function talk(a) {
  const line = nextLine(a);
  say(clipFor(a.name, line));
  if (a.bubble) a.mesh.remove(a.bubble);
  const b = a.bubble = bubble(a.name, line);
  b.position.y = 2.75; a.mesh.add(b);
  clearTimeout(a.quiet);
  a.quiet = setTimeout(() => a.mesh.remove(b), 4500);
}
function greet(a) {
  if (!cry(a.name)) play('friend');
  a.heart.visible = true;
  if (LINES[a.name]) return talk(a);
  toast(a.proper ? `${a.name} likes you!` : `The ${a.name.toLowerCase()} likes you!`, 1400);
}
const fishCount = () => store.get(FISH) || 0;
const CATCHES = ['a tiny orange fish', 'a stripy fish', 'a puffer fish', 'a silver sardine', 'a rainbow fish', 'a big blue tuna', 'a starfish', 'an old boot', 'a golden fish'];
function goFishing(spot) {
  if (fishing) return;
  fishing = true;
  fun.pop(spot, '#bfe4ff');
  toast('Waiting for a bite...', 1800);
  setTimeout(() => {
    fishing = false;
    if (!playing || mode !== 'tool' || tool !== 'rod') return;
    const got = CATCHES[Math.floor(Math.random() * CATCHES.length)];
    if (got !== 'an old boot') store.set(FISH, fishCount() + 1);
    fun.lob(spot, camera.position.clone(), '#ff8a3c', .35);
    play('treasure'); toast(`You caught ${got}!`, 2500); updateStars();
  }, 2000);
}
function catchMonster(a) {
  if (monsters.has(a.id)) return toast(`You already caught ${a.name}!`, 1200);
  if (throwing) return;
  throwing = true;
  const target = a.mesh.position.clone(); target.y += .6;
  play('place');
  fun.lob(camera.position.clone().add(new THREE.Vector3(0, -.3, 0)), target, '#ff3b6b', .3, at => {
    throwing = false;
    fun.pop(at, '#ffffff');
    const puffer = a.id === MONSTERS - 1;
    if (place !== 'monster' && !puffer) return;
    if (Math.random() < .25) return toast(`Oh! ${a.name} jumped out. Try again!`, 2000);
    monsters.add(a.id); a.heart.visible = true;
    if (puffer) { a.swell = 0; a.gone = 20; } // popped into the ball
    play('treasure');
    toast(monsters.size === MONSTERS ? `You caught all ${MONSTERS} monsters!` : `Gotcha! ${a.name} - ${monsters.size} of ${MONSTERS}`, 3500);
    net?.send({ t: 'monster', id: a.id });
    updateStars(); saveSoon();
  });
}
// taps with the tool belt
function useTool(nx, ny) {
  const { hit, animal } = aim(nx, ny);
  if (animal) return befriend(animal);
  const dir = ray.ray.direction.clone(), from = camera.position.clone().addScaledVector(dir, .8);
  hand.swing();
  if (tool === 'snowball') { play('dig'); return fun.lob(from, from.clone().addScaledVector(dir, 14), '#ffffff', .25, at => fun.pop(at, '#ffffff')); }
  if (tool === 'bubbles') { play('friend'); return fun.bubbles(from, dir); }
  if (tool === 'fireworks') { play('star'); return fun.firework(camera.position.clone().addScaledVector(new THREE.Vector3(dir.x, 0, dir.z).normalize(), 7)); }
  if (tool === 'rod') {
    for (let d = 1; d < 14; d += .25) {
      const p = camera.position.clone().addScaledVector(dir, d), b = world.get(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
      if (b === BLOCK.WATER || (p.y < WATER_LEVEL + .85 && !world.inside(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)))) return goFishing(p);
      if (b !== BLOCK.AIR) break;
    }
    return toast('Point the rod at some water.', 1500);
  }
  if (!BLOCK_TOOLS.has(tool)) return toast(toolOf(tool)[3], 1800);
  if (!hit) return;
  if (hit.b === BLOCK.CHEST) return change(hit.x, hit.y, hit.z, BLOCK.AIR);
  const block = isThing(selected) ? BLOCK.PLANK : selected;
  const changes = plan(tool, world, hit, { yaw: player.yaw, block }).filter(([x, y, z, b]) => walkThrough(b) || !(overlapsBlock(player, x, y, z) || (partner && partner.target.w === place && overlapsBlock(partner.target, x, y, z))));
  if (!changes.length) return toast(toolOf(tool)[3], 1800);
  changes.forEach(([x, y, z, b], i) => change(x, y, z, b, i > 0));
}
function befriend(a) {
  if (a.mob) return attack(a.mob);
  if (a.gear) return wear(a);
  if (a.funride) { play('star'); onRide = a; $('getout').hidden = false; return toast(`${a.name}! Press Get out to hop off.`, 3000); }
  if (a.monster) return catchMonster(a);
  if (a.car) { play('place'); ride(a.colour); Object.assign(player, { x: a.mesh.position.x, y: a.mesh.position.y + .05, z: a.mesh.position.z }); a.mesh.visible = false; return toast('Vroom! Press Get out to stop driving.', 3000); }
  if (a.resident) return greet(a);
  if (place === 'critter') return collect(a);
  if (!cry(a.name)) play('friend');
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
  const chompers = mobViews.map((v, i) => ({ mesh: v.mesh, tall: .8, reach: .9, mob: mobs[i] }));
  for (const a of [...animals, ...puffers, ...stands, ...chompers]) {
    const centre = a.mesh.position.clone(); centre.y += a.tall;
    const along = centre.clone().sub(o).dot(d);
    if (a.mesh.visible && along > 0 && along < best && ray.ray.distanceToPoint(centre) < (a.reach || .7)) { animal = a; best = along; }
  }
  return { hit, animal };
}
function act(action, nx = 0, ny = 0) {
  if (action === 'dig' && mode === 'tool') return useTool(nx, ny);
  const { hit, animal } = aim(nx, ny);
  if (animal) return befriend(animal);
  if (!hit) return;
  if (hit.b === BLOCK.CHEST || action === 'dig') {
    if (hit.b === BLOCK.BEDROCK) return toast('That rock is too hard!', 1200);
    return change(hit.x, hit.y, hit.z, BLOCK.AIR);
  }
  const at = hit.b === BLOCK.FLOWER || hit.b === BLOCK.TUFT ? hit : hit.place;
  if (!at || !world.inside(at.x, at.y, at.z)) return;
  if (overlapsBlock(player, at.x, at.y, at.z) || (partner && partner.target.w === place && overlapsBlock(partner.target, at.x, at.y, at.z))) return;
  change(at.x, at.y, at.z, isThing(selected) ? selected + facing(player.yaw) : selected);
}

// ---------- the other player ----------
function addPartner(who) {
  removePartner();
  const mesh = makeAvatar(who);
  mesh.position.set(world.spawn.x, world.spawn.y, world.spawn.z);
  scene.add(mesh);
  partner = { mesh, look: who, target: { ...world.spawn, yaw: 0, w: place } };
  updateStars();
}
function removePartner() {
  if (partner) scene.remove(partner.mesh);
  theirPet = follower(theirPet, -1); theirCar = follower(theirCar, -1);
  partner = null;
}
function onPosition(m) {
  if (!partner || partner.look !== m.look) addPartner(m.look);
  const w = m.w || 'home';
  if (w !== partner.target.w) partner.mesh.position.set(m.x, m.y, m.z); // no gliding across after a portal
  Object.assign(partner.target, { x: m.x, y: m.y, z: m.z, yaw: m.yaw, w, pet: m.pet || 0, ride: m.ride ?? -1, g: m.g || 0 });
}

function caught(id) {
  found.add(id);
  if (place === 'critter' && animals[id]) animals[id].heart.visible = true;
  updateStars();
}
function caughtMonster(id) {
  monsters.add(id);
  if (id === MONSTERS - 1) for (const p of puffers) p.heart.visible = true;
  else if (place === 'monster' && animals[id]) animals[id].heart.visible = true;
  updateStars();
}
function hostMessage(m) {
  if (m.t === 'pos') onPosition(m);
  else if (m.t === 'swat') {
    const c = mobs?.[m.id];
    if (c && partner?.target.w === 'chomper' && swat(c, worldFor('chomper'), partner.target, m.d) === 'popped' && place === 'chomper') popped(c);
  } else if (m.t === 'set') {
    const w = m.w || 'home', was = worldFor(w).get(m.x, m.y, m.z);
    const allowed = m.b === BLOCK.AIR ? was !== BLOCK.AIR && was !== BLOCK.BEDROCK : unlockedBlocks(progress).includes(m.b) || isThing(m.b) || TOOL_BLOCKS.has(m.b);
    if (allowed && applyBlock(m.x, m.y, m.z, m.b, w)) { score(was, m.b, m.y); saveSoon(); }
    else net.send({ t: 'set', w, x: m.x, y: m.y, z: m.z, b: was }); // undo on their screen
  } else if (m.t === 'heart' && !friends.has(m.id)) {
    friends.add(m.id); if (place === 'home' && animals[m.id]) animals[m.id].heart.visible = true; award('friend');
  } else if (m.t === 'monster') { caughtMonster(m.id); saveSoon();
  } else if (m.t === 'catch') { caught(m.id); saveSoon();
  } else if (m.t === 'event' && m.id === 'far') award('far');
}
function invite() {
  if (net) return;
  role = 'host';
  net = host(code, {
    onCode: c => { code = c; save(); if (panel === 'invite') showPanel('invite'); },
    onJoin: () => {
      net.send({ t: 'welcome', seed, edits: editsFor('home'), places: otherPlaces(), p: progress, bag, friends: [...friends], found: [...found], monsters: [...monsters] });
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
    found = new Set((Array.isArray(m.found) ? m.found : []).filter(Number.isInteger));
    monsters = new Set((Array.isArray(m.monsters) ? m.monsters : []).filter(Number.isInteger));
    loadWorld(m.seed, m.edits, m.places);
    start();
    toast('You joined your friend!');
  } else if (!world) return;
  else if (m.t === 'pos') onPosition(m);
  else if (m.t === 'mobs') onMobs(m.list);
  else if (m.t === 'set') applyBlock(m.x, m.y, m.z, m.b, m.w || 'home');
  else if (m.t === 'heart') { friends.add(m.id); if (place === 'home' && animals[m.id]) animals[m.id].heart.visible = true; }
  else if (m.t === 'catch') caught(m.id);
  else if (m.t === 'monster') caughtMonster(m.id);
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
  respawn();
  if (role === 'guest') player.z += 1;
  $('title').hidden = true; $('hud').hidden = false;
  $('hint').textContent = 'Click to look. Left click dig, right click build. WASD move, Space jump, F fly, 1-9 blocks, T tools, Esc to use buttons.';
  drawBar(); updateStars(); showPanel('');
}
function stop(message = '') {
  save();
  net?.close(); net = null; role = 'solo'; playing = false;
  removePartner();
  ride(-1);
  onRide = null;
  if (place !== 'home') show('home');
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
  found = new Set(Array.isArray(saved?.found) ? saved.found : []);
  monsters = new Set(Array.isArray(saved?.monsters) ? saved.monsters : []);
  code = cleanCode(saved?.code || store.get(SAVE)?.code || '');
  loadWorld(Number.isInteger(saved?.seed) ? saved.seed : crypto.getRandomValues(new Uint32Array(1))[0], Array.isArray(saved?.edits) ? saved.edits : [], saved?.places);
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
setPet(store.get(PET) ?? 0);
$('petsBtn').onclick = () => showPanel(panel === 'pets' ? '' : 'pets');
for (const name of ['tools', 'house', 'map']) $(name + 'Btn').onclick = () => showPanel(panel === name ? '' : name);
$('getout').onclick = () => {
  if (onRide) { Object.assign(player, onRide.exit); onRide = null; vy = 0; $('getout').hidden = true; return; }
  for (const a of scenery.cars) a.mesh.visible = true; ride(-1); };
$('looks').replaceChildren(...CHARACTERS.map((c, i) => {
  const b = document.createElement('button');
  b.append(faceCanvas(c), c.name);
  b.onclick = () => { look = i; store.set(LOOK, i); for (const [j, x] of [...$('looks').children].entries()) x.classList.toggle('on', j === i); };
  return b;
}));
$('looks').children[CHARACTERS[store.get(LOOK)] ? store.get(LOOK) : 0].click();

$('missionsBtn').onclick = () => showPanel(panel === 'missions' ? '' : 'missions');
$('invite').onclick = () => { if (role !== 'guest') invite(); showPanel(panel === 'invite' ? '' : 'invite'); };
$('home').onclick = () => { if (place === 'home') respawn(); else travel('home'); showPanel(''); };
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
  if (e.code === 'KeyH' && !e.repeat && place === 'chomper') heal();
  if (e.code === 'KeyT' && !e.repeat) { document.exitPointerLock?.(); showPanel(panel === 'tools' ? '' : 'tools'); }
  const n = e.code.startsWith('Digit') ? +e.code.slice(5) - 1 : -1;
  const blocks = unlockedBlocks(progress);
  if (n >= 0 && n < blocks.length) choose(blocks[n]);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); jumpHeld = downHeld = shieldHeld = false; });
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
  else act(mode === 'build' ? 'place' : 'dig', e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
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
hold('shieldBtn', v => shieldHeld = v);
$('healBtn').addEventListener('pointerdown', e => { e.preventDefault(); heal(); });
gear = store.get(GEAR) || {};
$('fly').addEventListener('pointerdown', e => { e.preventDefault(); setFly(!flying); });
$('mode').addEventListener('pointerdown', e => { e.preventDefault(); setMode(mode === 'dig' ? 'build' : mode === 'build' && tool ? 'tool' : 'dig'); });

// ---------- game loop ----------
function update(dt) {
  if (onRide) { // sit still and enjoy it
    const seat = rides.seat(onRide, Date.now());
    Object.assign(player, { x: seat.x, y: seat.y, z: seat.z });
    // turn with the ride, while still letting the child look about
    if (onRide.seatYaw !== undefined) player.yaw += Math.atan2(Math.sin(seat.yaw - onRide.seatYaw), Math.cos(seat.yaw - onRide.seatYaw));
    else player.yaw = seat.yaw;
    onRide.seatYaw = seat.yaw;
    vy = 0; armed = false;
    camera.position.set(player.x, player.y + EYE, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    hand.update(dt, 0);
    highlight.visible = false;
    if (myPet) movePet(myPet, player, dt, performance.now(), false);
    movePartner(dt);
    return;
  }
  for (const s of rides.stands) delete s.seatYaw;
  const using = mode === 'tool' ? tool : '';
  let fx = stickX, fz = stickY;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) fx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) fx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) fz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) fz += 1;
  const len = Math.max(1, Math.hypot(fx, fz));
  const speed = (riding >= 0 ? 11 : flying ? 9 : 4.6) * dt / len;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const dx = (fx * cos + fz * sin) * speed, dz = (fz * cos - fx * sin) * speed;
  const jump = jumpHeld || keys.has('Space');
  const wet = world.get(Math.floor(player.x), Math.floor(player.y + .4), Math.floor(player.z)) === BLOCK.WATER;
  if (flying) vy = ((jump ? 1 : 0) - (downHeld || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0)) * 7;
  else if (wet) vy = jump ? 3.5 : Math.max(-2.5, vy - 10 * dt);
  else if (using === 'jetpack' && jump) { vy = 7; if (Math.random() < .6) fun.flame(new THREE.Vector3(player.x, player.y + .4, player.z), new THREE.Vector3(Math.sin(player.yaw) * .1, 0, Math.cos(player.yaw) * .1)); }
  else vy = Math.max(using === 'balloon' || using === 'jetpack' ? -2.2 : -28, vy - (place === 'moon' || place === 'asteroid' ? 9 : 24) * dt);
  const grounded = !flying && move(world, { ...player }, 0, -.05, 0).grounded;
  if (grounded && jump && !wet) vy = using === 'boots' ? 14 : using === 'balloon' ? 10 : 7.8;
  if (grounded && vy <= 0 && onBouncyCastle(place, player)) { vy = 13; play('place'); }
  const thrown = grounded && vy <= 0 ? padUnder(place, player) : 0;
  if (thrown) { vy = thrown; play('star'); }
  const twist = place === 'tornado' && !flying && riding < 0 ? whirl(player, (Date.now() % 1e7) / 1000) : null;
  if (twist) {
    vy = twist.vy;
    move(world, player, twist.vx * dt, 0, twist.vz * dt);
    if (!floating) { play('place'); toast('Wheee! You are in a tornado!', 1500); }
    floating = true;
  } else if (floating) {
    if (flying || place !== 'tornado' || (vy <= 0 && move(world, { ...player }, 0, -.05, 0).grounded)) floating = false;
    else vy = Math.max(vy, -3); // drift down like a leaf
  }
  const flat = move(world, player, dx, 0, dz);
  // swimming with jump held: scramble out onto the bank
  if (jump && flat.bumped && !flying && world.get(Math.floor(player.x), Math.floor(player.y - .6), Math.floor(player.z)) === BLOCK.WATER) vy = 6;
  // hop up single blocks so small fingers do not need the jump button
  if (flat.bumped && grounded && (dx || dz) && vy <= 0) {
    const probe = { x: player.x, y: player.y + 1.05, z: player.z };
    if (!move(world, probe, Math.sign(dx) * .15, 0, Math.sign(dz) * .15).bumped) vy = 7.8;
  }
  const fall = move(world, player, 0, vy * dt, 0);
  if ((fall.grounded && vy < 0) || (fall.ceiling && vy > 0)) vy = 0;
  player.y = Math.min(player.y, SY + 8);
  if (player.y < 0) respawn();
  if (scenery.zapped(player) && vy <= 0) { vy = 9; play('dig'); toast('ZAP! Jump over the beams.', 1200); }
  // lava never hurts: it throws you back up into the air
  if (world.get(Math.floor(player.x), Math.floor(player.y + .2), Math.floor(player.z)) === BLOCK.LAVA) { vy = 12; play('place'); toast('Boing! Hot lava!', 900); }
  if (moveSea(sea, world, Date.now(), dt, player, !flying)) { respawn(); play('treasure'); toast('SPLASH! A shark bumped you back to the beach.', 3000); }

  const walking = !flying && grounded && (dx || dz);
  if (walking) stride += dt * 9;
  const bob = walking ? Math.abs(Math.sin(stride)) * .05 : 0;
  hand.update(dt, walking ? stride : 0);
  camera.position.set(player.x, player.y + (place === 'giant' ? EYE * .5 : EYE) + bob, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  if (myCar) { myCar.position.set(player.x, player.y, player.z); myCar.rotation.y = player.yaw + Math.PI; }
  if (myPet) movePet(myPet, player, dt, performance.now(), place === 'giant');
  const seen = aim(0, 0).hit;
  highlight.visible = !!seen && !document.body.classList.contains('touching');
  if (seen) highlight.position.set(seen.x + .5, seen.y + .5, seen.z + .5);

  if (place === 'home' && !farSent && !done(progress, MISSIONS.find(m => m.id === 'far')) && Math.hypot(player.x - FAR.x, player.z - FAR.z) < FAR.r * .75 && player.y > WATER_LEVEL) {
    farSent = true;
    if (role === 'guest') net.send({ t: 'event', id: 'far' }); else award('far');
  }
  const under = world.get(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === BLOCK.WATER && camera.position.y < WATER_LEVEL + .85;
  if (under !== underwater) {
    underwater = under;
    scene.fog.color.set(under ? '#1d6fb8' : PLACES[place].fog); scene.fog.near = under ? 2 : 50; scene.fog.far = under ? 34 : 120;
    scene.background.set(under ? '#1d6fb8' : PLACES[place].sky);
    sky.show(!under);
  }
  const gate = portals.spots.find(p => inPortal(p, player)) || (place === 'cloud' && inCloudGate(player) ? CLOUD_GATE : null);
  if (!gate) armed = true;
  else if (armed) travel(gate.to);
  movePartner(dt);
}
// a shadow a little wider than whatever casts it, measured once
function footprint(mesh) {
  if (!mesh.userData.shadow) {
    const size = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
    mesh.userData.shadow = Math.min(2, Math.max(.3, (size.x + size.z) * .4));
  }
  return mesh.userData.shadow;
}
// what casts a shadow, and the floor it falls on
function castShadows() {
  const things = [];
  for (const a of animals) if (a.mesh.visible && !a.funride && !a.car && a.name !== 'Octopus') { const p = a.mesh.position; things.push({ x: p.x, y: p.y, z: p.z, r: footprint(a.mesh) }); }
  for (const p of puffers) if (p.mesh.visible) things.push({ x: p.x, y: p.y, z: p.z, r: .65 });
  for (const v of mobViews) if (v.mesh.visible) { const p = v.mesh.position; things.push({ x: p.x, y: p.y, z: p.z, r: .7 }); }
  if (playing && !onRide) things.push({ ...player, r: .55 });
  for (const m of [partner?.mesh, myPet, theirPet]) if (m?.visible) things.push({ x: m.position.x, y: m.position.y, z: m.position.z, r: footprint(m) });
  shadows.update(things, (x, y, z) => {
    for (let h = Math.floor(y + .2); h > y - 4 && h > 0; h--) {
      const under = world.get(Math.floor(x), h - 1, Math.floor(z));
      if (under === BLOCK.WATER) return null;
      if (!walkThrough(under)) return h;
    }
    return null;
  });
}
function movePuffers(dt) {
  for (const p of puffers) {
    // it only chases a child on foot, but always finds its way home after popping
    const did = p.gone > 0 || (playing && !flying && !onRide && riding < 0) ? creep(p, world, player, dt) : null;
    if (did === 'hiss') { play('hiss'); toast('Ssssss! A Puffer Pop! Run!', 1500); }
    if (did === 'pop') {
      play('popped'); vy = 8;
      for (const colour of ['#ff8a2a', '#ffe14d', '#ff6fa5', '#38ffd0', '#8b5fd6']) fun.pop(new THREE.Vector3(p.x, p.y + .7, p.z), colour);
      toast('POP! Confetti everywhere!', 2200);
    }
    drawPuffer(p, performance.now() / 1000);
  }
}
function movePartner(dt) {
  if (partner) {
    const m = partner.mesh, t = partner.target, k = Math.min(1, dt * 12);
    m.position.lerp(new THREE.Vector3(t.x, t.y, t.z), k);
    m.rotation.y = t.yaw + Math.PI;
    m.visible = t.w === place;
    m.scale.setScalar(place === 'giant' ? .55 : 1);
    dress(m, t.w === 'chomper' ? t.g : 0);
    theirPet = follower(theirPet, m.visible && PETS[t.pet]?.[1] ? t.pet : -1, makePet);
    if (theirPet) movePet(theirPet, t, dt, performance.now(), place === 'giant');
    theirCar = follower(theirCar, m.visible && t.ride >= 0 ? t.ride : -1, makeCar);
    if (theirCar) { theirCar.position.copy(m.position); theirCar.rotation.y = m.rotation.y; }
    const away = Math.hypot(player.x - world.spawn.x, player.z - world.spawn.z) > 8;
    if (role === 'host' && m.visible && away && !done(progress, MISSIONS.find(x => x.id === 'together')) && Math.hypot(player.x - t.x, player.y - t.y, player.z - t.z) < 2.5) award('together');
  }
}
// positions are sent on a timer, so the other player still sees you if this window is behind another
setInterval(() => {
  if (playing && net && performance.now() - lastSent > 80) {
    lastSent = performance.now();
    net.send({ t: 'pos', w: place, pet: petKind, ...(riding < 0 ? {} : { ride: riding }), x: player.x, y: player.y, z: player.z, yaw: player.yaw, look, g: gearBits() });
    if (role === 'host' && mobs && partner?.target.w === 'chomper') net.send({ t: 'mobs', list: mobs.map(pack) });
  }
}, 100);

// every dinosaur takes it in turns to breathe fire
function breatheFire(clock) {
  for (const a of animals) {
    if (!a.mouth || !a.mesh.visible || (clock + a.phase * 1.3) % 4.5 > 1.3) continue;
    const way = new THREE.Vector3(Math.sin(a.mesh.rotation.y), 0, Math.cos(a.mesh.rotation.y));
    fun.flame(a.mesh.position.clone().addScaledVector(way, a.mouth.z).add(new THREE.Vector3(0, a.mouth.y, 0)), way);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  if (world) {
    const step = Math.min(.05, (now - (frame.before || now)) / 1000);
    frame.before = now;
    if (place === 'home') moveAnimals(animals, world, Date.now(), playing ? player : null); else moveCritters(animals.filter(a => a.home), world, Date.now(), playing ? player : null);
    scenery.update(Date.now(), step, camera.position);
    rides.update(Date.now());
    const clock = (Date.now() % 1e7) / 1000;
    for (const o of octopuses) o.swim(clock);
    movePuffers(step);
    moveMobs(step);
    arms.update(step, playing && place === 'chomper' && !!gear.sword, playing && place === 'chomper' && !!gear.shield, shielding());
    waves.update(now);
    breatheFire(clock);
    fun.update(step);
    for (const k of dirty) rebuild(...k.split(',').map(Number));
    dirty.clear();
    portals.update(now);
    if (!playing) moveSea(sea, world, Date.now(), .016, player, false);
    particles.update(step);
    hand.visible(playing && !(place === 'chomper' && gear.sword && mode === 'dig'));
    if (playing) update(dt);
    else {
      // slow fly-around behind the title screen
      const a = now / 14000;
      camera.position.set(34 + Math.sin(a) * 34, 32, 48 + Math.cos(a) * 34);
      camera.lookAt(34, 12, 48);
    }
    castShadows();
    sky.update(now, camera.position);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
loadWorld(store.get(SAVE)?.seed ?? 2024, store.get(SAVE)?.edits ?? [], store.get(SAVE)?.places);
requestAnimationFrame(frame);

window.pebble = { travel, combat: () => ({ hearts, gear: { ...gear }, mobs: mobs && mobs.map(pack) }), heal, shield: v => shieldHeld = v, wear: i => wear(stands[i]), attack: i => attack(mobs[i]), state: () => ({ place, found: found.size, role, playing, player: { ...player }, progress: { ...progress }, partner: partner && { ...partner.target }, code, edits: world.edits().length }), act, change, goHome: respawn, teleport: (x, y, z) => Object.assign(player, { x, y, z }), useTool, pickTool: k => { tool = k; setMode('tool'); }, pickThing: i => { choose(thingBlock(i)); setMode('build'); }, monsters: () => monsters.size, onRide: () => onRide?.name || null, board: n => befriend(rides.stands[n]), look: (yaw, pitch) => Object.assign(player, { yaw, pitch }), get world() { return world; }, setPet, ride: () => riding, get creatures() { return animals.map(a => ({ id: a.id, name: a.name, x: a.mesh.position.x, y: a.mesh.position.y, z: a.mesh.position.z })); } };
