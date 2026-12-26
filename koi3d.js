// ===== 극락 피우기: 3D 비단잉어 (three.js 사용) =====
// 원리: 3D 공간에 물을 깔고 → 카메라를 물 위에서 비스듬히 내려다보게 두고 → 잉어 모형을 헤엄치게 함
//   · 카메라 높이와 각도를 SVG 연못 그림의 물가(수평선)에 맞춰서, 그림과 3D가 딱 겹쳐 보여요
//   · 잉어 몸은 둥근 공을 늘이고 다듬어서 만들고, 무늬·비늘은 코드로 그린 그림을 입혀요
//   · 몸을 S자로 흔드는 건 그래픽 카드(셰이더)에서 계산해서 부드럽고 가벼워요
import * as THREE from "./three.module.min.js";
import { makeLotus } from "./lotus3d.js";

const stage = document.getElementById("stage");
const canvas = document.getElementById("koi3d");
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { /* 3D가 안 되는 기기면 잉어 없이 */ }
if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();

  // ---------- 1) 카메라: 물 위 3만큼 높이에서 15도 아래를 봄 → 수평선이 그림 위에서 27% 자리 ----------
  const camera = new THREE.PerspectiveCamera(60, 400 / 520, 0.1, 100);
  camera.position.set(0, 3, 0);
  camera.rotation.x = THREE.MathUtils.degToRad(-15);
  camera.updateMatrixWorld();
  const DEPTH = -0.3;                                   // 잉어가 헤엄치는 깊이 (물 아래)
  // 그림 좌표(가로 400 · 세로 520) → 3D 물속 위치
  const ray = new THREE.Raycaster();
  function toWorld(x, y, depth = DEPTH) {
    ray.setFromCamera(new THREE.Vector2(x / 200 - 1, 1 - y / 260), camera);
    const t = (depth - ray.ray.origin.y) / ray.ray.direction.y;
    return ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  }

  // ---------- 2) 빛: 하늘빛(위) + 물빛(아래) + 해(왼쪽 위) → 등에 반짝 하이라이트, 배는 어둡게 = 입체감 ----------
  const hemi = new THREE.HemisphereLight(0xe4f4ff, 0x1d4a40, 1.3);
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.8);
  sun.position.set(-3, 6, 2);
  scene.add(hemi, sun);

  // ---------- 2-1) 3D 연꽃: 앞 그림(연잎) 위에 따로 그리는 캔버스 + 물에 비친 연꽃은 잉어 캔버스(물속)에 ----------
  const lotusCanvas = document.getElementById("lotus3d");
  let lr = null;
  try { lr = new THREE.WebGLRenderer({ canvas: lotusCanvas, alpha: true, antialias: true }); lr.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); lr.setClearColor(0x000000, 0); } catch (e) { lr = null; }
  const lscene = new THREE.Scene();
  const hemi2 = new THREE.HemisphereLight(0xfff6f8, 0xe8c4cc, 1.3), sun2 = sun.clone();   // 연꽃은 아래에서도 밝게 (물빛 반사) → 꽃잎 뒷면이 칙칙하지 않게
  lscene.add(hemi2, sun2);
  const lotus = makeLotus(), refl = makeLotus({ reflect: true });
  refl.root.scale.y = -1;                              // 물 표면(높이 0)을 거울삼아 거꾸로
  lscene.add(lotus.root); scene.add(refl.root);
  lotus.root.visible = refl.root.visible = false;
  // 그림 좌표 ↔ 3D: 화면에 몇 칸으로 보이는지 재서 크기 · 높이를 그림에 맞춤
  const toSvg = (v) => { const p = v.clone().project(camera); return { x: (p.x + 1) * 200, y: (1 - p.y) * 260 }; };
  let lotusStage = -1, opening = null, curOpen = 1;
  // 핀 꽃: 지금 얼마나 폈는지(curOpen) + 남은 꽃잎을 3D 연꽃에 맞춤
  function applyBloom() {
    const petals = +(stage.dataset.petals ?? 1);
    [lotus, refl].forEach((l) => { l.setOpen(curOpen); l.setPetals(petals); });
  }
  function placeLotus(st) {
    lotusStage = st;
    const show = !!lr && st >= 4;
    lotus.root.visible = refl.root.visible = show;
    if (!show) return;
    const B = toWorld(200, 440, 0), ppu = toSvg(B.clone().add(new THREE.Vector3(1, 0, 0))).x - toSvg(B).x;
    const heightAt = (y) => { let lo = 0, hi = 10; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (toSvg(B.clone().add(new THREE.Vector3(0, m, 0))).y > y) lo = m; else hi = m; } return lo; };
    //            꽃 크기(그림 칸)  꽃받침 높이(그림 y)  폈나  초록빛
    const S = { 4: [62, 338, 0, .55], 5: [88, 306, .05, .1], 6: [118, 306, 1, 0] }[Math.min(st, 6)];
    const p = { size: S[0] / ppu, height: heightAt(S[1]), open: S[2], green: S[3] };
    [lotus, refl].forEach((l) => { l.root.position.copy(B); l.shape(p); });
    if (st >= 6) { curOpen = +(stage.dataset.open || 1); applyBloom(); }
  }
  // 처음 피는 순간: 4초 동안 꽃잎이 천천히 펼쳐짐 (app.js가 알려 줌)
  window.addEventListener("lotusbloom", () => { opening = performance.now(); });
  if (lr) { stage.dataset.lotus3d = "1"; window.dispatchEvent(new Event("lotus3dready")); }

  // ---------- 3) 잉어 무늬 그리기 (가로 = 몸 둘레, 세로 = 꼬리→머리) ----------
  // 가로: 0 배 · 1/4 옆 · 1/2 등 · 3/4 옆 · 1 배   /   세로: 위쪽 꼬리 → 아래쪽 머리
  const KINDS = [
    { base: "#f8f2ea", spots: "#e2391f", cap: true },     // 흰 바탕 + 빨강 (머리에 붉은 점)
    { base: "#f07a26", spots: "#c8480f", light: "#ffb86a" }, // 주황
    { base: "#faf5ee", spots: "#f39433", ink: "#26221f" },  // 흰 바탕 + 주황 + 먹점
  ];
  function skin(kind, seed) {
    const W = 256, H = 512, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    let r = seed;                                           // 매번 같은 무늬가 나오게 하는 간단한 주사위
    const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    g.fillStyle = kind.base; g.fillRect(0, 0, W, H);
    if (kind.light) {                                       // 주황 잉어: 머리와 배를 밝게
      const lg = g.createLinearGradient(0, H * .65, 0, H);
      lg.addColorStop(0, "rgba(255,184,106,0)"); lg.addColorStop(1, kind.light);
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
    }
    // 무늬: 등(가로 가운데)을 중심으로 동그라미 여러 개를 겹쳐서 울퉁불퉁한 얼룩
    const blob = (cy, size, color) => {
      g.fillStyle = color;
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.ellipse(W / 2 + (rand() - .5) * size * 1.4, cy + (rand() - .5) * size, size * (.5 + rand() * .5), size * (.4 + rand() * .4), 0, 0, Math.PI * 2);
        g.fill();
      }
    };
    if (kind.light) blob(H * .45, 60, kind.spots);
    else {
      blob(H * .62, 46, kind.spots); blob(H * .38, 40, kind.spots);
      if (rand() > .4) blob(H * .2, 26, kind.spots);
    }
    if (kind.cap) { g.fillStyle = kind.spots; g.beginPath(); g.ellipse(W / 2, H * .86, 26, 22, 0, 0, Math.PI * 2); g.fill(); }
    if (kind.ink) { g.fillStyle = kind.ink; [[.47, .5], [.56, .32], [.42, .7]].forEach(([u, v]) => { g.beginPath(); g.ellipse(W * u, H * v, 9, 12, 0, 0, 7); g.fill(); }); }
    // 배는 하얗게 (가로 양 끝)
    const bg = g.createLinearGradient(0, 0, W, 0);
    bg.addColorStop(0, "rgba(255,255,255,.9)"); bg.addColorStop(.18, "rgba(255,255,255,0)");
    bg.addColorStop(.82, "rgba(255,255,255,0)"); bg.addColorStop(1, "rgba(255,255,255,.9)");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // 비늘: 반달 모양을 벽돌처럼 엇갈려 반복 (머리 쪽 아래 15%는 비늘 없음)
    g.strokeStyle = "rgba(60,20,0,.16)"; g.lineWidth = 1.4;
    for (let y = 0; y < H * .82; y += 9) {
      for (let x = ((y / 9) % 2) * 6; x < W; x += 12) { g.beginPath(); g.arc(x, y, 6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // ---------- 4) 몸이 S자로 흔들리게: 셰이더에 "물결" 계산을 끼워 넣음 ----------
  // 코(앞)는 거의 안 흔들리고 꼬리로 갈수록 크게 흔들림
  function addSwim(mat, offsetX, u) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = u.time; sh.uniforms.uAmp = u.amp;
      sh.vertexShader = "uniform float uTime; uniform float uAmp;\n" + sh.vertexShader.replace("#include <begin_vertex>",
        `#include <begin_vertex>
         float bx = transformed.x + ${offsetX.toFixed(2)};
         float s = clamp((0.8 - bx) / 1.6, 0.0, 1.6);
         transformed.z += sin(bx * 3.6 + uTime) * uAmp * s * s;`);
    };
  }

  // 몸 모양: 공(구)을 길게 늘인 뒤, 머리는 둥글게 · 꼬리 쪽은 가늘게 다듬음
  function bodyGeometry() {
    const geo = new THREE.SphereGeometry(1, 56, 28);
    geo.rotateZ(Math.PI / 2);                               // 길이 방향을 x축으로 (꼬리 -x · 머리 +x)
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const len = Math.hypot(y, z) || 1, s = (t + 1) / 2;   // s: 0 꼬리 ~ 1 코
      const R = s > .62 ? Math.sqrt(Math.max(0, 1 - ((s - .62) / .38) ** 2))
                        : .28 + .72 * Math.sin((s / .62) * Math.PI / 2) ** 1.2;   // 꼬리자루도 너무 가늘지 않게
      const dy = y / len, dz = z / len;
      p.setXYZ(i, t * .8, dy * R * (dy > 0 ? .2 : .15), dz * R * .17);   // 등은 볼록, 배는 조금 납작
    }
    geo.computeVertexNormals();
    return geo;
  }
  const BODY = bodyGeometry();
  // 지느러미 모양 (납작한 판)
  function finGeometry(draw) { const s = new THREE.Shape(); draw(s); const g = new THREE.ShapeGeometry(s, 16); g.rotateX(-Math.PI / 2); return g; }
  const TAIL = finGeometry((s) => {                        // 하늘하늘한 두 갈래 꼬리
    s.moveTo(.16, 0);                                       // 몸 안쪽부터 시작해서 몸과 딱 붙어 보이게
    s.bezierCurveTo(.02, .05, -.25, .3, -.58, .36); s.bezierCurveTo(-.44, .18, -.4, .06, -.47, 0);
    s.bezierCurveTo(-.4, -.06, -.44, -.18, -.58, -.36); s.bezierCurveTo(-.25, -.3, .02, -.05, .16, 0);
  });
  const PEC = finGeometry((s) => {                         // 가슴지느러미 (부채꼴)
    s.moveTo(0, 0); s.bezierCurveTo(-.05, .1, -.2, .22, -.3, .2); s.bezierCurveTo(-.24, .1, -.14, .02, 0, 0);
  });
  const DORSAL = (() => {                                   // 등지느러미 (등 위에 세운 얇은 판)
    const s = new THREE.Shape();
    s.moveTo(.3, 0); s.bezierCurveTo(.2, .1, -.1, .09, -.32, .05); s.lineTo(-.32, 0); s.lineTo(.3, 0);
    return new THREE.ShapeGeometry(s, 12);
  })();

  // 바닥에 지는 그림자 (가운데 진하고 가장자리 흐린 타원)
  const shadowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), rg = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    rg.addColorStop(0, "rgba(0,20,15,.55)"); rg.addColorStop(1, "rgba(0,20,15,0)");
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();

  // ---------- 5) 잉어 한 마리 만들기 ----------
  function makeKoi(k) {
    const kind = KINDS[k], u = { time: { value: Math.random() * 10 }, amp: { value: .1 } };
    const fish = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ map: skin(kind, 17 + k * 31), roughness: .38, metalness: .08, transparent: true, opacity: .93 });
    addSwim(bodyMat, 0, u);
    fish.add(new THREE.Mesh(BODY, bodyMat));
    const finColor = kind.light ? 0xffc89a : 0xfff4ec;   // 지느러미: 그늘에서도 회색으로 안 보이게 살짝 스스로 빛남(emissive)
    const finMat = (op, off) => { const m = new THREE.MeshStandardMaterial({ color: finColor, emissive: finColor, emissiveIntensity: .35, transparent: true, opacity: op, side: THREE.DoubleSide, roughness: .6, depthWrite: false }); addSwim(m, off, u); return m; };
    const tail = new THREE.Mesh(TAIL, finMat(.75, -.74)); tail.position.set(-.74, 0, 0); fish.add(tail);
    const dorsal = new THREE.Mesh(DORSAL, finMat(.45, 0)); dorsal.position.set(0, .17, 0); fish.add(dorsal);
    const pecs = [1, -1].map((side) => {
      const f = new THREE.Mesh(PEC, finMat(.55, .3)); f.position.set(.32, -.04, .12 * side); f.scale.z = side; fish.add(f); return f;
    });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .2 });
    [1, -1].forEach((side) => { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), eyeMat); e.position.set(.66, .05, .085 * side); fish.add(e); });
    fish.scale.setScalar(.6);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .9), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .8 }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(fish, shadow);
    return { fish, shadow, pecs, u, heading: Math.random() * 6, speed: .35, wp: 0, feedUntil: 0, food: null };
  }

  // 헤엄치는 길: 그림 좌표로 점을 찍고 3D 물속 위치로 바꿈 (차례로 들렀다가 처음으로)
  const ROUTES = [
    [[80, 400], [200, 420], [320, 395], [340, 470], [200, 495], [70, 470]],
    [[300, 380], [160, 385], [100, 440], [250, 470], [350, 430]],
    [[200, 375], [340, 400], [270, 490], [120, 495], [50, 430]],
  ].map((r) => r.map(([x, y]) => toWorld(x, y)));
  const kois = [0, 1, 2].map((k) => {
    const o = makeKoi(k), start = ROUTES[k][0];
    o.fish.position.copy(start);
    return o;
  });

  // 물고기 밥: 밥이 떨어진 곳으로 잉어들이 헤엄쳐 와요 (6초 동안)
  window.addEventListener("koifeed", (e) => {
    const p = toWorld(e.detail.x, e.detail.y, DEPTH + .05);
    kois.forEach((o, i) => { o.food = p.clone().add(new THREE.Vector3((i - 1) * .25, 0, (i % 2) * .2)); o.feedUntil = performance.now() + 6000; });
  });

  // ---------- 6) 매 순간 움직이기 ----------
  const clock = new THREE.Clock();
  let lastLook = 0;
  function frame() {
    const dt = Math.min(clock.getDelta(), .05), now = performance.now();
    const count = +(stage.dataset.koi || 1);
    if (now - lastLook > 1000) { lastLook = now; light(); resize(); }
    if (+(stage.dataset.lotus || 0) !== lotusStage) placeLotus(+(stage.dataset.lotus || 0));
    else if (lotusStage >= 6 && now === lastLook && opening === null) applyBloom();   // 1초마다: 꽃잎 수가 바뀌었으면 맞춤
    if (lotus.root.visible) {
      // 바람에 살랑: 밑동을 축으로 아주 조금 기우뚱
      const sw = Math.sin(now / 1300) * .03, sw2 = Math.sin(now / 1900 + 1) * .02;
      lotus.root.rotation.set(sw2, 0, sw); refl.root.rotation.set(-sw2, 0, -sw);
      const goal = +(stage.dataset.open || 1);
      if (opening !== null) {                        // 처음 피는 장면: 4초 동안 닫힌 봉오리 → 지금 시간에 맞는 만큼 펼침
        const p = Math.min(1, (now - opening) / 4000);
        curOpen = .05 + (goal - .05) * (1 - (1 - p) ** 3);
        applyBloom();
        if (p >= 1) opening = null;
      } else if (lotusStage >= 6 && Math.abs(goal - curOpen) > .002) {   // 시간이 흐르면 아주 천천히 피고 오므림
        curOpen += (goal - curOpen) * Math.min(1, dt * .5);
        applyBloom();
      }
    }
    kois.forEach((o, i) => {
      const show = i < count;
      o.fish.visible = o.shadow.visible = show;
      if (!show) return;
      // 어디로 갈지: 밥이 있으면 밥으로, 아니면 다음 들를 곳으로
      const feeding = now < o.feedUntil, route = ROUTES[i];
      const target = feeding ? o.food : route[o.wp];
      const dx = target.x - o.fish.position.x, dz = target.z - o.fish.position.z, dist = Math.hypot(dx, dz);
      if (!feeding && dist < .35) o.wp = (o.wp + 1) % route.length;
      // 방향 틀기: 목표 쪽으로 천천히 돌아감 (휙 돌지 않게)
      const want = Math.atan2(-dz, dx);
      let diff = ((want - o.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      o.heading += THREE.MathUtils.clamp(diff, -1.4 * dt, 1.4 * dt);
      // 빠르기: 밥 먹으러 갈 땐 빠르게, 밥 앞에선 멈칫
      const goal = feeding ? (dist < .25 ? .05 : .7) : .32;
      o.speed += (goal - o.speed) * dt * 1.5;
      o.fish.position.x += Math.cos(o.heading) * o.speed * dt;
      o.fish.position.z -= Math.sin(o.heading) * o.speed * dt;
      o.fish.rotation.y = o.heading;
      o.fish.rotation.z = Math.sin(now / 900 + i) * .04;            // 살짝 위아래로 기우뚱
      // 꼬리 흔들기: 빨리 헤엄칠수록 빠르고 크게
      o.u.time.value += dt * (4 + o.speed * 9);
      o.u.amp.value = .07 + o.speed * .12 + Math.abs(diff) * .05;
      o.pecs.forEach((f, s) => { f.rotation.y = (s ? -1 : 1) * (.3 + Math.sin(o.u.time.value * .5) * .25); });
      // 그림자: 바닥(깊은 곳)에 해 반대쪽으로 비스듬히
      o.shadow.position.set(o.fish.position.x + .2, DEPTH - .5, o.fish.position.z + .15);
      o.shadow.rotation.z = o.heading;
    });
    renderer.render(scene, camera);
    // 연꽃이 아직 없을 땐(씨앗~잎) 연꽃 캔버스를 아예 숨김 → 빈 캔버스가 검게 덮는 일 없게
    lotusCanvas.style.display = lr && lotus.root.visible ? "" : "none";
    if (lr && lotus.root.visible) lr.render(lscene, camera);
    requestAnimationFrame(frame);
  }
  // 시간 · 날씨에 맞춰 빛 바꾸기 (#stage에 붙은 이름표를 봄)
  function light() {
    const c = stage.classList;
    const dim = c.contains("rain") ? .55 : c.contains("cloudy") ? .75 : 1;
    if (c.contains("night")) { hemi.intensity = .55; sun.intensity = .5; sun.color.set(0xbcd0ff); }
    else if (c.contains("evening")) { hemi.intensity = 1.1 * dim; sun.intensity = 1.5 * dim; sun.color.set(0xffc08a); }
    else { hemi.intensity = 1.3 * dim; sun.intensity = (c.contains("beam") ? 2.6 : 1.8) * dim; sun.color.set(0xfff0d6); }
    // 연꽃 쪽 빛도 똑같이 + 밤엔 꽃잎이 혼자 빛나지 않게
    hemi2.intensity = hemi.intensity * 1.1; sun2.intensity = sun.intensity; sun2.color.copy(sun.color);
    const k = c.contains("night") ? .2 : 1;
    lotus.glow(k); refl.glow(k);
  }
  // 화면 크기가 바뀌면 캔버스도 맞춤
  let lastW = 0, lastH = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h && (w !== lastW || h !== lastH)) { lastW = w; lastH = h; renderer.setSize(w, h, false); if (lr) lr.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); lotusStage = -1; }
  }
  resize(); light(); frame();
}
