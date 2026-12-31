import * as THREE from 'three';
import './style.css';
import { Input } from './input';
import { angleDiff, type Kart } from './kart';
import { makeBubble, makeFood, makeScreen, makeTicket, makeTram, makeWicket, WICKET_OFF, WICKET_ON, makeComet, makeDrone, LAMP_OFF, LAMP_ON, makeBag, makeCar, makeLava, makeMirror, makeSignal, makeBolt, makeDoor, makeKart, makeMochi, makeRock, makeSheep, makeShot, dogHead, type KartModel } from './models';
import { GrandPrix } from './grandprix';
import { Particles } from './particles';
import { Podium } from './podium';
import { HOWL_RADIUS, LAPS, LIGHTS, Race, type RaceEvent } from './race';
import { RACERS } from './racers';
import { Sound } from './audio';
import { COURSES, CUPS, CUP_SIZE } from './courses';
import { BUBBLE_R, DRAFT, POSTS, TRAM_L, TAIL, TAIL_W, CARS, MIRROR_W, TUNNEL_D, WARP, BOLT_R, BOLT_WARN, FLASH_D, FLASH_W, MOCHI_R, DOOR_H, DOOR_W, ROCK_R, Track, WALL_D } from './track';
import { $, drawMap, fmt, Hud } from './ui';
import { THEMES } from './themes';
import { buildWorld, canvasTex, signText, type World } from './world';

