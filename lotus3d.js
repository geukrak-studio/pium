// ===== 극락 피우기: 3D 연꽃 =====
// 원리: 꽃잎 하나 = 숟가락처럼 오목하게 휜 얇은 판. 이걸 3겹(바깥 8장 · 가운데 8장 · 안쪽 6장)으로 빙 둘러 붙여요
//   · "얼마나 폈나(0~1)"에 따라 꽃잎이 바깥으로 눕는 각도가 바뀜 → 0이면 꼭 오므린 봉오리, 1이면 활짝 핀 꽃
//   · 꽃잎 그림(아래 흰빛 → 끝 진분홍 + 잎맥)은 코드로 그려서 입혀요
//   · 가운데에는 노란 연밥(씨방)과 수술이 있고, 꽃이 필 때만 보여요
import * as THREE from "./three.module.min.js";

// 꽃잎 그림: 아래(꽃 안쪽)는 크림빛 흰색 → 위(꽃잎 끝)로 갈수록 진한 분홍, 가는 잎맥이 부채처럼 퍼짐
function petalTexture() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#fffaf2"); grad.addColorStop(.4, "#fde6ee");
  grad.addColorStop(.75, "#f8b3cb"); grad.addColorStop(1, "#ee7ca2");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "rgba(214,80,120,.28)"; g.lineWidth = 1.2;
  for (let i = -6; i <= 6; i++) {                       // 잎맥: 밑동 가운데에서 끝으로 부채꼴
    g.beginPath(); g.moveTo(64, 256);
    g.quadraticCurveTo(64 + i * 7, 150, 64 + i * 9.5, 10); g.stroke();
  }
  // 꽃잎 가장자리는 조금 더 진하게 → 겹친 꽃잎끼리 경계가 또렷해짐
  const rim = g.createLinearGradient(0, 0, 128, 0);
  rim.addColorStop(0, "rgba(220,70,120,.45)"); rim.addColorStop(.18, "rgba(220,70,120,0)");
  rim.addColorStop(.82, "rgba(220,70,120,0)"); rim.addColorStop(1, "rgba(220,70,120,.45)");
  g.fillStyle = rim; g.fillRect(0, 0, 128, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 꽃잎 모양: 세로(u) 0 밑동 → 1 끝, 가로(v) -1 ~ 1
//   폭은 가운데가 가장 넓고 끝은 뾰족 · 양옆이 안쪽(+z)으로 휘어 오목 · 끝도 살짝 안쪽으로 오므림
function petalGeometry() {
  const U = 18, V = 14, pos = [], uv = [], idx = [];
  for (let i = 0; i <= U; i++) {
    const u = i / U, half = .33 * Math.pow(Math.sin(Math.PI * Math.min(u * 1.02, 1)), .7) * (1 - .2 * u) + .015 * (1 - u);   // 넓은 달걀 모양 + 짧고 살짝 뾰족한 끝
    for (let k = 0; k <= V; k++) {
      const v = k / V * 2 - 1;
      pos.push(v * half, u, v * v * half * 1.0 + u * u * .2);   // 배 모양으로 오목 + 끝이 안쪽으로 오므림
      uv.push(v * .5 + .5, u);
    }
  }
  for (let i = 0; i < U; i++) for (let k = 0; k < V; k++) {
    const a = i * (V + 1) + k, b = a + V + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

// [장수, 길이, 다 폈을 때 눕는 각도, 오므렸을 때 각도, 돌려 놓는 각도]
// 바깥 겹은 넓게 눕고 · 안쪽 겹은 짧고 서 있게 → 가운데 노란 연밥이 살짝 보이는 진짜 연꽃 모양
const RINGS = [[8, 1.0, 64, 6, 0], [8, .85, 38, 4, 22.5], [5, .62, 16, 2, 10]];

// 연꽃 하나 만들기. reflect: 물에 비친 것(반투명)
export function makeLotus({ reflect = false } = {}) {
  const root = new THREE.Group();          // 밑동(물에 닿은 곳) 기준 · 흔들림은 여기서
  const head = new THREE.Group();          // 꽃(봉오리) 부분
  head.rotation.x = .38;                   // 꽃을 카메라 쪽으로 살짝 기울임 → 위에서 내려다봐도 꽃잎 옆모습이 보여요
  root.add(head);
  const tex = petalTexture(), geo = petalGeometry();
  const petalMat = new THREE.MeshStandardMaterial({
    map: tex, side: THREE.DoubleSide, roughness: .6, metalness: 0,
    emissive: new THREE.Color("#ff9cbc"), emissiveIntensity: .18,      // 햇빛이 꽃잎을 살짝 비쳐 나오는 느낌
    transparent: reflect, opacity: reflect ? .28 : 1, depthWrite: !reflect,
  });
  // 겹마다 색을 살짝 다르게: 바깥은 조금 진하게 · 안쪽은 밝게 → 겹친 꽃잎이 뭉개지지 않고 층이 보여요
  const RING_TINT = ["#fbdbe5", "#fff0f4", "#ffffff"];
  const ringMats = RING_TINT.map(() => petalMat.clone());
  const petals = [];
  RINGS.forEach(([n, len, open, closed, turn], r) => {
    for (let i = 0; i < n; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.order = "YXZ";
      pivot.rotation.y = THREE.MathUtils.degToRad(turn + i * 360 / n);
      const m = new THREE.Mesh(geo, ringMats[r]);
      m.scale.setScalar(len);
      m.position.z = -.06;                    // 밑동을 가운데에서 살짝 바깥에
      pivot.add(m); head.add(pivot);
      petals.push({ pivot, open, closed, ring: r, jitter: (Math.sin(i * 7.3 + r) * 4) });
    }
  });
  // 연밥(씨방) + 수술: 꽃이 펴야 보임
  const podMat = new THREE.MeshStandardMaterial({ color: "#d8d35a", roughness: .7, transparent: reflect, opacity: reflect ? .28 : 1 });
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(.17, .11, .14, 24), podMat);
  pod.position.y = .12; head.add(pod);
  const holeMat = new THREE.MeshStandardMaterial({ color: "#9a9a3a", roughness: .9 });
  for (let i = 0; i < 9; i++) {                             // 연밥 위 씨앗 구멍
    const a = i * 2.4, rr = i ? .09 : 0;
    const h = new THREE.Mesh(new THREE.CircleGeometry(.022, 10), holeMat);
    h.rotation.x = -Math.PI / 2; h.position.set(Math.cos(a) * rr, .071, Math.sin(a) * rr); pod.add(h);   // 연밥에 붙여서 연밥이 커지면 같이 커짐
  }
  const stamenMat = new THREE.MeshStandardMaterial({ color: "#f3c54a", roughness: .6, emissive: "#a06a00", emissiveIntensity: .2 });
  const stamenGeo = new THREE.CylinderGeometry(.008, .006, .22, 4);
  const stamens = new THREE.Group();
  for (let i = 0; i < 36; i++) {
    const s = new THREE.Mesh(stamenGeo, stamenMat), a = i / 36 * Math.PI * 2;
    s.position.set(Math.cos(a) * .2, .12, Math.sin(a) * .2);
    s.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5);
    stamens.add(s);
  }
  head.add(stamens);
  if (reflect) { holeMat.visible = false; stamenMat.transparent = true; stamenMat.opacity = .28; }

  // 줄기: 밑동에서 꽃까지 살짝 휜 초록 관
  const stemMat = new THREE.MeshStandardMaterial({ color: "#5f9a4a", roughness: .7, transparent: reflect, opacity: reflect ? .28 : 1 });
  let stem = null;
  function setStem(h, r) {
    if (stem) { root.remove(stem); stem.geometry.dispose(); }
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -.2, 0), new THREE.Vector3(.04 * h, h * .35, 0),
      new THREE.Vector3(-.03 * h, h * .7, 0), new THREE.Vector3(0, h, 0)]);
    stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 8), stemMat);
    root.add(stem);
  }

  // 단계에 맞추기: size 꽃 크기 · height 줄기 높이 · open 얼마나 폈나 · bud 봉오리 색(초록 섞임 0~1)
  function shape({ size, height, open, green }) {
    setStem(height, size * .045);
    head.position.y = height;
    head.scale.setScalar(size);
    ringMats.forEach((m, r) => m.color.set(RING_TINT[r]).lerp(new THREE.Color("#b9d68e"), green));   // 어린 봉오리는 초록빛
    setOpen(open);
  }
  function setOpen(o) {
    petals.forEach((p) => {
      const deg = p.closed + (p.open + p.jitter - p.closed) * o;
      p.pivot.rotation.x = -THREE.MathUtils.degToRad(deg);
    });
    pod.visible = stamens.visible = o > .35;
    stamens.scale.setScalar(Math.max(.01, (o - .35) / .65));
  }
  // 꽃잎이 지기: frac = 남은 꽃잎 비율 (1 다 있음 → 0 하나도 없음). 바깥 꽃잎부터, 여기저기 하나씩 떨어짐
  //   꽃잎이 다 지면 연밥만 남아요: 수술은 사라지고 연밥이 커지며 초록빛으로 익어 감
  const dropOrder = petals.map((p, i) => i).sort((a, b) => (petals[b].ring - petals[a].ring) || (Math.sin(a * 12.9) - Math.sin(b * 12.9))).reverse();
  function setPetals(frac) {
    const gone = Math.round((1 - frac) * petals.length);
    petals.forEach((p) => { p.pivot.visible = true; });
    dropOrder.slice(0, gone).forEach((i) => { petals[i].pivot.visible = false; });
    const podOnly = frac <= 0;
    pod.scale.setScalar(podOnly ? 1.5 : 1);
    podMat.color.set(podOnly ? "#a8b65a" : "#d8d35a");
    if (podOnly) { pod.visible = true; stamens.visible = false; }
  }
  // 빛 세기에 따라 "비쳐 나오는 빛"도 같이 줄임 (밤에 혼자 빛나지 않게)
  function glow(k) { ringMats.forEach((m) => { m.emissiveIntensity = .18 * k; }); stamenMat.emissiveIntensity = .2 * k; }
  return { root, shape, setOpen, setPetals, glow };
}
