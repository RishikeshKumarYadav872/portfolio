// 30 pages of notes. In the hero they lie on a table and answer questions.
// Scrolling stands the same 30 pages up in a row: 29 right answers, one that fell over.
{
// Phones get smaller shadows, simpler shading and no idle movement, so the page stays quick
const lite = innerWidth <= 820 || matchMedia('(pointer:coarse)').matches;
const el = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const QA = [
  { q: 'What is thrashing?', page: 14, best: [2, 7, 9, 14, 16, 21, 23, 28], quote: 'A system is thrashing when it spends more time moving pages than running programs.' },
  { q: 'What causes a deadlock?', page: 9, best: [1, 4, 9, 12, 17, 20, 22, 27], quote: 'In a deadlock, each process waits for a resource that another one holds.' },
  { q: 'Who won the World Cup?', page: -1, best: [0, 5, 8, 13, 15, 19, 24, 26] },
];
const say = (text, quote) => { const o = el('said'); o.textContent = text; if (quote) { const q = document.createElement('q'); q.textContent = quote; o.append(' ', q); } };
const answer = a => a.page < 0 ? say('The notes don’t answer this, so ExamSaathi says so and makes nothing up.') : say(`Answer on page ${a.page + 1}:`, a.quote);
const press = k => QA.forEach((_, i) => el('ask' + i).setAttribute('aria-pressed', i === k));
QA.forEach((a, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'ask' + i; b.textContent = a.q; b.onclick = () => ask(i); el('asks').append(b); });
let ask = k => { press(k); answer(QA[k]); };
press(0);

let gl = null;
try { gl = new THREE.WebGLRenderer({ canvas: el('stage'), antialias: true, alpha: true }); } catch { el('stage').remove(); }
if (gl) {
  gl.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 1.75));
  gl.outputEncoding = THREE.sRGBEncoding;
  gl.shadowMap.enabled = true; gl.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 200);
  scene.add(new THREE.HemisphereLight(0xffeed2, 0x140f09, .3));
  const sun = new THREE.SpotLight(0xfff0d6, .98, 0, .5, .7, 0);
  sun.position.set(-9, 17, 5); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.camera.near = 5; sun.shadow.camera.far = 45;
  scene.add(sun, sun.target);

  // One sheet of notes, drawn as a title and lines of text
  const sheet = (seed, hit) => {
    const c = document.createElement('canvas'); const z = lite ? .5 : 1; c.width = 384 * z; c.height = 486 * z; const x = c.getContext('2d'); x.scale(z, z);
    let s = seed * 7919 + 13; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    x.fillStyle = '#f1e8d5'; x.fillRect(0, 0, 384, 486);
    x.fillStyle = '#4a4133'; x.fillRect(38, 40, 130 + rnd() * 110, 17);
    for (let i = 0; i < 13; i++) {
      const y = 88 + i * 27, w = i % 5 === 4 ? 120 + rnd() * 90 : 270 + rnd() * 38;
      if (hit && (i === 5 || i === 6)) { x.fillStyle = '#ffd22e'; x.fillRect(30, y - 9, i === 5 ? 324 : 220, 27); x.fillStyle = '#2b2418'; x.fillRect(38, y, i === 5 ? 306 : 204, 9); continue; }
      if (seed % 3 === 1 && i > 7 && i < 12) { if (i === 8) { x.strokeStyle = '#a89c86'; x.lineWidth = 4; x.strokeRect(40, y - 2, 304, 92); x.beginPath(); x.moveTo(60, y + 74); x.lineTo(140, y + 40); x.lineTo(215, y + 56); x.lineTo(320, y + 14); x.stroke(); } continue; }
      x.fillStyle = '#a89c86'; x.fillRect(38, y, w, 8);
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = lite ? 4 : 8; return t;
  };
  const paper = o => lite ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ roughness: .82, ...o });
  const mat = (o, dim) => paper({ ...o, color: new THREE.Color(o.color || 0xffffff).multiplyScalar(dim) });
  const kinds = [1, 2, 3, 4, 5, 6].map(n => sheet(n));
  const hit = sheet(2, true), W = 1.5, H = 1.9, box = new THREE.BoxGeometry(W, .075, H);
  // Draw each page in 2 parts, the five plain faces and the printed one, instead of 6
  { const f = [...box.index.array], face = n => f.slice(n * 6, n * 6 + 6); box.setIndex([0, 1, 3, 4, 5, 2].flatMap(face)); box.clearGroups(); box.addGroup(0, 30, 0); box.addGroup(30, 6, 1); }
  const make = (map, dim, color) => { const side = mat({ color: color || 0xe2d6bf }, dim), top = mat({ map, color }, dim); return [side, top]; };
  const set = dim => ({ page: kinds.map(k => make(k, dim)), hit: make(hit, dim), miss: make(kinds[2], dim, 0x7a6c57) });
  const real = set(1), mirror = set(.4);
  const pages = [...Array(30).keys()].map(i => {
    const m = new THREE.Mesh(box, real.page[i % 6]), r = new THREE.Mesh(box, mirror.page[i % 6]);
    m.castShadow = m.receiveShadow = true; m.userData.i = i; scene.add(m);
    const under = new THREE.Group(); under.scale.y = -1; under.add(r); scene.add(under);
    return { m, r, y: 0, show: 0, toY: 0, toShow: 0 };
  });
  const glow = document.createElement('canvas'); glow.width = glow.height = 256;
  { const x = glow.getContext('2d'), g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#d8d8d8'); g.addColorStop(.5, '#a8a8a8'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), new (lite ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ color: 0x150f0a, transparent: true, alphaMap: new THREE.CanvasTexture(glow) }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const flatQ = new THREE.Quaternion(), standQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, .82, 0, 'YXZ')), fellQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .5, 0));
  const upQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), faceQ = new THREE.Quaternion(), fallQ = new THREE.Quaternion();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3(), look = new THREE.Vector3();
  const clamp = v => Math.min(1, Math.max(0, v)), ease = v => v * v * (3 - 2 * v), mix = (p, q, t) => p + (q - p) * t;
  const run = { k: -1, at: 0, step: 9 };
  const settle = (best, lift) => pages.forEach((p, i) => { p.toY = i === lift ? 2.9 : best && best.includes(i) ? .55 : 0; p.toShow = i === lift ? 1 : 0; });
  const paint = i => { lit = i; draw(i); };
  const draw = i => pages.forEach((p, j) => { p.m.material = j === i ? real.hit : real.page[j % 6]; p.r.material = j === i ? mirror.hit : mirror.page[j % 6]; });
  const fades = document.querySelectorAll('.who,.ask');
  let lit = -1, plain = false, awake = true, last = 0, size = '', shown = -1;
  const wake = () => { if (!awake) { awake = true; last = 0; requestAnimationFrame(frame); } };
  ask = k => {
    press(k); const q = QA[k];
    if (still) { settle(null, q.page); paint(q.page); answer(q); return wake(); }
    run.k = k; run.at = 0; run.step = 0; settle(); say('Searching all 30 pages…'); wake();
  };

  function frame(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
    const w = innerWidth, h = innerHeight, key = w + 'x' + h;
    if (key !== size) { size = key; gl.setSize(w, h, false); cam.aspect = w / h; }
    // The question: a wave over every page, then the best 8, then the one with the quote
    let wave = -99;
    if (run.step < 3) {
      const q = QA[run.k]; run.at += dt; if (run.at < 1.1) wave = run.at / 1.1 * 16 - 8;
      if (run.step === 0 && run.at > 1) { run.step = 1; settle(q.best); paint(-1); say('Keeping the 8 best pages…'); }
      if (run.step === 1 && run.at > 2) { run.step = 3; settle(null, q.page); paint(q.page); answer(q); }
    }
    // Scroll: from the table to the row
    const rs = el('results').getBoundingClientRect();
    let t = clamp(1 - rs.top / (h * .85)); if (still) t = t > .5 ? 1 : 0;
    const fall = ease(clamp(-rs.top / (h * .45))), p = ease(t);
    const g1 = el('gap').getBoundingClientRect(), g2 = el('gap2').getBoundingClientRect(), wide = w > 820;
    const px = mix(Math.min(g1.width / (wide ? 13.6 : 13), (wide ? h * .56 : g1.height) / 8.6), Math.min(g2.width / 13.6, g2.height / 6), p);
    const cx = mix(g1.left + g1.width / 2, g2.left + g2.width / 2, p), cy = mix(g1.top + g1.height * (wide ? .5 : .5), g2.top + g2.height / 2, p);
    dir.set(mix(-.62, -.5, p), mix(.86, .42, p), 1).normalize();
    if (!still && !lite) { const sway = Math.sin(now / 4200) * .05; dir.x += sway; dir.normalize(); }
    look.set(mix(0, .75, p), mix(.5, .8, p), 0);
    sun.position.set(mix(-9, 9, p), mix(17, 13, p), mix(5, 13, p));
    if ((p > .5) !== plain) { plain = p > .5; draw(plain ? -1 : lit); }
    const seen = 1 - clamp(t * 1.8 - .35); if (seen !== shown) { shown = seen; for (const c of fades) c.style.opacity = seen; }
    cam.position.copy(look).addScaledVector(dir, h / (2 * Math.tan(cam.fov * Math.PI / 360) * px)); cam.lookAt(look);
    cam.far = cam.position.length() + 60; cam.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); cam.updateMatrixWorld();
    faceQ.copy(cam.quaternion).multiply(upQ);
    const k = still ? 1 : 1 - Math.exp(-dt * 6);
    pages.forEach((pg, i) => {
      pg.y += (pg.toY - pg.y) * k; pg.show += (pg.toShow - pg.show) * k;
      const col = i % 6, row = Math.floor(i / 6), fx = (col - 2.5) * 1.7, fz = (row - 2) * 2.1, s = ease(clamp(t * 1.7 - (i / 29) * .7)), lone = i === 29;
      const d = fx * .7 + fz * .5 - wave, up = Math.exp(-d * d * .7) * .8;
      a.set(fx, .04 + pg.y + up, fz);
      b.set((i - 14.5) * .36, H / 2, 0);
      if (lone) { b.y = mix(H / 2, .04, fall); b.x += fall * .5; b.z = fall * 1.5; }
      pg.m.position.lerpVectors(a, b, s); pg.m.position.y += Math.sin(s * Math.PI) * 1.3;
      pg.m.quaternion.copy(flatQ).slerp(faceQ, pg.show * .92);
      if (lone) fallQ.copy(standQ).slerp(fellQ, fall);
      pg.m.quaternion.slerp(lone ? fallQ : standQ, s);
      pg.m.scale.setScalar(1 + pg.show * .55 * (1 - s));
      if (lone) { const want = fall > .5 ? 'miss' : 'page'; pg.m.material = want === 'miss' ? real.miss : real.page[5]; pg.r.material = want === 'miss' ? mirror.miss : mirror.page[5]; }
      pg.r.position.copy(pg.m.position); pg.r.quaternion.copy(pg.m.quaternion); pg.r.scale.copy(pg.m.scale);
    });
    gl.render(scene, cam);
    // Rest while the stage is covered, hidden or already drawn with nothing left to move
    const done = still || lite && run.step > 2 && pages.every(g => Math.abs(g.toY - g.y) < .002 && Math.abs(g.toShow - g.show) < .002);
    if (rs.bottom < -20 || document.hidden || done) { awake = false; return; }
    requestAnimationFrame(frame);
  }
  // Prepare the graphics in small steps, so the page answers taps while the scene gets ready
  gl.debug.checkShaderErrors = false;
  const start = () => { gl.compile(scene, cam); setTimeout(() => requestAnimationFrame(frame), lite ? 200 : 0); };
  if (!lite) start(); else if (document.readyState === 'complete') setTimeout(start, 50); else addEventListener('load', () => setTimeout(start, 50), { once: true });
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); document.addEventListener('visibilitychange', wake);

  // Click a page to lift it
  const ray = new THREE.Raycaster(), at = new THREE.Vector2();
  const under = e => { if (scrollY > innerHeight * .4 || e.target.closest('a,button,.ask,.who,nav')) return -1; at.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(at, cam); const f = ray.intersectObjects(pages.map(p => p.m))[0]; return f ? f.object.userData.i : -1; };
  addEventListener('click', e => { const i = under(e); if (i < 0) return; run.step = 9; press(-1); paint(-1); const down = pages[i].toShow; settle(null, down ? -1 : i); say(down ? 'Pick a question, or click another page.' : `Page ${i + 1} of the sample notes. Pick a question to see which page answers it.`); wake(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') document.body.style.cursor = under(e) < 0 ? '' : 'pointer'; }, { passive: true });
  if (still) ask(0); else setTimeout(() => { if (run.k < 0 && scrollY < innerHeight * .4) ask(0); }, 700);
}
}