type State = 'title' | 'select' | 'course' | 'table' | 'podium' | 'race' | 'result';
const LEVELS: [string, number][] = [['のんびり', -0.09], ['ふつう', -0.02], ['本気', 0.03]];
const store = { get(k: string) { try { return localStorage.getItem('pugcart.' + k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem('pugcart.' + k, v); } catch { /* 保存できない環境 */ } } };

async function boot() {
  // 看板はキャンバスに描くので、先に字体を読んでおく（2秒待ってだめなら標準の字体で描く）
  await Promise.race([document.fonts.load('40px "Dela Gothic One"', signText()), new Promise((r) => setTimeout(r, 2000))]).catch(() => {});

  const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('#view'), antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 900);

  // カード用の顔写真
  const faces = RACERS.map((r) => {
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
    s.add(new THREE.HemisphereLight('#fff', '#c9a08c', 2.6)); const l = new THREE.DirectionalLight('#fff0dc', 2.2); l.position.set(2, 3, 4); s.add(l);
    s.add(dogHead(r)); cam.position.set(0.55, 0.62, 4.1); cam.lookAt(0, 0.44, 0);
    renderer.setPixelRatio(1); renderer.setSize(192, 192, false); renderer.setClearColor(0, 0); renderer.render(s, cam);
    const img = new Image(); img.src = renderer.domElement.toDataURL('image/png'); return img;
  });

  const tracks = COURSES.map((c) => new Track(c)), worlds: World[] = [], sound = new Sound();
  /** 犬やアイテムなど、コースが変わっても使い回すもの */
  const actors = new THREE.Group();
  let course = Math.max(0, COURSES.findIndex((c) => c.id === store.get('course')));
  let track = tracks[course], world: World;
  const fx = new Particles(); actors.add(fx.points);
  const hud = new Hud(faces);
  const models: KartModel[] = RACERS.map((r) => { const m = makeKart(r); actors.add(m.root); return m; });
  const bagProto = makeBag(), shotProto = { mud: makeShot('mud'), ball: makeShot('ball') };
  const rockProtos: Record<string, THREE.Mesh> = {}, doorProto = makeDoor(DOOR_W, DOOR_H);
  // 光る板。花火の絵を、光った版と消えた版で描き分ける
  const boardMat = [false, true].map((on) => new THREE.MeshBasicMaterial({ map: canvasTex(160, 192, (g) => {
    g.fillStyle = on ? '#fff3a8' : '#4a4058'; g.fillRect(0, 0, 160, 192); g.fillStyle = on ? '#ff5a3c' : '#5f5470'; g.fillRect(8, 8, 144, 176); g.lineCap = 'round'; g.translate(80, 96);
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.strokeStyle = on ? (i % 2 ? '#ffffff' : '#ffe14d') : '#7d7290'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 22); g.lineTo(0, i % 2 ? 48 : 62); g.stroke(); }
  }) }));
  const boardGeo = new THREE.PlaneGeometry(FLASH_W * 2, 6).rotateX(-Math.PI / 2), sheepProto = makeSheep(), carProto = [makeCar(true), makeCar(false)];
  // ほたる（道にいるものと、自分のカートのまわりを回る集めた分）
  const flies = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#e9ff8a' }), 64), glows = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#c8ff5a', transparent: true, opacity: 0.26, depthWrite: false }), 64);
  for (const m of [flies, glows]) { m.frustumCulled = false; m.count = 0; actors.add(m); }
  const flyM = new THREE.Matrix4();
  const shotMeshes = new Map<number, THREE.Mesh>();
  const howlRing = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3dc', transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  howlRing.visible = false; actors.add(howlRing); let howlT = 0;

  // 選択画面の舞台
  const stage = new THREE.Scene(); stage.background = new THREE.Color('#f6b26b');
  stage.add(new THREE.HemisphereLight('#fff', '#d98a5c', 2.3)); const key = new THREE.DirectionalLight('#fff3dc', 2.6); key.position.set(3, 6, 5); stage.add(key);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.3, 48), new THREE.MeshStandardMaterial({ color: '#fff3dc' })); disc.position.y = -0.15; stage.add(disc);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(4.6, 64), new THREE.MeshBasicMaterial({ color: '#ffd98a' })); halo.position.set(0, 1.7, -5); stage.add(halo);
  const stageModels = RACERS.map((r) => { const m = makeKart(r); m.root.visible = false; stage.add(m.root); return m; });

  const podium = new Podium();
  /** 開催中のグランプリ。null なら1レースだけ走るモード */
  let gp: GrandPrix | null = null, gpMode = false;
  /** 選んでいる大会（コース選択のタブと共通） */
  let cup = Math.floor(course / CUP_SIZE);

  let state: State = 'title', paused = false, time = 0, shake = 0, flyS = 0, finishT = 0, listed = 0;
  let pick = Math.max(0, RACERS.findIndex((r) => r.id === store.get('dog'))), level = Number(store.get('level') ?? 1);
  if (!LEVELS[level]) level = 1;
  let race: Race, bagMeshes: THREE.Mesh[] = [], rockMeshes: THREE.Mesh[] = [], doorMeshes: THREE.Mesh[] = [], bolts: ReturnType<typeof makeBolt>[] = [], mochis: (ReturnType<typeof makeMochi> & { t: number })[] = [], sheep: THREE.Mesh[][] = [], boards: THREE.Mesh[][] = [], trains: { cars: THREE.Mesh[]; posts: ReturnType<typeof makeSignal>[] }[] = [], mirrors: ReturnType<typeof makeMirror>[] = [], lavas: ReturnType<typeof makeLava>[] = [], drones: ReturnType<typeof makeDrone>[] = [], comets: ReturnType<typeof makeComet>[] = [], trams: ReturnType<typeof makeTram>[] = [], tickets: THREE.Mesh[] = [], wickets: ReturnType<typeof makeWicket>[] = [], bubbles: THREE.Mesh[] = [], screens: ReturnType<typeof makeScreen>[] = [], foods: THREE.Mesh[] = [], flights = 0, slid = 0, floated = 0, camD = 7.4, camH = 0; const camPos = new THREE.Vector3(), look = new THREE.Vector3();

  const TRAM_COLORS = [['#3f8f6c', '#fff3dc', '#2f6b52'], ['#e8a03a', '#fffaf0', '#a86a2a'], ['#c8553d', '#fff3dc', '#8a3a2c'], ['#4a86b8', '#fffaf0', '#2f5a80']], ticketProto = makeTicket(), held = RACERS.map(() => { const m = ticketProto.clone(); m.scale.setScalar(0.42); m.visible = false; actors.add(m); return m; });
  const foodProto = [0, 1, 2].map(makeFood), inBubble = RACERS.map(() => { const m = makeBubble(2.5); m.visible = false; actors.add(m); return m; }), gathered = RACERS.map(() => foodProto.map((q) => { const m = q.clone(); m.scale.setScalar(0.36); m.visible = false; actors.add(m); return m; }));
  const newRace = (player: number) => {
    for (const m of [...bagMeshes, ...rockMeshes, ...doorMeshes, ...bolts.map((q) => q.root), ...mochis.map((q) => q.root), ...sheep.flat(), ...boards.flat(), ...trains.flatMap((q) => [...q.cars, ...q.posts.map((p) => p.root)]), ...[...mirrors, ...lavas, ...drones, ...comets, ...trams, ...wickets, ...screens].map((q) => q.root), ...tickets, ...bubbles, ...foods, ...comets.map((q) => q.tail), ...shotMeshes.values()]) actors.remove(m); shotMeshes.clear(); fx.clear();
    race = new Race(track, player, onEvent, Math.random, player < 0 ? undefined : gp?.skills);
    race.levelPace = player < 0 ? 0 : LEVELS[level][1];
    bagMeshes = race.bags.map((b) => { const m = bagProto.clone(); m.position.set(b.x, b.y + 1.3, b.z); actors.add(m); return m; });
    const rockId = ['furo', 'washitsu', 'daidokoro'].includes(track.course.id) ? track.course.id : ''; rockMeshes = track.rocks.map((r) => { const m = (rockProtos[rockId] ??= makeRock(ROCK_R, rockId)).clone(); m.rotation.order = 'YXZ'; m.rotation.y = track.at(r.s).h; actors.add(m); return m; });
    doorMeshes = track.gates.map((g) => { const m = doorProto.clone(); m.rotation.y = track.at(g.s).h; actors.add(m); return m; });
    bolts = track.bolts.map((q) => { const m = makeBolt(BOLT_R); m.root.position.set(q.x, q.y, q.z); m.root.rotation.y = track.at(q.s).h; actors.add(m.root); return m; });
    mochis = track.mochis.map((q) => { const m = makeMochi(MOCHI_R); m.root.position.set(q.x, q.y, q.z); m.root.rotation.y = track.at(q.s).h + Math.PI; actors.add(m.root); return { ...m, t: 9 }; });
    sheep = track.herds.map((h) => Array.from({ length: h.n }, () => { const m = sheepProto.clone(); actors.add(m); return m; }));
    trains = track.rails.map((r) => ({
      cars: Array.from({ length: CARS }, (_, i) => { const m = carProto[i ? 1 : 0].clone(); actors.add(m); return m; }),
      posts: [-1, 1].flatMap((side) => [-4.6, 4.6].map((o) => { const m = makeSignal(side * (o < 0 ? 1 : -1)), p = track.at(r.s + o, side * 12.6); m.root.position.set(p.x, p.y, p.z); m.root.rotation.y = p.h + (o < 0 ? 0 : Math.PI); actors.add(m.root); return m; })),
    }));
    mirrors = track.mirrors.map(() => { const m = makeMirror(MIRROR_W); actors.add(m.root); return m; });
    lavas = track.lavas.map((l) => { const m = makeLava(l.r, rockId === 'daidokoro'), a = track.at(l.s - 3), z = track.at(l.s + 3); m.root.position.set(l.x, l.y, l.z); m.root.rotation.order = 'YXZ'; m.root.rotation.set(-Math.atan2(z.y - a.y, 6), track.at(l.s).h, 0); actors.add(m.root); return m; });
    drones = track.drones.map(() => { const m = makeDrone(); actors.add(m.root); return m; }); flights = slid = floated = 0;
    comets = track.comets.map(() => { const m = makeComet(TAIL, TAIL_W); m.tail.frustumCulled = false; actors.add(m.root, m.tail); return m; });
    bubbles = track.bubbles.map(() => { const m = makeBubble(BUBBLE_R - 0.3); actors.add(m); return m; });
    screens = track.screens.map((s) => { const m = makeScreen(), p = track.at(s); m.root.position.set(p.x, p.y, p.z); m.root.rotation.y = p.h + Math.PI; actors.add(m.root); return m; });
    foods = track.foods.map((q) => { const m = foodProto[q.kind].clone(); m.position.set(q.x, q.y + 1.5, q.z); actors.add(m); return m; });
    trams = track.trams.map((_, i) => { const m = makeTram(DRAFT, TRAM_COLORS[i % TRAM_COLORS.length]); actors.add(m.root); return m; });
    tickets = race.tickets.map((q) => { const m = ticketProto.clone(); m.position.set(q.x, q.y + 1.3, q.z); actors.add(m); return m; });
    wickets = track.wickets.map((w) => { const m = makeWicket(), p = track.at(w); m.root.position.set(p.x, p.y, p.z); m.root.rotation.y = p.h; actors.add(m.root); return m; });
    models.forEach((m) => { m.helmet.visible = !!track.course.space; });
    boards = track.flashes.map((f) => [-1, 1].map((side) => { const m = new THREE.Mesh(boardGeo, boardMat[0]), p = track.at(f.s0 + 3, side * FLASH_D), a = track.at(f.s0), z = track.at(f.s1); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(z.y - a.y, 6), p.h, 0); m.position.set(p.x, p.y + 0.09, p.z); actors.add(m); return m; }));
    if (player < 0) race.countdown = 0;
    const k = race.karts[Math.max(0, player)]; camH = k.h; camPos.set(k.x - Math.sin(k.h) * 8, k.y + 4, k.z - Math.cos(k.h) * 8); look.set(k.x, k.y + 2, k.z); finishT = 0; howlT = 0; howlRing.visible = false;
  };

  const setCourse = (i: number) => {
    course = i; track = tracks[i]; world = worlds[i] ??= buildWorld(track); world.scene.add(actors);
    hud.setTrack(track); sound.setSong(i); newRace(-1); flyS = track.length * 0.02; tint();
  };
  const bestKey = (i: number) => (i === 0 ? 'best' : `best.${COURSES[i].id}`);

  /** iOS が時計の帯をゲームに使わせてくれないときも、帯が目立たないよう空の色を敷く */
  const tint = () => {
    const sky = THEMES[COURSES[course].id].sky[2], c = state === 'select' ? '#f6b26b' : state === 'podium' ? '#4a2748' : sky;
    document.documentElement.style.background = c; document.querySelector('meta[name=theme-color]')?.setAttribute('content', c); store.set('sky', sky);
  };

  const show = (s: State) => {
    state = s; paused = false; $('#menu').hidden = true; tint();
    for (const id of ['title', 'select', 'course', 'result']) $('#' + id).hidden = id !== s;
    $('#table').hidden = s !== 'table' && s !== 'podium'; $('#retry').hidden = !!gp;
    $('#quit').textContent = gp ? 'グランプリをやめる' : '犬をえらび直す';
    $('#hud').hidden = s !== 'race'; if (s !== 'race') sound.engine(0, false, false);
    sound.music(s !== 'race' && s !== 'podium'); if (s === 'title') bestLine();
  };
  const gpKey = () => `${CUPS[cup].key}.${level}`;
  const bestLine = () => {
    const rows = CUPS.flatMap((c) => {
      const v = LEVELS.flatMap(([n], i) => { const p = store.get(`${c.key}.${i}`); return p ? [`${n} ${p}位`] : []; });
      return v.length ? [`${c.name}　${v.join('　')}`] : [];
    });
    $('#gpbest').replaceChildren(...(rows.length ? ['グランプリ最高順位', ...rows] : []).map((t) => { const e = document.createElement('span'); e.textContent = t; return e; }));
  };
  /** コース選択の「レース開始」：グランプリなら第1戦から始める */
  const startRun = () => { gp = gpMode ? new GrandPrix(CUP_SIZE, RACERS.length) : null; if (gp) setCourse(cup * CUP_SIZE); toRace(); };
  const toRace = () => { store.set('course', COURSES[course].id); store.set('dog', RACERS[pick].id); store.set('level', String(level)); input.clear(); hud.reset(); newRace(pick); hud.note = gp ? `第${gp.round + 1}戦　${gp.standings().find((r) => r.index === pick)!.total}点` : ''; show('race'); (document.activeElement as HTMLElement)?.blur(); };
  const setPause = (on: boolean) => {
    if (state !== 'race' || race.karts[pick].finish) return;
    paused = on; $('#menu').hidden = !on; input.clear(); if (on) { sound.engine(0, false, false); $('#resume').focus(); } setTimeout(() => sound.suspend(paused), on ? 120 : 0);
  };
  const input = new Input(() => state === 'race' && !paused, () => setPause(!paused));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'race' && !paused) setPause(true); else sound.suspend(true); } else if (!paused) sound.suspend(false); });

  function burst(x: number, y: number, z: number, colors: string[], n: number, size: number, spread: number) { for (let i = 0; i < n; i++) fx.emit(x, y, z, colors[i % colors.length], size * (0.6 + Math.random() * 0.8), 0.4 + Math.random() * 0.4, spread, spread * 0.5); }

  function onEvent(e: RaceEvent) {
    const me = state === 'race' ? race?.karts[race.player] : undefined;
    if ('kart' in e) {
      const k = e.kart, mine = k === me;
      if (e.type === 'hit') { burst(k.x, k.y + 1, k.z, ['#ffc94a', '#fff3dc', '#6b432a'], 22, 0.5, 5); if (mine) shake = 0.7; }
      if (e.type === 'howl') { howlT = 0.7; howlRing.position.set(k.x, k.y + 0.6, k.z); if (me && !mine && me.slow > 0) hud.message('ひるんだ！'); }
      if (e.type === 'land' || e.type === 'wall') burst(k.x, k.y + 0.3, k.z, ['#e8cfa8'], 8, 0.5, 2.5);
      if (e.type === 'puddle') burst(k.x, k.y + 0.4, k.z, ['#c9f0fa', '#7fc4dc', '#ffffff'], 16, 0.4, 5);
      if (e.type === 'ice') burst(k.x, k.y + 0.3, k.z, ['#ffffff', '#bfe9ff'], 12, 0.3, 4);
      if (e.type === 'mochi') { burst(k.x, k.y + 0.5, k.z, ['#ffffff', '#ffd3da'], 12, 0.35, 4); track.mochis.forEach((q, i) => { if (Math.hypot(q.x - k.x, q.z - k.z) < MOCHI_R + 1) mochis[i].t = 0; }); if (mine && k.mochi > 1) hud.message(`${k.mochi}連もち！`); }
      if (e.type === 'glide') { burst(k.x, k.y, k.z, ['#ffffff', '#ffe9a8', '#bfe9ff'], 20, 0.45, 6); if (mine) hud.message(flights++ ? 'フライト！' : 'ドリフトで急降下'); }
      if (e.type === 'updraft') { burst(k.x, k.y, k.z, ['#8affc8', '#a8f4ff', '#d8a8ff'], 18, 0.35, 5); if (mine) hud.message('上昇気流！'); }
      if (e.type === 'ring') burst(k.x, k.y + 1, k.z, ['#ffd84d', '#ffffff', '#ffe9a8'], 22, 0.38, 6);
      if (e.type === 'swoop') { burst(k.x, k.y + 0.3, k.z, ['#ffffff', '#ffd84d', '#ff8a5a'], 24, 0.5, 7); if (mine) { hud.message('急降下ダッシュ！'); shake = Math.max(shake, 0.25); } }
      if (e.type === 'float') { burst(k.x, k.y + 0.4, k.z, ['#c8faff', '#ffffff'], 12, 0.3, 4); if (mine) hud.message('ふわふわ〜'); }
      if (e.type === 'comet') { burst(k.x, k.y + 0.8, k.z, ['#8af0ff', '#ffffff'], 18, 0.35, 5); if (mine) hud.message('彗星にのった！'); }
      if (e.type === 'swing') { burst(k.x, k.y + 0.6, k.z, ['#ffc46a', '#c86aff', '#5ff0e0'], 20, 0.38, 6); if (mine) hud.message('スイングバイ！'); }
      if (e.type === 'swallow') { burst(k.x, k.y + 1, k.z, ['#c86aff', '#2a1050', '#ffc46a'], 30, 0.5, 6); if (mine) { hud.message('すいこまれた！'); shake = Math.max(shake, 0.5); } }
      if (e.type === 'draft') { burst(k.x, k.y + 0.8, k.z, ['#ffffff', '#bfeaff'], 18, 0.35, 6); if (mine) hud.message('追い風！'); }
      if (e.type === 'tram') { burst(k.x, k.y + 1, k.z, ['#ffd23d', '#ffffff'], 10, 0.35, 4); if (mine) { hud.message('ゴツン！'); shake = Math.max(shake, 0.35); } }
      if (e.type === 'ticket') { burst(k.x, k.y + 1.2, k.z, ['#ffb03a', '#fff3dc'], 10, 0.3, 4); if (mine) hud.message('切符ゲット'); }
      if (e.type === 'pass') { burst(k.x, k.y + 1, k.z, ['#8affb0', '#ffffff', '#ffb03a'], 22, 0.38, 6); if (mine) hud.message('改札ダッシュ！'); }
      if (e.type === 'stopped') { burst(k.x, k.y + 1, k.z, ['#ff7a5a', '#ffffff'], 14, 0.4, 4); if (mine) { hud.message('切符がない！'); shake = Math.max(shake, 0.35); } }
      if (e.type === 'grind') { burst(k.x, k.y + 0.3, k.z, ['#ffe08a', '#ff8a3a'], 16, 0.3, 6); if (mine) hud.message(slid++ ? 'レール滑走！' : 'ドリフトでジャンプ'); }
      if (e.type === 'bubble') { burst(k.x, k.y + 1, k.z, ['#ffffff', '#c8f4ff', '#ffd0ec'], 14, 0.3, 4); if (mine) hud.message(floated++ ? 'ふわっ！' : 'ドリフトで降りる'); }
      if (e.type === 'pop') burst(k.x, k.y + 1, k.z, ['#ffffff', '#c8f4ff', '#ffd0ec'], 18, 0.32, 6);
      if (e.type === 'rip') { burst(k.x, k.y + 2, k.z, ['#fffaea', '#ffffff', '#c89a62'], 26, 0.55, 7); if (mine) { hud.message('ビリッ！'); shake = Math.max(shake, 0.2); } }
      if (e.type === 'food') { burst(k.x, k.y + 1.2, k.z, ['#ffffff', '#ffd23d'], 9, 0.3, 4); if (mine) hud.message(`あと ${['ごはん', '梅干し', 'のり'].filter((_, i) => !(k.food & (1 << i))).join('と')}`); }
      if (e.type === 'onigiri') { burst(k.x, k.y + 1.6, k.z, ['#ffffff', '#1f5a38', '#ffd23d', '#e4452f'], 30, 0.5, 7); if (mine) { hud.message('おにぎり完成！'); shake = Math.max(shake, 0.2); } }
      if (e.type === 'warp') {
        const a = track.at(k.proj.s - WARP, k.proj.d); burst(a.x, a.y + 2, a.z, ['#8ff4ff', '#ffffff', '#b48cff'], 18, 0.4, 5); burst(k.x, k.y + 1, k.z, ['#8ff4ff', '#ffffff', '#b48cff'], 22, 0.4, 6);
        // カメラも同じだけ先へ移す（道を横切って追いかけないように）
        if (mine) { hud.message('ワープ！'); const p = track.at(k.proj.s); camH += p.h - a.h; camPos.y += k.y - a.y; }
      }
      if (e.type === 'burn') { burst(k.x, k.y + 0.6, k.z, ['#ffe15a', '#ff8a1e', '#e03a12'], 26, 0.5, 6); if (mine) { hud.message('あちちち！'); shake = Math.max(shake, 0.3); } }
      if (e.type === 'sheep') { burst(k.x, k.y + 1, k.z, ['#fffaf0', '#f1e8da'], 20, 0.55, 4); if (mine) hud.message('もふっ！'); }
      if (e.type === 'flash') burst(k.x, k.y + 0.6, k.z, ['#ffe14d', '#ff5a3c', '#ffffff', '#6fd0ff'], 18, 0.35, 6);
      if (e.type === 'light') burst(k.x, k.y + 1.2, k.z, ['#e9ff8a', '#fffbe0'], 6, 0.25, 2);
      if (e.type === 'shine') burst(k.x, k.y + 1, k.z, ['#e9ff8a', '#fffbe0', '#8fe86a'], 24, 0.4, 6);
      if (e.type === 'whirl') burst(k.x, k.y + 0.4, k.z, ['#ffffff', '#bff4ff'], 12, 0.35, 4);
      if (e.type === 'vent') burst(k.x, k.y + 0.4, k.z, ['#6ff0dc', '#ffffff'], 14, 0.4, 5);
      if (e.type === 'trick') burst(k.x, k.y + 1, k.z, ['#ffc94a', '#ff8fa8', '#fff3dc'], 16, 0.35, 4);
      if (e.type === 'bag') burst(k.x, k.y + 1.2, k.z, ['#e8b96a', '#fff6e2', '#e4452f'], 12, 0.35, 4);
      if (me) {
        const dist = Math.hypot(k.x - me.x, k.z - me.z);
        if (mine || (dist < 32 && ['howl', 'hit', 'mud', 'ball', 'blocked'].includes(e.type))) sound.play(e);
        if (mine && e.type === 'wall') shake = Math.max(shake, 0.25);
        if (mine && e.type === 'lap') { hud.message(k.lapsDone === LAPS - 1 ? '最終周！' : `${k.lapsDone + 1}周目`); if (k.lapsDone === LAPS - 1) sound.music(true, true); }
        if (mine && e.type === 'finish') { hud.message('ゴール！'); sound.music(false); sound.engine(0, false, false); }
        if (mine && e.type === 'nori') hud.message(k.racer.noriTime ? '大好物！' : 'のりのり！');
        if (mine && e.type === 'shine') hud.message('ピカッと加速！');
        if (mine && e.type === 'wind') hud.message('横風！');
        if (mine && e.type === 'blocked') hud.message('防いだ！');
      }
    } else if (e.type === 'count') { if (me) { hud.message(e.n ? String(e.n) : 'ワン！'); sound.play(e); if (!e.n) sound.music(true); } }
    else { if (e.type === 'thunder') burst(e.x, e.y + 0.5, e.z, ['#ffe14d', '#ffffff', '#b59af0'], 14, 0.5, 7);
      if (e.type === 'splat') burst(e.x, e.y, e.z, ['#6b432a', '#4e2f1c'], 14, 0.45, 4); if (me && Math.hypot(e.x - me.x, e.z - me.z) < (e.type === 'alarm' ? 75 : 30)) sound.play(e); }
  }

  // ── 選択画面 ──
  const mark = (box: string, i: number) => [...$(box).children].forEach((c, j) => { c.setAttribute('aria-checked', String(i === j)); });
  const choose = (i: number) => {
    pick = i; const r = RACERS[i]; mark('#cards', i); $('#breed').textContent = r.breed; $('#name').textContent = r.name; $('#line').textContent = r.line;
    $('#stats').innerHTML = ([['最高速', r.speed], ['加速', r.accel], ['曲がり', r.handling], ['重さ', r.weight]] as [string, number][])
      .map(([n, v]) => `<dt>${n}</dt><dd aria-label="${v}/5">${[1, 2, 3, 4, 5].map((q) => `<i class="${q <= v ? 'on' : ''}"></i>`).join('')}</dd>`).join('');
    stageModels.forEach((m, j) => (m.root.visible = i === j));
  };
  RACERS.forEach((r, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.append(faces[i].cloneNode() as Node, r.name); b.onclick = () => { choose(i); sound.bark(1.35 - r.weight * 0.13); }; $('#cards').append(b); });
  LEVELS.forEach(([n], i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.textContent = n; b.onclick = () => { level = i; mark('#level', i); sound.click(); }; $('#level').append(b); });
  COURSES.forEach((c, i) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'), d = document.createElement('div'), n = document.createElement('b'), t = document.createElement('span'), r = document.createElement('i');
    b.setAttribute('role', 'radio'); cv.width = cv.height = 160; drawMap(cv.getContext('2d')!, tracks[i], 160, 9); n.textContent = c.name; t.textContent = c.line; d.append(n, t, r); b.append(cv, d);
    b.onclick = () => { if (i !== course) { setCourse(i); mark('#courses', i); } sound.click(); }; $('#courses').append(b);
  });
  CUPS.forEach((c, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.textContent = c.name; b.onclick = () => { if (i !== cup) openCourse(i * CUP_SIZE); sound.click(); }; $('#cups').append(b); });
  const openCourse = (i: number) => {
    cup = Math.floor(i / CUP_SIZE); mark('#cups', cup); [...$('#courses').children].forEach((e, j) => { (e as HTMLElement).hidden = Math.floor(j / CUP_SIZE) !== cup; });
    setCourse(i); mark('#courses', i);
    document.querySelectorAll('#courses i').forEach((e, j) => { const v = Number(store.get(bestKey(j)) ?? 0); e.textContent = v ? `ベストラップ ${fmt(v)}` : 'まだ記録なし'; });
    $('#chead').textContent = gpMode ? '3コース連続勝負' : 'どこを走る？'; $('#go').textContent = gpMode ? '第1戦へ' : 'レース開始';
    show('course');
  };
  choose(pick); mark('#level', level);
  // 選択画面と表彰式は同じ犬のモデルを使い回す
  const toSelect = () => { gp = null; podium.clear(); for (const m of stageModels) stage.add(m.root); choose(pick); show('select'); };
  const toTitle = () => { gp = null; if (race.player >= 0) newRace(-1); show('title'); };
  const click = (id: string, f: () => void) => $(id).addEventListener('click', () => { sound.unlock(); sound.click(); f(); });
  click('#start', () => { gpMode = false; toSelect(); }); click('#gp', () => { gpMode = true; toSelect(); }); click('#race', () => openCourse(gpMode ? cup * CUP_SIZE : course)); click('#go', startRun); click('#back', toSelect); click('#home', toTitle); click('#tquit', toTitle); click('#next', () => openCourse((course + 1) % COURSES.length)); click('#pause', () => setPause(true)); click('#resume', () => setPause(false));
  click('#retry', toRace); click('#again', () => { if (gp) standings(); else toRace(); });
  for (const id of ['#quit', '#change']) click(id, () => { sound.suspend(false); newRace(-1); if (gp) toTitle(); else toSelect(); });
  click('#tnext', () => { if (gp && !gp.finished) { setCourse(cup * CUP_SIZE + gp.round); toRace(); } else startRun(); });
  const muteLabel = () => { $('#mute').textContent = sound.muted ? '音を出す' : '音を消す'; };
  sound.muted = store.get('mute') === '1'; muteLabel();
  click('#mute', () => { sound.setMuted(!sound.muted); store.set('mute', sound.muted ? '1' : '0'); muteLabel(); });

  function results() {
    const me = race.karts[race.player];
    $('#rtitle').textContent = me.place === 1 ? (gp ? '1位でゴール！' : '優勝！') : `${me.place}位でゴール`;
    const best = Number(store.get(bestKey(course)) ?? 0), rec = !best || me.bestLap < best; if (rec) store.set(bestKey(course), String(me.bestLap));
    $('#rsub').textContent = `ベストラップ ${fmt(me.bestLap)}${rec ? '（新記録）' : `　自己記録 ${fmt(best)}`}`;
    $('#again').textContent = gp ? '総合順位へ' : 'もう一度走る'; $('#next').hidden = $('#change').hidden = !!gp;
    show('result'); listed = -1; list(); $('#again').focus({ preventScroll: true });
  }
  /** レースの着順を確定させて得点を加え、総合順位を出す。最終戦のあとは表彰式 */
  function standings() {
    if (!gp || state !== 'result') return;
    race.settle(); gp.add(race.order.map((k) => k.index));
    const rows = gp.standings(), mine = rows.findIndex((r) => r.index === pick), end = gp.finished;
    $('#thead').textContent = !end ? '総合順位' : mine === 0 ? '総合優勝！' : mine < 3 ? `総合${mine + 1}位で表彰台！` : `総合${mine + 1}位`;
    const ahead = rows[mine === 0 ? 1 : 0], gap = Math.abs(rows[mine].total - ahead.total);
    $('#tsub').textContent = end ? `${CUPS[cup].name}　優勝は${RACERS[rows[0].index].name}　難易度 ${LEVELS[level][0]}`
      : `次は第${gp.round + 1}戦　${COURSES[cup * CUP_SIZE + gp.round].name}（${gap === 0 ? '首位と同点' : mine === 0 ? `2位と${gap}点差` : `首位まで${gap}点`}）`.replace('首位と同点', mine === 0 ? '2位と同点' : '首位と同点');
    $('#tlist').replaceChildren(...rows.map((r, i) => {
      const li = document.createElement('li'), b = document.createElement('b'), n = document.createElement('span'), g = document.createElement('em'), t = document.createElement('strong');
      if (r.index === pick) li.className = 'me'; b.textContent = String(i + 1); n.textContent = RACERS[r.index].name; g.textContent = end ? r.places.map((p) => `${p}位`).join(' ') : `+${r.gained}`; t.textContent = `${r.total}点`;
      li.append(b, faces[r.index].cloneNode(), n, g, t); return li;
    }));
    $('#tnext').textContent = end ? 'もう一度挑戦' : `第${gp.round + 1}戦へ`; $('#tquit').textContent = end ? 'タイトルへ' : 'やめる';
    if (end) {
      const best = Number(store.get(gpKey()) ?? 0); if (!best || mine + 1 < best) store.set(gpKey(), String(mine + 1));
      podium.set(rows.map((r) => stageModels[r.index]), mine); show('podium'); sound.fanfare();
    } else show('table');
    $('#tnext').focus({ preventScroll: true }); $('#table .panel').scrollTop = 0;
  }
  function list() {
    const done = race.karts.filter((k) => k.finish).length; if (done === listed) return; listed = done;
    $('#rlist').replaceChildren(...race.order.map((k, i) => {
      const li = document.createElement('li'); if (k.index === race.player) li.className = 'me';
      const b = document.createElement('b'), n = document.createElement('span'), t = document.createElement('span'); b.textContent = String(i + 1); n.textContent = k.racer.name; t.textContent = k.finish ? fmt(k.finish) : '走行中';
      li.append(b, faces[k.index].cloneNode(), n, t); return li;
    }));
  }

  // ── 描画への反映 ──
  function sync(k: Kart, m: KartModel, dt: number) {
    const spin = k.spin > 0 ? (1.15 - k.spin) / 1.15 * Math.PI * 4 : 0;
    m.root.position.set(k.x, k.y, k.z);
    // 坂に合わせた傾き
    const a = track.at(k.proj.s + 1.5), b = track.at(k.proj.s - 1.5), dir = Math.cos(angleDiff(k.h, k.proj.tx || k.proj.tz ? Math.atan2(k.proj.tx, k.proj.tz) : 0));
    const ramp = track.rampHeight(k.proj.s, k.proj.d) > 0 ? 0.22 : 0;
    const pitch = k.grounded ? -Math.atan2(a.y - b.y, 3) * dir - ramp : THREE.MathUtils.clamp(-k.vy * 0.035, -0.3, k.diving ? 0.5 : 0.3);
    m.root.rotation.order = 'YXZ'; m.root.rotation.y = k.h - k.slip * 1.6 + spin; m.root.rotation.x += (pitch - m.root.rotation.x) * Math.min(1, dt * 12);
    const bank = k.glide ? k.steer * 0.38 : k.steer * 0.05 + k.drift * 0.07; m.tilt.rotation.z += (bank - m.tilt.rotation.z) * Math.min(1, dt * (k.glide ? 6 : 30));
    // ふろしきグライダー：開閉と、急降下ですぼむ動き
    const open = !k.glide ? 0 : k.diving ? 0.55 : 1, w = m.glider.scale.x + (open - m.glider.scale.x) * Math.min(1, dt * 9); m.glider.visible = w > 0.06; m.glider.scale.set(Math.max(0.01, w), Math.max(0.01, w), Math.max(0.01, 0.4 + w * 0.6)); m.glider.rotation.x = Math.sin(time * 7 + k.index) * 0.03;
    if (k.glide && w > 0.5 && Math.random() < dt * 40) for (const x of [-3, 3]) fx.emit(k.x - Math.cos(k.h) * x - Math.sin(k.h), k.y + 3, k.z + Math.sin(k.h) * x - Math.cos(k.h), k.diving ? '#ffd84d' : '#ffffff', 0.2, 0.4, 0.2, 0);
    m.tilt.position.y = Math.sin(time * 34 + k.index) * 0.012 * Math.min(1, k.speed / 8);
    if (k.tricked) m.tilt.rotation.y += dt * 11; else m.tilt.rotation.y = 0;
    m.head.rotation.set(Math.sin(time * 9 + k.index) * 0.03, -k.steer * 0.4 - k.drift * 0.2, Math.sin(time * 5 + k.index * 2) * 0.05 + k.steer * 0.12);
    for (const w of m.wheels) w.rotation.x += k.speed * dt / 0.34; for (const f of m.front) f.rotation.y = -k.steer * 0.42;
    m.shield.visible = k.shield > 0 && (k.shield > 2 || Math.sin(time * 18) > -0.3); m.shield.rotation.y = time;
    m.nori.visible = k.nori > 0 && (k.nori > 1.2 || Math.sin(time * 20) > 0);
    if (k.nori > 0 && Math.random() < dt * 16) fx.emit(k.x, k.y + 1.7, k.z, Math.random() < 0.7 ? '#2f6b45' : '#ffe3a3', 0.2, 0.6, 1.6, 0.8);
    m.flame.visible = k.boost > 0; m.flame.scale.set(1, 1, 0.8 + Math.random() * 0.4);
    const squash = k.slow > 0 ? 0.86 : 1; m.root.scale.y += (squash - m.root.scale.y) * Math.min(1, dt * 10);
    // 煙：溜めの段階で色が変わる
    if (k.grounded && (k.drift || (k.offroad && k.speed > 9)) && Math.random() < dt * 60) for (const x of [-0.8, 0.8]) {
      const c = !k.drift ? '#c9a066' : ['#f4e6d4', '#ffc94a', '#ff7fa2', '#e4452f'][k.tier];
      const rx = -Math.cos(m.root.rotation.y), rz = Math.sin(m.root.rotation.y), f = m.root.rotation.y;
      fx.emit(k.x + rx * x - Math.sin(f) * 1.1, k.y + 0.25, k.z + rz * x - Math.cos(f) * 1.1, c, 0.35 + k.tier * 0.1, 0.45, 1.1 + k.tier * 0.4, 0.7);
    }
  }

  let vw = innerWidth, vh = innerHeight;
  const resize = () => {
    const w = vw = renderer.domElement.clientWidth || innerWidth, h = vh = renderer.domElement.clientHeight || innerHeight, pr = Math.min(devicePixelRatio, 2) * quality; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; fx.setHeight(h * pr * 0.85);
  };
  // 重い端末では解像度を自動で下げる
  let quality = 1, slowT = 0;
  new ResizeObserver(() => { resize(); if (world) render(); }).observe(renderer.domElement); resize();

  function step(dt: number) {
    time += dt;
    if (state === 'select') return;
    if (state === 'podium') { podium.update(dt); return; }
    // 物理は細かく分けて計算し、低フレームレートでも挙動を保つ
    const c = input.read(state === 'race' && race.running), steps = Math.max(1, Math.ceil(dt * 60 - 0.01));
    for (let i = 0; i < steps; i++) { race.update(dt / steps, c); c.item = false; }
    race.karts.forEach((k, i) => sync(k, models[i], dt));
    race.bags.forEach((b, i) => { const m = bagMeshes[i]; m.visible = b.off <= 0; m.rotation.y = time * 1.6 + i; m.position.y = b.y + 1.3 + Math.sin(time * 3 + i) * 0.14; });
    track.rocks.forEach((r, i) => { const m = rockMeshes[i], d = track.rockD(r, race.time), p = track.at(r.s, d); m.position.set(p.x, p.y + ROCK_R * 0.92, p.z); m.rotation.z = d / ROCK_R; });
    track.gates.forEach((g, i) => { const p = track.at(g.s, track.doorD(g, race.time)); doorMeshes[i].position.set(p.x, p.y, p.z); });
    track.bolts.forEach((q, i) => {
      const left = track.boltIn(q, race.time), { mark, bolt } = bolts[i], warn = left < BOLT_WARN; mark.visible = warn; mark.scale.setScalar(Math.max(0.05, 1 - left / BOLT_WARN));
      bolt.visible = q.period - left < 0.22 && race.time > 0.3; bolt.scale.x = Math.sin(time * 70) > 0 ? 1 : -1;
    });
    mochis.forEach((m) => { m.t += dt; const q = Math.exp(-m.t * 3.2) * Math.cos(m.t * 17) * 0.55 + Math.sin(time * 2.4) * 0.03; m.mochi.scale.set(1 + q * 0.35, 1 - q, 1 + q * 0.35); });
    track.herds.forEach((h, i) => sheep[i].forEach((m, j) => {
      const q = track.sheepAt(h, j, race.time), p = track.at(q.s, q.d), a = Math.abs(Math.sin(race.time * 5 + j * 1.3)); m.visible = Math.abs(q.d) < 18.4;
      m.position.set(p.x, p.y + a * 0.22 - Math.max(0, Math.abs(q.d) - WALL_D) * 0.1, p.z); m.rotation.set(0, p.h - h.dir * Math.PI / 2, Math.sin(race.time * 5 + j * 1.3) * 0.06);
    }));
    track.flashes.forEach((f, i) => { const { side, left } = track.flashAt(f, race.time); boards[i].forEach((m, j) => { m.material = boardMat[(j ? 1 : -1) === side && (left > 0.4 || Math.sin(time * 45) > 0) ? 1 : 0]; }); });
    track.rails.forEach((r, i) => {
      const q = track.trainAt(r, race.time), p = track.at(r.s), on = Math.floor(q.since / 0.42) % 2;
      trains[i].cars.forEach((m, j) => { const d = q.cars[j]; m.visible = Math.abs(d) < TUNNEL_D + 2; m.position.set(p.x - p.tz * d, p.y + 0.1, p.z + p.tx * d); m.rotation.y = p.h - r.dir * Math.PI / 2; });
      for (const s of trains[i].posts) { s.lamps.forEach((l, j) => { l.material = q.ring && on === j ? LAMP_ON : LAMP_OFF; }); const want = q.ring ? 0 : 1.35, sgn = s.bar.userData.s as number; s.bar.rotation.z += (want * sgn - s.bar.rotation.z) * Math.min(1, dt * 5); }
    });
    track.mirrors.forEach((m, i) => { const p = track.at(m.s, track.mirrorD(m, race.time)), { root, glass } = mirrors[i]; root.position.set(p.x, p.y + 0.15 + Math.sin(time * 2 + i) * 0.12, p.z); root.rotation.y = p.h; glass.rotation.z = -time * 2.2; });
    track.lavas.forEach((l, i) => { const q = track.lavaR(l, race.time), { pool } = lavas[i]; pool.scale.set(q, 1, q); pool.rotation.y = time * 0.25 + i; if (Math.random() < dt * 1.5 && state === 'race') { const a = Math.random() * 6.3, o = Math.random() * q; burst(l.x + Math.cos(a) * o, l.y + 0.2, l.z + Math.sin(a) * o, ['#ffb02e', '#ff5a1a'], 3, 0.3, 3); } });
    track.comets.forEach((c, i) => {
      const { root, tail } = comets[i], o = track.cometAt(c, race.time), p = track.at(o.s, o.d), o2 = track.cometAt(c, race.time, 8), q = track.at(o2.s, o2.d), g = tail.geometry.attributes.position, b = tail.userData.base as THREE.BufferAttribute;
      root.position.set(p.x, p.y + 2.2, p.z); root.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
      // 乗れる帯は、しっぽの通った道に沿って曲げる
      for (let j = 0; j < g.count; j++) { const back = -b.getZ(j), u = track.cometAt(c, race.time, back), v = track.at(u.s, u.d + b.getX(j)); g.setXYZ(j, v.x, v.y + 0.12, v.z); } g.needsUpdate = true;
      const e = track.cometAt(c, race.time, Math.random() * TAIL), w = track.at(e.s, e.d); if (state === 'race' && Math.random() < dt * 30) fx.emit(w.x, w.y + 1.5, w.z, Math.random() < 0.5 ? '#ffffff' : '#8af0ff', 0.28, 0.6, 1.4, 0.6);
    });
    track.trams.forEach((c, i) => {
      const s = track.tramAt(c, race.time), a = track.at(s + 4.4, c.d), z = track.at(s - 4.4, c.d), { root, wind } = trams[i];
      root.position.set((a.x + z.x) / 2, (a.y + z.y) / 2 + 0.08, (a.z + z.z) / 2); root.rotation.order = 'YXZ'; root.rotation.set(-Math.atan2(a.y - z.y, 8.8), Math.atan2(a.x - z.x, a.z - z.z), Math.sin(time * 5 + i) * 0.012);
      wind.forEach((m, j) => { const q = (time * 1.1 + j * 0.37) % 1; m.position.set(Math.sin(j * 2.4) * 1.9, 0.7 + (j % 4) * 0.8, -TRAM_L - (1 - q) * DRAFT * 0.92); (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(q * Math.PI) * 0.7; });
    });
    race.tickets.forEach((q, i) => { const m = tickets[i]; m.visible = q.off <= 0; m.position.y = q.y + 1.35 + Math.sin(time * 3 + i) * 0.16; m.rotation.y = time * 2.2 + i; });
    track.bubbles.forEach((q, i) => { const p = track.at(q.s, track.bubbleD(q, race.time)), m = bubbles[i], on = race.bubbles[i]; m.visible = on < 0.5; m.position.set(p.x, p.y + 2.5 + Math.sin(time * 2 + i) * 0.25, p.z); const w = Math.sin(time * 5 + i) * 0.04; m.scale.set(1 + w, 1 - w, 1 + w).multiplyScalar(1 - on * 2 + 0.001); });
    race.karts.forEach((k, i) => {
      const m = inBubble[i], w = Math.sin(time * 9 + i) * 0.05; m.visible = k.bubble > 0 && models[i].root.visible; m.position.set(k.x, k.y + 1.3, k.z); m.scale.set(1 + w, 1 - w, 1 + w).multiplyScalar(k.bubble < 0.35 && Math.sin(time * 50) > 0 ? 1.08 : 1);
      gathered[i].forEach((q, j) => { q.visible = !!(k.food & (1 << j)) && models[i].root.visible; const x = (j - 1) * 1; q.position.set(k.x - Math.cos(k.h) * x, k.y + 3.75 + Math.sin(time * 4 + j) * 0.08, k.z + Math.sin(k.h) * x); q.rotation.y = k.h + Math.sin(time * 2 + j) * 0.3; });
    });
    track.screens.forEach((_, i) => screens[i].panes.forEach(({ full, torn }, j) => { const left = race.panes[i][j]; torn.visible = left > 0; full.visible = left < 0.35; full.scale.y = Math.max(0.02, 1 - left / 0.35); }));
    track.foods.forEach((q, i) => { const m = foods[i]; m.visible = race.foods[i] <= 0; m.position.y = q.y + 1.5 + Math.sin(time * 3 + i) * 0.16; m.rotation.y = time * 1.8 + i; });
    track.wickets.forEach((w, i) => {
      const me = race.karts[Math.max(0, race.player)], { flaps, lamps } = wickets[i];
      flaps.forEach((pair, j) => {
        const lane = (d: number) => POSTS.filter((v) => d > v).length === j, open = race.karts.some((k) => { const off = track.wrapS(k.proj.s - w + 20) - 20; return lane(k.proj.d) && (off > -13 && off < 0 ? k.ticket : off >= 0 && off < 5); });
        for (const [n, m] of pair.entries()) m.rotation.y += ((open ? (n ? 1.5 : -1.5) : 0) - m.rotation.y) * Math.min(1, dt * 16);
        lamps[j].material = me.ticket ? WICKET_ON : WICKET_OFF;
      });
    });
    if (state === 'race') for (const k of race.karts) if (k.rail) for (const x of [-0.75, 0.75]) if (Math.random() < dt * 40) fx.emit(k.x - Math.cos(k.h) * x - Math.sin(k.h) * 0.9, k.y + 0.1, k.z + Math.sin(k.h) * x - Math.cos(k.h) * 0.9, Math.random() < 0.5 ? '#ffe08a' : '#ff8a3a', 0.22, 0.4, 3, 2.6);
    race.karts.forEach((k, i) => { const m = held[i]; m.visible = k.ticket && models[i].root.visible; m.position.set(k.x, k.y + 3.1 + Math.sin(time * 4 + i) * 0.08, k.z); m.rotation.y = time * 2.5; });
    track.drones.forEach((q, i) => { const d = track.droneD(q, race.time), p = track.at(q.s, d), { root, rotors } = drones[i]; root.position.set(p.x, p.y + q.h + Math.sin(time * 3 + i) * 0.25, p.z); root.rotation.set(0, p.h, (track.droneD(q, race.time + 0.1) - d) * 0.3); rotors.forEach((m, j) => { m.rotation.y = time * 38 * (j % 2 ? 1 : -1); }); });
    for (const k of race.karts) if (k.burn > 0) burst(k.x - Math.sin(k.h) * 1.5, k.y + 1.1, k.z - Math.cos(k.h) * 1.5, ['#ffe15a', '#ff8a1e', '#e03a12'], 2, 0.42, 1.6);
    let fly = 0;
    const putFly = (x: number, y: number, z: number, s: number) => { if (fly > 63) return; flies.setMatrixAt(fly, flyM.makeScale(s, s, s).setPosition(x, y, z)); glows.setMatrixAt(fly++, flyM.makeScale(s * 2.5, s * 2.5, s * 2.5).setPosition(x, y, z)); };
    race.orbs.forEach((o, i) => { if (o.off <= 0) putFly(o.x + Math.sin(time * 1.7 + i) * 0.25, o.y + 1.15 + Math.sin(time * 2.3 + i * 2) * 0.25, o.z + Math.cos(time * 1.4 + i) * 0.25, 0.26 + Math.sin(time * 5 + i) * 0.04); });
    if (state === 'race') { const k = race.karts[race.player]; for (let i = 0; i < k.lights; i++) { const a = time * 3 + i / LIGHTS * Math.PI * 2; putFly(k.x + Math.cos(a) * 1.7, k.y + 1.5 + Math.sin(a * 2) * 0.2, k.z + Math.sin(a) * 1.7, 0.17); } }
    for (const m of [flies, glows]) { m.count = fly; m.instanceMatrix.needsUpdate = true; }
    const live = new Set(race.shots.map((s) => s.id));
    for (const [id, m] of shotMeshes) if (!live.has(id)) { actors.remove(m); shotMeshes.delete(id); }
    for (const s of race.shots) { let m = shotMeshes.get(s.id); if (!m) { m = shotProto[s.kind].clone(); actors.add(m); shotMeshes.set(s.id, m); } m.position.set(s.x, s.y, s.z); m.rotation.x += dt * 14; }
    if (howlT > 0) { howlT -= dt; const q = 1 - howlT / 0.7; howlRing.visible = howlT > 0; howlRing.scale.setScalar(1 + q * HOWL_RADIUS); (howlRing.material as THREE.MeshBasicMaterial).opacity = 1 - q; }
    world.update(time); fx.update(dt); cameraStep(dt);
    // レース以外では、カメラのすぐ前をふさぐ犬を隠す
    race.karts.forEach((k, i) => { models[i].root.visible = state === 'race' || i === Math.max(0, race.player) || Math.hypot(k.x - camera.position.x, k.z - camera.position.z) > 6; });
    // 並んで飛ぶ犬は、手前で視界をふさぐ間だけ隠す
    const me = race.karts[Math.max(0, race.player)];
    if (state === 'race' && me.glide) race.karts.forEach((k, i) => { if (k === me || !k.glide) return; const q = Math.hypot(k.x - camera.position.x, k.y + 2 - camera.position.y, k.z - camera.position.z); if (q < 9.5) models[i].glider.visible = false; if (q < 6) models[i].root.visible = false; });
    if (state === 'race') {
      const me = race.karts[race.player]; hud.update(race, LAPS);
      sound.engine(me.speed, !me.finish, me.boost > 0); $('#flash').style.opacity = me.boost > 0 ? '1' : '0';
      if (me.finish && (finishT += dt) > 2.6) results();
    } else { $('#flash').style.opacity = '0'; if (state === 'result') list(); }
  }

  function cameraStep(dt: number) {
    if (state === 'course') {
      // コースの上空をなめるように飛ぶ
      flyS += dt * 24; const p = track.at(flyS, Math.sin(time * 0.3) * 5), q = track.at(flyS + 34);
      camPos.set(p.x, p.y + 11, p.z); look.set(q.x, q.y + (camera.aspect > 1 ? -4 : -8), q.z);
      camera.position.copy(camPos); camera.fov = 66; camera.updateProjectionMatrix(); camera.lookAt(look);
      world.sun.target.position.set(q.x, q.y, q.z); world.sun.position.copy(world.sun.target.position).add(world.light); return;
    }
    const k = race.karts[Math.max(0, race.player)], wide = camera.aspect < 0.8 ? 1.25 : 1;
    let fov = 62;
    if (state === 'race' && !k.finish) {
      camH += angleDiff(k.h, camH) * Math.min(1, dt * 6.5);
      const d = (k.glide ? 9 : 7.4) * wide, ty = k.y + (k.glide ? 5.9 : 3.7) * wide; camD += (d - camD) * Math.min(1, dt * 4);
      camPos.set(k.x - Math.sin(camH) * camD, camPos.y + (ty - camPos.y) * Math.min(1, dt * 9), k.z - Math.cos(camH) * camD);
      look.set(k.x + Math.sin(camH) * 7, camPos.y - (k.glide ? 3.4 : 1.9) * wide, k.z + Math.cos(camH) * 7);
      if (k.glide) fov = 68; if (k.boost > 0) fov = 73;
    } else {
      // タイトルと結果では犬の正面から
      const a = k.h + (state === 'title' ? -0.55 + Math.sin(time * 0.25) * 0.35 : 0.5 + Math.sin(time * 0.4) * 0.3), d = (state === 'title' ? 7.8 : 6.4) * wide;
      const q = Math.min(1, dt * 5), side = state === 'title' ? -1.7 : state === 'result' || state === 'table' ? 1.7 : 0, s = camera.aspect > 1 ? side : 0;
      const px = k.x + Math.sin(a) * d, pz = k.z + Math.cos(a) * d;
      camPos.x += (px - camPos.x) * q; camPos.z += (pz - camPos.z) * q; camPos.y += (k.y + 2.1 - camPos.y) * q;
      camPos.x += Math.sin(k.h) * k.speed * dt * (1 - q); camPos.z += Math.cos(k.h) * k.speed * dt * (1 - q);
      // 縦画面のタイトルでは、題字の上に犬が見えるよう下を向く
      look.set(k.x + Math.cos(a) * s, k.y + (state === 'title' && camera.aspect < 0.8 ? -1.3 : 1.6), k.z - Math.sin(a) * s); fov = 55;
    }
    shake = Math.max(0, shake - dt * 1.4);
    camera.position.copy(camPos).add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); camera.lookAt(look);
    world.sun.target.position.set(k.x, k.y, k.z); world.sun.position.set(k.x + world.light.x, k.y + world.light.y, k.z + world.light.z);
  }

  const stageCam = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  function render() {
    if (state === 'podium') { podium.render(renderer, vw, vh, renderer.domElement.height); return; }
    if (state !== 'select') { renderer.render(world.scene, camera); return; }
    const m = stageModels[pick]; m.root.rotation.y = 0.5 + Math.sin(time * 0.7) * 0.75; m.head.rotation.z = Math.sin(time * 2.2) * 0.12; m.head.rotation.x = Math.sin(time * 1.3) * 0.06;
    stageCam.aspect = vw / vh; const port = stageCam.aspect < 0.8;
    stageCam.position.set(0, 2.4, port ? 17 : 10.5); stageCam.lookAt(0, 1.4, 0);
    const w = vw, h = vh; stageCam.setViewOffset(w, h, port ? -w * 0.17 : -w * 0.13, h * (port ? 0.135 : 0.17), w, h); stageCam.updateProjectionMatrix(); renderer.render(stage, stageCam);
  }

  setCourse(course); show('title');
  // 商店街を出たあたりからデモを始める
  for (let i = 0; i < 240; i++) race!.update(1 / 60, input.read(false));
  let last = performance.now();
  const frame = (now: number) => {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
    if (!paused && dt > 0) { step(dt); render(); }
    slowT = raw > 0.026 && raw < 0.5 && !paused ? slowT + raw : Math.max(0, slowT - raw * 2);
    if (slowT > 2.5 && quality > 0.5) { quality -= 0.17; slowT = 0; resize(); render(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  if (import.meta.env.DEV) Object.assign(window, { game: { shot(p: number[], t: number[]) { camera.position.set(p[0], p[1], p[2]); camera.lookAt(t[0], t[1], t[2]); renderer.render(world.scene, camera); }, get scene() { return world.scene; }, get race() { return race; }, get info() { return renderer.info.render; }, setCourse, get gp() { return gp; }, step, render, results, get state() { return state; } } });
}

boot().catch((e) => {
  console.error(e);
  const p = document.createElement('p'); p.style.cssText = 'position:fixed;inset:auto 16px 16px;background:#fff3dc;padding:16px;border-radius:12px;z-index:9';
  p.textContent = '3D表示を開始できませんでした。別のブラウザか、WebGLを有効にした環境で開いてください。'; document.body.append(p);
});
