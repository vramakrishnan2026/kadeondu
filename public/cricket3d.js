// Cricket in 3D: the stadium, the two players, the ball and the cameras. Loaded (with three.js) only when someone
// opens Cricket. cricket.js drives it: which view, the delivery, the stroke, the result.
//
// World (metres): the batter's stumps at z = 0, the bowler's stumps at z = -20.12, +x is the batter's off side
// (screen right when you stand behind the batter), y is up. The middle of the ground is the middle of the pitch.
// Everything moves on the clock (performance.now), never per frame, so a slow phone shows the same timing.
import * as T from './vendor/three.js';

const PITCH = 20.12, MID_Z = -PITCH / 2, ROPE = 68, BALL_R = 0.05, G = 9.81;
const CONTACT_Z = -1.0, RELEASE = new T.Vector3(-0.32, 2.12, -18.7);
const ease = t => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ── textures drawn in the browser (nothing to download) ──
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noise(g, w, h, n, alpha, light) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = light ? `rgba(255,255,255,${Math.random() * alpha})` : `rgba(0,0,0,${Math.random() * alpha})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}
const grassTex = () => canvasTex(1024, 1024, (g, w, h) => {
  // mowing stripes running along the pitch, two shades
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#2f7a35' : '#3a8a3e'; g.fillRect(0, (i * h) / 16, w, h / 16 + 1); }
  noise(g, w, h, 26000, 0.12, false); noise(g, w, h, 14000, 0.06, true);
}, [10, 10]);
const pitchTex = () => canvasTex(256, 2048, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#b99a64'); grad.addColorStop(0.5, '#d4b982'); grad.addColorStop(1, '#b99a64');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  noise(g, w, h, 18000, 0.16, false); noise(g, w, h, 6000, 0.12, true);
  // worn patches where the bowlers land and the batters stand
  for (const y of [0.12, 0.3, 0.7, 0.88]) { const r = g.createRadialGradient(w / 2, y * h, 4, w / 2, y * h, 90); r.addColorStop(0, 'rgba(120,90,50,.35)'); r.addColorStop(1, 'rgba(120,90,50,0)'); g.fillStyle = r; g.fillRect(0, y * h - 100, w, 200); }
  // creases: pitch is 22 m drawn on 2048 px (the stumps at 1 m in from each end)
  const pz = z => ((z + 1) / 22) * h;            // z in metres from the batter's end of the drawing
  g.fillStyle = 'rgba(255,255,255,.92)';
  for (const end of [0, PITCH]) {
    const s = end === 0 ? 1 : -1;
    g.fillRect(0, pz(end + s * 1.22) - 2, w, 4);  // popping crease
    g.fillRect(w * 0.14, pz(end) - 2, w * 0.72, 4); // bowling crease
    for (const x of [0.14, 0.86]) g.fillRect(w * x - 2, Math.min(pz(end), pz(end + s * 1.22)) - 30, 4, Math.abs(pz(end + s * 1.22) - pz(end)) + 30);
  }
});
const glowTex = () => canvasTex(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,248,225,.8)'); r.addColorStop(0.5, 'rgba(255,230,180,.18)'); r.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const crowdTex = () => canvasTex(2048, 512, (g, w, h) => {
  g.fillStyle = '#15151f'; g.fillRect(0, 0, w, h);
  const mixed = ['#e8e4dc', '#c9c3b8', '#8a8f9c', '#3b4a6b', '#6b3b3b', '#d8b48a', '#2c2c34', '#ffffff', '#5a6e8a'];
  const teamA = ['#ff6a2b', '#ff8a4b', '#f25a1b'], teamB = ['#1f7ae0', '#3b8ff0', '#1560c0'], gold = ['#f2b705', '#ffd34a'];
  const SEC = 170, ROWS = 46, walk = 30;                       // a section is 170 px wide; one walkway across
  for (let sx = 0; sx < w; sx += SEC) {
    const theme = Math.random();
    const pal = theme < 0.3 ? teamA : theme < 0.55 ? teamB : theme < 0.62 ? gold : mixed;
    for (let row = 0; row < ROWS; row++) {
      const y = 6 + row * ((h - 12) / ROWS) + (row >= ROWS / 2 ? 0 : 0);
      if (row === Math.floor(ROWS * 0.42)) { g.fillStyle = '#2a2a36'; g.fillRect(sx, y - 2, SEC, 6); continue; } // walkway
      g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(sx, y + 4, SEC, 1.5);                                // the step
      for (let x = sx + 10; x < sx + SEC - 10; x += 6.5 + Math.random() * 3) {
        if (Math.random() < 0.1) continue;
        const c = Math.random() < (pal === mixed ? 1 : 0.7) ? pal[Math.floor(Math.random() * pal.length)] : mixed[Math.floor(Math.random() * mixed.length)];
        g.fillStyle = c; g.globalAlpha = 0.6 + Math.random() * 0.4;
        g.beginPath(); g.arc(x, y + (Math.random() - 0.5), 2.1, 0, 7); g.fill();
        g.fillRect(x - 2.8, y + 1.6, 5.6, 3.6);
      }
    }
    g.globalAlpha = 1;
    g.fillStyle = '#0c0c12'; g.fillRect(sx, 0, 7, h);                                                           // aisle stairs
  }
  // the light falls off towards the back rows
  const fall = g.createLinearGradient(0, 0, 0, h); fall.addColorStop(0, 'rgba(6,6,14,.62)'); fall.addColorStop(0.55, 'rgba(6,6,14,.2)'); fall.addColorStop(1, 'rgba(6,6,14,0)');
  g.fillStyle = fall; g.fillRect(0, 0, w, h);
}, [-6, 1]);
// LED boards round the rope: our own name and colours
const boardTex = () => canvasTex(1024, 64, (g, w, h) => {
  const segs = [['#ff6a2b', 'KADE ONDU'], ['#1f7ae0', 'GO ARENA'], ['#2f9e5b', '೧  ONDU  ೧'], ['#e5484d', 'CRICKET'], ['#f2b705', 'KADE ONDU'], ['#9a6bff', 'GO ARENA']];
  const sw = w / segs.length;
  segs.forEach(([c, t], i) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c); gr.addColorStop(1, '#111');
    g.fillStyle = gr; g.fillRect(i * sw, 0, sw, h);
    g.fillStyle = '#fff'; g.font = '900 italic 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, i * sw + sw / 2, h / 2 + 2);
  });
}, [-5, 1]);

// ── people: smooth, simple figures (shirt colour per side). Pads and a helmet for the batter. ──
function capsule(r, len, mat) { const m = new T.Mesh(new T.CapsuleGeometry(r, len, 6, 12), mat); m.castShadow = true; return m; }
function figure(shirt, batter) {
  const skin = new T.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 });
  const top = new T.MeshStandardMaterial({ color: shirt, roughness: 0.55 });
  top.userData.shirt = true;
  const pants = new T.MeshStandardMaterial({ color: batter ? 0x1b1d2a : 0x22273a, roughness: 0.6 });
  const pad = new T.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 });
  const g = new T.Group();
  const hip = new T.Group(); hip.position.y = 0.95; g.add(hip);
  const waist = capsule(0.135, 0.12, pants); waist.scale.z = 0.8; waist.position.y = 0.04; hip.add(waist);
  const torso = capsule(0.16, 0.36, top); torso.scale.set(1.05, 1, 0.72); torso.position.y = 0.36; hip.add(torso);   // a chest, not a barrel
  const neck = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.08, 10), skin); neck.position.y = 0.66; hip.add(neck);
  const head = new T.Mesh(new T.SphereGeometry(0.105, 22, 16), skin); head.scale.set(0.95, 1.05, 1); head.position.y = 0.79; head.castShadow = true; hip.add(head);
  if (batter) {
    const helm = new T.Mesh(new T.SphereGeometry(0.13, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), new T.MeshStandardMaterial({ color: 0x14306e, roughness: 0.3, metalness: 0.2 }));
    helm.position.y = 0.83; helm.castShadow = true; hip.add(helm);
    const grille = new T.Mesh(new T.TorusGeometry(0.1, 0.008, 6, 16, Math.PI), new T.MeshStandardMaterial({ color: 0xc9c9c9, metalness: 0.8, roughness: 0.3 }));
    grille.position.set(0, 0.76, -0.08); grille.rotation.set(Math.PI / 2.4, 0, Math.PI); hip.add(grille);
  } else {
    const cap = new T.Mesh(new T.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), top); cap.position.y = 0.83; hip.add(cap);
  }
  const shoe = new T.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.45 }), glove = new T.MeshStandardMaterial({ color: batter ? 0xf2f2ee : 0x8a5a3c, roughness: 0.6 });
  const limb = (x, y, r, len, mat, end) => {
    const pivot = new T.Group(); pivot.position.set(x, y, 0);
    const m = capsule(r, len, mat); m.position.y = -len / 2 - r; pivot.add(m);
    if (end === 'foot') { const f = new T.Mesh(new T.BoxGeometry(0.1, 0.07, 0.24), shoe); f.position.set(0, -len - r * 1.6, -0.05); f.castShadow = true; pivot.add(f); }
    if (end === 'hand') { const h = new T.Mesh(new T.SphereGeometry(r * 1.25, 12, 10), glove); h.position.y = -len - r * 1.6; pivot.add(h); }
    return pivot;
  };
  const legL = limb(-0.09, 0, 0.068, 0.7, batter ? pad : pants, 'foot'), legR = limb(0.09, 0, 0.068, 0.7, batter ? pad : pants, 'foot');
  const armL = limb(-0.215, 0.56, 0.048, 0.5, top, 'hand'), armR = limb(0.215, 0.56, 0.048, 0.5, top, 'hand');
  hip.add(legL, legR, armL, armR);
  g.userData = { hip, legL, legR, armL, armR, head };
  return g;
}
function batMesh() {
  const g = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0xe8cf9a, roughness: 0.45 });
  const blade = new T.Mesh(new T.BoxGeometry(0.105, 0.56, 0.04), wood); blade.position.y = -0.46; blade.castShadow = true;
  const handle = new T.Mesh(new T.CylinderGeometry(0.017, 0.017, 0.3, 10), new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 })); handle.position.y = -0.04;
  const grip = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.18, 10), new T.MeshStandardMaterial({ color: 0xff6a2b, roughness: 0.6 })); grip.position.y = -0.02;
  g.add(blade, handle, grip);
  return g;
}
function stumpsAt(z) {
  const g = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0xf4e7c8, roughness: 0.5, emissive: 0x231a08 });
  const bailMat = new T.MeshStandardMaterial({ color: 0xff6a2b, roughness: 0.4, emissive: 0x401400 });
  const stumps = [], bails = [];
  for (const x of [-0.11, 0, 0.11]) { const s = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.71, 12), wood); s.position.set(x, 0.355, z); s.castShadow = true; g.add(s); stumps.push(s); }
  for (const x of [-0.055, 0.055]) { const b = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.11, 8), bailMat); b.rotation.z = Math.PI / 2; b.position.set(x, 0.72, z); g.add(b); bails.push(b); }
  g.userData = { stumps, bails, z };
  return g;
}

export function createStage(canvas, opts = {}) {
  const lowEnd = opts.low ?? ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  const renderer = new T.WebGLRenderer({ canvas, antialias: !lowEnd, powerPreference: 'high-performance', alpha: false });
  let ratio = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 2);
  renderer.setPixelRatio(ratio);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !lowEnd;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.fog = new T.Fog(0x1d2340, 120, 330);
  const camera = new T.PerspectiveCamera(42, 1, 0.05, 900);

  // sky: deep blue overhead, a warm glow low down (an evening match under lights)
  const sky = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {},
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vp; void main(){ float h = vp.y; vec3 top = vec3(0.03,0.05,0.13); vec3 mid = vec3(0.12,0.12,0.30); vec3 low = vec3(0.55,0.30,0.30); vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18,0.75,h)) : mix(low, mid, smoothstep(-0.02,0.18,h)); gl_FragColor = vec4(c,1.0); }',
  }));
  scene.add(sky);
  {
    const n = 500, pos = [];
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = 0.3 + Math.random() * 1.1; pos.push(Math.cos(a) * Math.cos(e) * 560, Math.sin(e) * 560, Math.sin(a) * Math.cos(e) * 560); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    scene.add(new T.Points(geo, new T.PointsMaterial({ color: 0xcfd8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.7, fog: false })));
  }

  // light: soft sky light plus one strong "floodlight" that casts the shadows
  scene.add(new T.HemisphereLight(0xbfd4ff, 0x2a4a22, 0.75));
  const sun = new T.DirectionalLight(0xfff1dc, 2.3);
  sun.position.set(22, 46, 18);
  sun.target.position.set(0, 0, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 16, bottom: -16, near: 10, far: 110 });
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);
  const fill = new T.DirectionalLight(0x9fb8ff, 0.6); fill.position.set(-30, 25, -60); scene.add(fill);

  const glow0 = glowTex();
  // the ground
  const grass = new T.Mesh(new T.CircleGeometry(150, 96), new T.MeshStandardMaterial({ map: grassTex(), roughness: 0.95 }));
  grass.rotation.x = -Math.PI / 2; grass.position.z = MID_Z; grass.receiveShadow = true; scene.add(grass);
  const pool = new T.Mesh(new T.CircleGeometry(ROPE + 2, 96), new T.MeshBasicMaterial({ map: canvasTex(512, 512, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,250,225,.16)'); r.addColorStop(0.45, 'rgba(255,250,225,.04)'); r.addColorStop(0.8, 'rgba(0,0,10,.12)'); r.addColorStop(1, 'rgba(0,0,10,.38)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  }), transparent: true, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.002, MID_Z); scene.add(pool);
  const square = new T.Mesh(new T.PlaneGeometry(9, 26), new T.MeshStandardMaterial({ color: 0x4d9a46, roughness: 0.9, transparent: true, opacity: 0.45 }));
  square.rotation.x = -Math.PI / 2; square.position.set(0, 0.003, MID_Z); square.receiveShadow = true; scene.add(square);
  const pitch = new T.Mesh(new T.PlaneGeometry(3.05, 22), new T.MeshStandardMaterial({ map: pitchTex(), roughness: 0.85 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.006, MID_Z); pitch.receiveShadow = true; scene.add(pitch);
  // the rope, the LED boards, the stands and the crowd
  const rope = new T.Mesh(new T.TorusGeometry(ROPE, 0.14, 8, 160), new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x553322, roughness: 0.4 }));
  rope.rotation.x = Math.PI / 2; rope.position.set(0, 0.12, MID_Z); scene.add(rope);
  const boardMat = new T.MeshStandardMaterial({ map: boardTex(), emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.4 });
  boardMat.emissiveMap = boardMat.map;
  const boards = new T.Mesh(new T.CylinderGeometry(72, 72, 1.0, 120, 1, true), boardMat);
  boards.material.side = T.BackSide; boards.position.set(0, 0.5, MID_Z); scene.add(boards);
  const crowdMat = new T.MeshStandardMaterial({ map: crowdTex(), roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.16, side: T.BackSide });
  crowdMat.emissiveMap = crowdMat.map;
  const stand1 = new T.Mesh(new T.CylinderGeometry(118, 78, 26, 120, 1, true), crowdMat); stand1.position.set(0, 14, MID_Z); scene.add(stand1);
  const wallMat = new T.MeshStandardMaterial({ color: 0x23232f, roughness: 0.9, side: T.BackSide });
  const wall = new T.Mesh(new T.CylinderGeometry(78, 78, 3.2, 120, 1, true), wallMat); wall.position.set(0, 1.6, MID_Z); scene.add(wall);
  const roof = new T.Mesh(new T.CylinderGeometry(126, 118, 1.2, 120, 1, true), new T.MeshStandardMaterial({ color: 0x2c2f40, roughness: 0.6, side: T.DoubleSide }));
  roof.position.set(0, 27.5, MID_Z); scene.add(roof);
  // a ring of lights along the roof edge
  {
    const n = 140, pos = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pos.push(Math.cos(a) * 117.5, 27, MID_Z + Math.sin(a) * 117.5); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    scene.add(new T.Points(geo, new T.PointsMaterial({ color: 0xfff3d6, size: 3.2, map: glow0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })));
  }
  // crowd sparkle: phone lights and flags catching the light, twinkling
  const spark = (() => {
    const n = lowEnd ? 500 : 1400, pos = [], col = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, k = Math.random(), r = lerp(79, 116, k), y = lerp(1.5, 26.5, k);
      pos.push(Math.cos(a) * r, y, MID_Z + Math.sin(a) * r); col.push(1, 1, 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ size: 1.1, map: glow0, vertexColors: true, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
    scene.add(pts);
    return pts;
  })();
  // four floodlight towers with glowing lamps
  const glow = glow0;
  const towerMat = new T.MeshStandardMaterial({ color: 0x3a3d4c, roughness: 0.7, metalness: 0.3 });
  const lampMat = new T.MeshBasicMaterial({ color: 0xfffbea });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, x = Math.cos(a) * 132, z = MID_Z + Math.sin(a) * 132;
    const mast = new T.Mesh(new T.CylinderGeometry(0.8, 1.5, 70, 10), towerMat); mast.position.set(x, 35, z); scene.add(mast);
    const head = new T.Group(); head.position.set(x, 71, z); head.lookAt(0, 0, MID_Z); scene.add(head);
    const panel = new T.Mesh(new T.BoxGeometry(13, 7, 0.6), towerMat); head.add(panel);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const l = new T.Mesh(new T.PlaneGeometry(1.8, 1.4), lampMat); l.position.set(-5 + c * 2.5, -2 + r * 2.1, 0.32); head.add(l); }
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0xfff1d0, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, fog: false }));
    halo.scale.set(60, 60, 1); halo.position.set(x * 0.985, 71, MID_Z + (z - MID_Z) * 0.985); scene.add(halo);
  }

  // stumps, players, bat, ball
  const batEnd = stumpsAt(0), bowlEnd = stumpsAt(-PITCH);
  scene.add(batEnd, bowlEnd);
  const batter = figure(opts.batColour ?? 0x1f7ae0, true);
  const bowler = figure(opts.bowlColour ?? 0xff6a2b, false);
  scene.add(batter, bowler);
  const bat = batMesh();
  const batPivot = new T.Group(); batPivot.add(bat); scene.add(batPivot);
  const ballMat = new T.MeshStandardMaterial({ color: 0xfafaf2, roughness: 0.35, emissive: 0x2a2a22 });
  const ball = new T.Mesh(new T.SphereGeometry(BALL_R, 20, 14), ballMat);
  ball.castShadow = true; scene.add(ball);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow0, color: 0xfff4da, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 }));
  scene.add(halo);
  const ballShadow = new T.Mesh(new T.CircleGeometry(0.09, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
  // a soft trail behind the ball so it is easy to follow on a small screen
  const trail = [];
  for (let i = 0; i < 12; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0xfff6e0, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(0.22 - i * 0.012); scene.add(s); trail.push(s);
  }
  const trailPts = [];
  const dust = new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0xd9bf8a, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(dust);
  // where the bowler aims: a glowing ring on the pitch, and the length bands while aiming
  const aim = new T.Group();
  const aimRing = new T.Mesh(new T.RingGeometry(0.3, 0.4, 48), new T.MeshBasicMaterial({ color: 0xffd66b, transparent: true, opacity: 0.95, depthWrite: false }));
  const aimDot = new T.Mesh(new T.CircleGeometry(0.1, 28), new T.MeshBasicMaterial({ color: 0xff6a2b, depthWrite: false }));
  const beam = new T.Mesh(new T.CylinderGeometry(0.05, 0.12, 2.4, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd66b, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending }));
  beam.position.y = 1.2;
  aimRing.rotation.x = aimDot.rotation.x = -Math.PI / 2; aim.add(aimRing, aimDot, beam); aim.visible = false; scene.add(aim);
  const bands = new T.Group();
  const BAND = [['yorker', 0.6, 1.6, 0xe5484d], ['full', 1.6, 3.6, 0xf2b705], ['good', 3.6, 6.2, 0x3ccf6e], ['short', 6.2, 8.6, 0x1f7ae0], ['bouncer', 8.6, 10.5, 0x9a6bff]];
  for (const [, a, b, c] of BAND) {
    const m = new T.Mesh(new T.PlaneGeometry(2.2, b - a - 0.06), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, 0.012, -(a + b) / 2); bands.add(m);
  }
  bands.visible = false; scene.add(bands);
  // fireworks for a six
  const fw = (() => {
    const n = 900, geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ size: 2.4, map: glow0, vertexColors: true, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false }));
    pts.visible = false; pts.frustumCulled = false; scene.add(pts);
    return { pts, n, bursts: [] };
  })();

  // ── poses ──
  const B0 = { x: -0.42, z: -1.18 };   // where the batter stands (side-on, on the leg side of the stumps)
  function batterStance(t = 0) {
    const u = batter.userData;
    batter.position.set(B0.x, 0, B0.z);
    batter.rotation.y = -Math.PI / 2;        // side-on: chest towards the off side
    u.hip.rotation.set(0, 0, 0);
    u.hip.position.y = 0.9 - 0.04;           // knees bent a little
    u.legL.rotation.set(0, 0, 0.16); u.legR.rotation.set(0, 0, -0.16);
    u.head.rotation.y = 0;
    u.armL.rotation.set(-0.5, 0, 0.6); u.armR.rotation.set(-0.5, 0, -0.2);
    u.hip.rotation.y = Math.sin(t / 900) * 0.02;
    batPose(0.25, 0);
  }
  // bat held at the hands; a = how far round the swing (0 = grounded, 1 = finished), lift = how high it finishes
  const swingState = { at: -1, shot: 'drive', ang: 0, dur: 330 };
  function batPose(a, lift, ang = 0) {
    const hand = new T.Vector3(B0.x + 0.22, 1.02, B0.z - 0.05);
    batPivot.position.copy(hand);
    // backlift → down through the line → follow through
    const back = a < 0.35 ? a / 0.35 : 1 - (a - 0.35) / 0.65;
    const through = a < 0.35 ? 0 : (a - 0.35) / 0.65;
    const rx = -0.25 - back * 1.9 + through * (2.6 + lift * 1.4);
    batPivot.rotation.set(rx, -ang * 0.6 * through, 0.3 - back * 0.2);
  }
  function bowlerPose(t, runFrom, runAt) {
    // run-up from 14 m back to the crease; the arm comes over just before release; a short follow-through
    const u = bowler.userData;
    const p = clamp((t - runFrom) / (runAt - runFrom), 0, 1.6);
    const z = p <= 1 ? lerp(-33, -19.3, ease(p) * 0.6 + p * 0.4) : lerp(-19.3, -16.8, ease((p - 1) / 0.6));
    bowler.position.set(-0.5, 0, z);
    bowler.rotation.y = Math.PI;             // facing the batter
    const stride = (t - runFrom) / (p < 1 ? 105 : 160);
    const runLeg = p < 1.4 ? 0.7 : 0.25 * (1.6 - p) / 0.2;
    u.legL.rotation.x = Math.sin(stride) * runLeg; u.legR.rotation.x = -Math.sin(stride) * runLeg;
    u.hip.position.y = 0.95 + Math.abs(Math.sin(stride)) * 0.06 * runLeg;
    u.hip.rotation.x = p > 0.85 && p < 1.15 ? -0.25 : -0.08;
    const armP = clamp((p - 0.82) / 0.2, 0, 1);      // the bowling arm goes over the top
    u.armR.rotation.x = armP > 0 ? -armP * Math.PI * 2 + 0.2 : Math.sin(stride) * 0.6;
    u.armL.rotation.x = armP > 0 ? -1.4 + armP * 1.8 : -Math.sin(stride) * 0.6;
  }

  function bowlerIdle(t) {
    const u = bowler.userData;
    bowler.position.set(-0.5, 0, -33); bowler.rotation.y = Math.PI;
    u.legL.rotation.x = u.legR.rotation.x = 0; u.hip.position.y = 0.95 + Math.sin(t / 700) * 0.006; u.hip.rotation.x = 0;
    u.armR.rotation.x = -0.15 + Math.sin(t / 900) * 0.05; u.armL.rotation.x = -0.15;
  }

  // ── the delivery path: physics in the air, a bounce, then on to the bat ──
  let D = null;  // { b, t0, release, contact, ub, ... }
  function pathAt(t) {
    // t in ms since release; returns position and whether it has bounced
    const b = D.b, fl = b.flight;
    const zb = -Math.max(b.d, 1.15);
    const ub = clamp((zb - RELEASE.z) / (CONTACT_Z - RELEASE.z), 0.05, 0.98);
    const u = t / fl;                         // 1 at the bat
    const z = lerp(RELEASE.z, CONTACT_Z, u);
    const tb = ub * fl / 1000, s = t / 1000;
    let x, y;
    if (u <= ub) {
      const f = u / ub;
      x = lerp(RELEASE.x, b.x, f) + b.swing * 0.32 * (f * f - f) * -1;   // the late swing
      const vy = (BALL_R - RELEASE.y) / tb + (G * tb) / 2;
      y = RELEASE.y + vy * s - (G * s * s) / 2;
    } else {
      const f = (u - ub) / (1 - ub);
      x = lerp(b.x, b.cx, f);
      const tc = (1 - ub) * fl / 1000, ts = s - tb;
      const vy = (b.h - BALL_R) / tc + (G * tc) / 2;
      y = Math.max(BALL_R, BALL_R + vy * ts - (G * ts * ts) / 2);
    }
    return { x, y, z, bounced: u > ub };
  }

  // ── the stroke and what follows ──
  let R = null; // the result being played: { last, at, kind, path(t) → pos, dur }
  function resultPath(last) {
    const b = last.ball;
    const p0 = new T.Vector3(b.cx, b.h, CONTACT_Z);
    if (last.how === 'bowled' || (!last.how && last.beaten) || last.how === 'lbw') {
      // carries on through: into the stumps, onto the pad, or past
      const end = last.how === 'lbw' ? new T.Vector3(b.cx, b.h, CONTACT_Z + 0.25) : last.how === 'bowled' ? new T.Vector3(clamp(b.cx, -0.1, 0.1), Math.min(b.h, 0.5), 0) : new T.Vector3(b.cx * 1.4, Math.max(0.3, b.h), 9);
      const dur = last.how === 'lbw' ? 160 : last.how === 'bowled' ? 140 : 900;
      return { dur, at: t => { const f = clamp(t / dur, 0, 1); return new T.Vector3(lerp(p0.x, end.x, f), lerp(p0.y, end.y, f), lerp(p0.z, end.z, f)); } };
    }
    if (last.edge) { // a thin edge carries behind
      const end = new T.Vector3(b.cx + 0.6, 0.6, 14);
      return { dur: 900, at: t => { const f = clamp(t / 900, 0, 1); return new T.Vector3(lerp(p0.x, end.x, f), lerp(p0.y, end.y, f) + Math.sin(f * Math.PI) * 0.8, lerp(p0.z, end.z, f)); } };
    }
    const ang = last.ang || 0, dir = new T.Vector3(Math.sin(ang), 0, -Math.cos(ang));
    const dist = Math.max(1.2, last.carry || 0);
    if (last.air) {
      const peak = last.runs === 6 ? 24 + dist * 0.12 : last.out ? 14 + dist * 0.15 : 8 + dist * 0.1;
      const dur = 1400 + dist * 22;
      const reach = last.out ? dist : dist + (last.runs === 6 ? 4 : 0);
      return { dur, at: t => { const f = clamp(t / dur, 0, 1); const p = p0.clone().addScaledVector(dir, reach * f); p.y = Math.max(BALL_R, lerp(p0.y, last.out ? 2 : 0, f) + 4 * peak * f * (1 - f)); return p; } };
    }
    // along the ground: quick at first, slowing down, two little hops
    const dur = 500 + dist * 32;
    return { dur, at: t => { const f = clamp(t / dur, 0, 1), k = 1 - (1 - f) * (1 - f); const p = p0.clone().addScaledVector(dir, dist * k); p.y = BALL_R + Math.abs(Math.sin(k * Math.PI * 2.2)) * Math.max(0, 0.7 - k) * 0.9 + (k < 0.08 ? (p0.y - BALL_R) * (1 - k / 0.08) : 0); return p; } };
  }
  function bailsFly(end, at) {
    end.userData.flying = { at, v: end.userData.bails.map((_, i) => new T.Vector3((i - 0.5) * 1.6 + (Math.random() - 0.5), 2.2 + Math.random(), 1.2 + Math.random())) };
  }
  function resetStumps(end) {
    end.userData.flying = null;
    end.userData.stumps.forEach((s, i) => { s.rotation.set(0, 0, 0); s.position.set((i - 1) * 0.11, 0.355, end.userData.z); });
    end.userData.bails.forEach((b, i) => { b.rotation.set(0, 0, Math.PI / 2); b.position.set(i ? 0.055 : -0.055, 0.72, end.userData.z); });
  }
  function launchFireworks(now, toward = 0) {
    const cols = [[1, 0.42, 0.17], [0.95, 0.72, 0.02], [0.12, 0.48, 0.88], [0.9, 0.28, 0.3], [0.18, 0.62, 0.36], [1, 1, 1]];
    fw.bursts = [];
    for (let k = 0; k < 9; k++) {
      // above the stand the ball went into, spread a little either side
      const a = toward + ((k % 6) - 2.5) * 0.22 + (Math.random() - 0.5) * 0.1, r = 84 + Math.random() * 14;
      fw.bursts.push({ at: now + k * 300 + Math.random() * 140, c: new T.Vector3(Math.sin(a) * r, 30 + Math.random() * 14, MID_Z - Math.cos(a) * r), col: cols[k % cols.length], seed: Math.random() });
    }
    fw.pts.visible = true;
  }

  // ── cameras: each view is a place and a point to look at; the camera glides between them ──
  const VIEWS = {
    bat: { pos: [1.05, 2.15, 5.6], look: [-0.05, 0.75, -12], fov: 36 },       // behind the batter's stumps
    bowl: { pos: [-0.2, 4.6, -24.5], look: [0, 0, -3.8], fov: 38 },     // behind the bowler's arm, the pitch to aim at
    tv: { pos: [0.4, 5.6, -40], look: [0, 0.7, -3], fov: 15 },               // the broadcast view from behind the bowler
    orbit: { pos: [70, 34, MID_Z + 50], look: [0, 2, MID_Z], fov: 46 },     // between overs: the whole ground
  };
  const cam = { pos: new T.Vector3(...VIEWS.tv.pos), look: new T.Vector3(...VIEWS.tv.look), fov: 30, want: 'tv', follow: null, shake: 0 };
  let view = 'tv';
  const wantPos = new T.Vector3(), wantLook = new T.Vector3();
  function setView(v, snap) {
    view = v;
    if (snap) { cam.pos.set(...VIEWS[v].pos); cam.look.set(...VIEWS[v].look); cam.fov = VIEWS[v].fov; }
  }

  // ── the frame ──
  let raf = 0, running = false, last = performance.now(), lastT = 0, slow = { from: 0, to: 0, k: 1 }, vt = 0;
  const frames = []; let tuned = false;
  function frame(now) {
    raf = running ? requestAnimationFrame(frame) : 0;
    const realDt = Math.min(64, now - last); last = now;
    // slow motion for a bowled ball: game time runs at a third of real time for a moment
    const k = now >= slow.from && now < slow.to ? slow.k : 1;
    vt += (now - (frame.prev || now)) * k; frame.prev = now;
    tick(now, vt, realDt);
    renderer.render(scene, camera);
    // a phone that cannot keep up gets fewer pixels and no shadows (checked once, after a couple of seconds)
    if (!tuned) {
      frames.push(realDt);
      if (frames.length > 120) {
        tuned = true;
        const avg = frames.slice(30).reduce((a, b) => a + b, 0) / (frames.length - 30);
        if (avg > 26) { ratio = Math.max(1, ratio - 0.5); renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = false; resize(); }
      }
    }
  }
  // game time (vt) drives the ball so slow motion slows the ball; real time drives the camera glide
  const toVt = now => vt + (now - performance.now());
  function tick(now, t, dt) {
    // batter idle / swing
    if (swingState.at >= 0) {
      const a = clamp((t - swingState.at) / swingState.dur, 0, 1);
      batterStance(now);
      batPose(a, swingState.shot === 'loft' ? 1 : swingState.shot === 'defend' ? -0.9 : 0.2, swingState.ang);
      const u = batter.userData;
      u.hip.rotation.y = -Math.sin(a * Math.PI) * 0.35 * (swingState.shot === 'defend' ? 0.3 : 1);
      u.legL.rotation.x = -a * 0.35;
      if (a >= 1 && t - swingState.at > 1600) swingState.at = -1;
    } else batterStance(now);

    // bowler and ball
    let ballPos = null, bounced = false;
    if (D) {
      const runAt = D.t0 + D.runup, rel = t - runAt;
      bowlerPose(t, D.t0, runAt);
      if (rel < 0) { ball.visible = false; }
      else if (!R || t < R.at) {
        const p = pathAt(Math.min(rel, D.b.flight + 700));
        if (rel > D.b.flight && !R) { // past the bat with no stroke yet: let it carry on through to the keeper's area
          const over = (rel - D.b.flight) / 1000;
          p.z = CONTACT_Z + over * 18; p.y = Math.max(BALL_R, D.b.h + 2 * over - 5 * over * over);
        }
        ballPos = p; bounced = p.bounced;
        if (p.bounced && !D.dusted) { D.dusted = t; }
      }
    } else bowlerIdle(now);
    if (R && t >= R.at) {
      const rt = t - R.at;
      ballPos = R.path.at(rt);
      if (R.last.how === 'bowled' && rt >= R.path.dur && !batEnd.userData.flying) { bailsFly(batEnd, t); cam.shake = 1; }
      if (R.last.runs === 6 && !R.fw && rt > R.path.dur * 0.55) { R.fw = true; const e = R.path.at(R.path.dur); launchFireworks(now, Math.atan2(e.x, -(e.z - MID_Z))); }
    }
    if (ballPos) {
      ball.visible = true;
      ball.position.set(ballPos.x, ballPos.y, ballPos.z);
      ball.rotation.x -= dt * 0.03;
      halo.visible = true; halo.position.copy(ball.position); halo.scale.setScalar(Math.max(0.2, camera.position.distanceTo(ball.position) * 0.032));
      ballShadow.visible = true;
      ballShadow.position.set(ballPos.x, 0.01, ballPos.z);
      const hgt = ballPos.y;
      ballShadow.scale.setScalar(1 + hgt * 0.5);
      ballShadow.material.opacity = 0.35 / (1 + hgt * 0.8);
      trailPts.unshift(ball.position.clone()); if (trailPts.length > trail.length * 2) trailPts.length = trail.length * 2;
      trail.forEach((s, i) => { const q = trailPts[i * 2]; if (q) { s.position.copy(q); s.material.opacity = 0.42 * (1 - i / trail.length); } });
    } else {
      ball.visible = false; halo.visible = false; ballShadow.visible = false; trailPts.length = 0; trail.forEach(s => (s.material.opacity = 0));
    }
    // dust where the ball pitched
    if (D?.dusted) {
      const a = (t - D.dusted) / 600;
      if (a < 1) { const b = D.b; dust.position.set(b.x, 0.06 + a * 0.1, -Math.max(b.d, 1.15)); dust.scale.setScalar(0.25 + a * 0.6); dust.material.opacity = 0.45 * (1 - a); }
      else dust.material.opacity = 0;
    }
    // stumps knocked over
    for (const end of [batEnd, bowlEnd]) {
      const f = end.userData.flying;
      if (!f) continue;
      const s = (t - f.at) / 1000;
      end.userData.bails.forEach((b, i) => {
        const v = f.v[i]; const p = new T.Vector3(((i ? 0.055 : -0.055)) + v.x * s, Math.max(0.02, 0.72 + v.y * s - 4.9 * s * s), end.userData.z + v.z * s);
        b.position.copy(p); b.rotation.x = s * 9 * (i ? 1 : -1); b.rotation.y = s * 6;
      });
      end.userData.stumps.forEach((st, i) => { const k2 = ease(Math.min(1, s * 3)); st.rotation.x = k2 * (0.3 + i * 0.15); st.rotation.z = k2 * (i - 1) * 0.25; });
    }
    // fireworks
    if (fw.pts.visible) {
      const pos = fw.pts.geometry.attributes.position.array, col = fw.pts.geometry.attributes.color.array;
      const per = Math.floor(fw.n / Math.max(1, fw.bursts.length));
      let alive = false;
      fw.bursts.forEach((bu, k) => {
        const s = (now - bu.at) / 1000;
        for (let i = 0; i < per; i++) {
          const j = (k * per + i) * 3;
          if (s < 0 || s > 2.2) { pos[j + 1] = -999; continue; }
          alive = true;
          const th = (i * 2.399963) % (Math.PI * 2), ph = Math.acos(1 - 2 * ((i + 0.5) / per)), sp = 16 + ((i * 7919) % 10);
          const d = sp * (1 - Math.exp(-s * 2.2));
          pos[j] = bu.c.x + Math.sin(ph) * Math.cos(th) * d; pos[j + 1] = bu.c.y + Math.cos(ph) * d - 4 * s * s; pos[j + 2] = bu.c.z + Math.sin(ph) * Math.sin(th) * d;
          const fade = Math.max(0, 1 - s / 2.2);
          col[j] = bu.col[0] * fade; col[j + 1] = bu.col[1] * fade; col[j + 2] = bu.col[2] * fade;
        }
      });
      fw.pts.geometry.attributes.position.needsUpdate = true; fw.pts.geometry.attributes.color.needsUpdate = true;
      if (!alive && now > (fw.bursts.at?.(-1)?.at || 0) + 2500) fw.pts.visible = false;
    }
    // crowd sparkle (and a big flash of it for a boundary)
    if (now - lastT > 120) {
      lastT = now;
      const c = spark.geometry.attributes.color.array, boost = R && (R.last.runs >= 4) && t > R.at ? 1 : 0;
      for (let i = 0; i < c.length; i += 3) { const v = Math.random() < (boost ? 0.35 : 0.06) ? 1 : 0.08; c[i] = v; c[i + 1] = v; c[i + 2] = v * 0.9; }
      spark.geometry.attributes.color.needsUpdate = true;
      boardMat.emissiveIntensity = boost ? 0.55 + Math.random() * 0.6 : 0.55;
    }
    // aim ring pulse
    if (aim.visible) { const s = 1 + Math.sin(now / 160) * 0.12; aimRing.scale.set(s, s, s); }

    // camera: where it should be
    const V = VIEWS[view];
    wantPos.set(...V.pos); wantLook.set(...V.look);
    let fov = V.fov;
    if (view === 'orbit') { const a = now / 9000; wantPos.set(Math.cos(a) * 82, 32, MID_Z + Math.sin(a) * 82); }
    if (view === 'bat') { wantPos.y += Math.sin(now / 1300) * 0.012; }
    if (R && t >= R.at && ballPos) {
      const L = R.last, rt = t - R.at;
      if (L.how === 'bowled' || L.how === 'lbw') {             // side-on, low, close on the stumps (slow motion)
        wantPos.set(2.3, 0.75, 0.9); wantLook.set(-0.25, 0.45, -0.35); fov = 36;
      } else if (L.runs >= 4 || (L.air && (L.carry || 0) > 22)) {
        // a chase camera: rides behind the ball, then lifts out over the ground as it reaches the rope
        const o = R.path.at(0), d = new T.Vector3(ballPos.x - o.x, 0, ballPos.z - o.z);
        if (d.lengthSq() < 0.01) d.set(Math.sin(L.ang || 0), 0, -Math.cos(L.ang || 0));
        d.normalize();
        const f = clamp(rt / R.path.dur, 0, 1), lift = ease(clamp((f - 0.55) / 0.45, 0, 1));
        const back = lerp(13, 30, lift), up = lerp(L.air ? 6 + ballPos.y * 0.5 : 5, L.runs === 6 ? 34 : 26, lift);
        wantPos.set(ballPos.x - d.x * back, up, ballPos.z - d.z * back);
        wantLook.set(ballPos.x + d.x * lerp(4, 10, lift), lerp(ballPos.y * 0.8, L.runs === 6 ? 16 : 2, lift), ballPos.z + d.z * lerp(4, 10, lift));
        fov = lerp(44, 54, lift);
        if (rt > R.path.dur + 500) {                            // after it lands: a slow sweep round the ground
          const a = Math.atan2(ballPos.x, ballPos.z - MID_Z) + Math.PI + (rt - R.path.dur) / 9000;
          wantPos.set(Math.sin(a) * 52, L.runs === 6 ? 24 : 38, MID_Z + Math.cos(a) * 52); wantLook.set(ballPos.x * 0.6, L.runs === 6 ? 22 : 3, MID_Z + (ballPos.z - MID_Z) * 0.6); fov = 52;
        }
      } else if (!L.beaten && (L.carry || 0) > 6) {            // into the field: follow it from above the batter
        wantPos.set(ballPos.x * 0.35, 8, 8); wantLook.copy(ballPos); fov = 46;
      }
    }
    // glide: quicker when the ball is in play, slow and smooth otherwise
    const rate = R && t >= R.at ? 3.2 : view === 'bowl' || view === 'bat' ? 4 : 2.2;
    const a = 1 - Math.exp(-rate * dt / 1000);
    cam.pos.lerp(wantPos, a); cam.look.lerp(wantLook, a); cam.fov = lerp(cam.fov, fov, a);
    camera.position.copy(cam.pos);
    if (cam.shake > 0.01) { camera.position.x += (Math.random() - 0.5) * 0.05 * cam.shake; camera.position.y += (Math.random() - 0.5) * 0.05 * cam.shake; cam.shake *= 0.9; }
    camera.lookAt(cam.look);
    if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // a tall phone screen: widen the view so the pitch still fits
    const tall = camera.aspect < 0.7;
    VIEWS.bat.fov = tall ? 44 : 34;
    VIEWS.bowl.fov = tall ? 46 : 36;
    VIEWS.tv.fov = tall ? 24 : 15;
    camera.updateProjectionMatrix();
  }
  resize();
  batterStance(0); bowlerIdle(0);
  setView('tv', true);

  // ── what cricket.js calls ──
  const ray = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  return {
    low: lowEnd,
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    resize,
    setView,
    get view() { return view; },
    setColours(batC, bowlC) {
      const set = (f, c) => f.traverse(o => { if (o.isMesh && o.material?.color && o.material.userData.shirt) o.material.color.set(c); });
      set(batter, batC); set(bowler, bowlC);
    },
    // where on the pitch a tap lands: x across, d = metres from the batter's stumps (null when off the pitch area)
    pickPitch(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(ground, hit)) return null;
      if (hit.z > 0.5 || hit.z < -13 || Math.abs(hit.x) > 1.6) return null;
      return { x: clamp(hit.x, -0.85, 0.85), d: clamp(-hit.z, 0.6, 10.5) };
    },
    showAim(x, d) { aim.visible = true; bands.visible = true; aim.position.set(x, 0.015, -d); },
    hideAim(keepBands) { aim.visible = false; bands.visible = !!keepBands; },
    showBands(on) { bands.visible = on; },
    // a delivery that started `since` ms ago (by the server's clock, as measured on arrival)
    deliver(b) {
      const t0 = toVt(performance.now()) - (b.since || 0);
      R = null; resetStumps(batEnd); swingState.at = -1;
      D = { b, t0, runup: b.runup, dusted: 0 };
      aim.visible = false; bands.visible = false;
      return performance.now() - (b.since || 0) + b.runup + b.flight; // the moment the ball reaches the bat (performance.now)
    },
    hasDelivery: no => !!D && D.b.no === no,
    contactAt() { return D ? D.t0 + D.runup + D.b.flight : 0; },
    swing(shot, ang, atNow = performance.now()) { swingState.at = toVt(atNow) - 120; swingState.shot = shot; swingState.ang = ang || 0; swingState.dur = shot === 'defend' ? 260 : 360; },
    // the result: the stroke is played as the ball reaches the bat (or straight away if that moment has gone)
    result(L) {
      if (R && R.last.no === L.no) return;
      const atContact = D && D.b.no === L.no ? D.t0 + D.runup + D.b.flight : toVt(performance.now());
      const at = Math.max(atContact, toVt(performance.now()) - 40);
      if (!D || D.b.no !== L.no) D = { b: L.ball, t0: at - L.ball.flight - 1150, runup: 1150, dusted: 1 };
      R = { last: L, at, path: resultPath(L) };
      if (!L.beaten && !L.how?.match(/bowled|lbw/)) { if (swingState.at < 0 || Math.abs(swingState.at - at) > 600) this.swing(L.shot || 'drive', L.ang, performance.now() + (at - toVt(performance.now())) - 60); }
      else if (L.shot && !L.leave && swingState.at < 0) this.swing(L.shot, L.ang, performance.now() + (at - toVt(performance.now())) - 60);
      if (L.how === 'bowled') { const realAt = performance.now() + (at - toVt(performance.now())); slow = { from: realAt - 60, to: realAt + 1300, k: 0.33 }; }
      return R;
    },
    clearBall() { D = null; R = null; resetStumps(batEnd); swingState.at = -1; },
    dispose() { this.stop(); renderer.dispose(); },
    _debug: () => ({ view, D: !!D, R: !!R, shadows: renderer.shadowMap.enabled, ratio, cam: cam.pos.toArray().map(v => Math.round(v * 10) / 10) }),
  };
}
