// ===== 극락 피우기: 두뇌 (동작) =====
// 큰 흐름: 날마다 돌봄 3가지 → 다음 날(진짜 날짜) 한 단계 자람 → 7단계째에 연꽃이 핌
(() => {
  const $ = (s) => document.querySelector(s);
  const NS = "http://www.w3.org/2000/svg";
  const stage = $("#stage"), extra = $("#extra"), ripples = $("#ripples");

  // ---------- 1) 기억하기: 게임 상태를 브라우저에 저장 (껐다 켜도 이어짐) ----------
  const KEY = "lotus-game";
  const STAGES = ["씨앗", "새싹", "첫 잎", "잎 둘", "꽃봉오리", "큰 봉오리", "활짝 핀 연꽃"];
  const WEATHER = { sunny: "맑음", cloudy: "흐림", rain: "비" };
  // 오늘이 "몇 번째 날"인지 숫자로 (날짜 빼기를 쉽게 하려고)
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000; };
  const fresh = () => ({ day: 1, stage: 0, care: [], missed: 0, weather: "sunny", last: today(), flowers: 0 });
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s.stage === "number") return s; } catch (e) {}
    return fresh();
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));
  let S = load();

  // ---------- 2) 하루 넘기기: 어제 3가지 이상 돌봤으면 자라고, 아니면 "못 돌본 날"이 늘어남 ----------
  // 날씨: 대부분 맑음(70%) · 가끔 흐림(18%) · 비는 드물게(12%), 그리고 이틀 연속 비는 안 와요
  function pickWeather() {
    const r = Math.random(), w = r < 0.7 ? "sunny" : r < 0.88 ? "cloudy" : "rain";
    return w === "rain" && S.weather === "rain" ? "sunny" : w;
  }
  function passDays(n) {
    for (let i = 0; i < n; i++) {
      if (S.stage >= 6) S.bloomAge = (S.bloomAge || 0) + 1;   // 핀 꽃은 돌봄과 상관없이 하루하루 나이를 먹음 (3일 피고 짐)
      else if (S.care.length >= 3) { S.stage++; S.missed = 0; if (S.stage === 6) S.bloomAge = 0; }
      else S.missed++;
      S.care = [];
      S.day++;
    }
    S.weather = pickWeather();                    // 날마다 날씨가 새로 정해짐
    if (S.weather === "rain") S.care.push("water"); // 비 오는 날은 비가 물을 줘서 돌봄 하나가 저절로 채워짐
    save();
  }
  // 한 번만: 지금 비 오는 날이면 맑게 바꿔 줌 (맑은 날을 먼저 보고 싶다고 해서)
  if (!localStorage.getItem("lotus-sunny-once2")) {
    localStorage.setItem("lotus-sunny-once2", "1");
    if (S.weather === "rain") { S.weather = "sunny"; S.care = S.care.filter((c) => c !== "water"); save(); }
  }
  const before = S.stage;
  const gap = today() - S.last;
  if (gap !== 0) { S.last = today(); if (gap > 0) passDays(Math.min(gap, 30)); else save(); }

  // ---------- 3) 시간대: 진짜 시계에 맞춰 아침 · 낮 · 저녁 · 밤 ----------
  let forceDay = false;        // 연습용: 잠깐 "맑은 낮"으로 보기 (다시 들어오면 늘 진짜 시간으로 돌아옴)
  function timeOfDay() {
    if (forceDay) return "day";
    const h = new Date().getHours();
    return h >= 5 && h < 10 ? "morning" : h >= 10 && h < 17 ? "day" : h >= 17 && h < 20 ? "evening" : "night";
  }

  // ---------- 4) 그리기: 낮은 시점에서 가까이 본 연꽃 (사진 느낌) ----------
  // 사진처럼 보이는 비밀: ① 멀수록 작고 흐리고 뿌옇게  ② 주인공(연꽃)만 또렷하게  ③ 카메라 바로 앞은 크게 흐리게
  const rad = (deg) => deg * Math.PI / 180;
  const WATER_Y = 440;         // 연꽃 줄기가 물에서 올라오는 높이
  const rnd = (a, b) => a + Math.random() * (b - a);
  let seed = 7;                                    // 밭 모양이 매번 같게 나오는 주사위
  const srnd = (a, b) => { seed = (seed * 9301 + 49297) % 233280; return a + (seed / 233280) * (b - a); };
  // 연잎(위에서 본 모양): V자로 파인 동그라미 + 잎맥 + 그림자
  function padShape(cx, cy, r, notch, yellow) {
    const p = (deg) => `${(cx + r * Math.cos(rad(deg))).toFixed(1)} ${(cy + r * Math.sin(rad(deg))).toFixed(1)}`;
    const d = `M${cx} ${cy}L${p(notch + 10)}A${r} ${r} 0 1 1 ${p(notch - 10)}Z`;
    let veins = "";
    for (let k = 1; k < 12; k++) {
      const a = rad(notch + 10 + k * 340 / 12);
      veins += `M${cx} ${cy}l${(r * .86 * Math.cos(a)).toFixed(1)} ${(r * .86 * Math.sin(a)).toFixed(1)}`;
    }
    return `<path d="${d}" transform="translate(3 9)" fill="#0b2a22" opacity=".25"/>` +
      `<path d="${d}" fill="url(#${yellow ? "padY" : "padG"})" stroke="#2f5e29" stroke-width="2"/>` +
      `<path d="${veins}" stroke="rgba(235,255,205,.35)" stroke-width="1.4" fill="none"/>`;
  }
  // 물에 뜬 연잎: 위에서 본 모양을 세로로 납작하게 눌러서 "비스듬히" 보이게
  const pad = (cx, cy, r, notch, yellow) =>
    `<g transform="translate(${cx} ${cy}) scale(1 .3) translate(${-cx} ${-cy})">${padShape(cx, cy, r, notch, yellow)}</g>`;
  // 옆에서 본 연잎 밭의 잎 하나: 오목한 컵 모양 (윗면 · 안쪽 그늘 · 아랫면) + 줄기
  function fieldLeaf(x, y, r, tilt, c, groundY, flat = 0.3) {   // flat: 멀수록 납작하게 (낮은 시점)
    const ry = r * flat;
    return `<path d="M${x} ${y}V${groundY}" stroke="${c[3]}" stroke-width="${Math.max(1, r * .06).toFixed(1)}"/>` +
      `<g transform="rotate(${tilt.toFixed(1)} ${x} ${y})">` +
      `<ellipse cx="${x}" cy="${(y + ry * .45).toFixed(1)}" rx="${(r * .97).toFixed(1)}" ry="${(ry * .9).toFixed(1)}" fill="${c[2]}"/>` +
      `<ellipse cx="${x}" cy="${y}" rx="${r.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${c[0]}"/>` +
      `<ellipse cx="${x}" cy="${(y + ry * .18).toFixed(1)}" rx="${(r * .78).toFixed(1)}" ry="${(ry * .62).toFixed(1)}" fill="${c[1]}"/></g>`;
  }
  // 줄기: 물에서 (x1, y1)까지 살짝 휘어 올라감
  const stem = (x0, x1, y1, w = 6) =>
    `<path d="M${x0} ${WATER_Y + 4}Q${(x0 + x1) / 2 + 10} ${(WATER_Y + y1) / 2} ${x1} ${y1}" stroke="url(#stemG)" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  // 물 위로 솟은 연잎: 우산처럼 펼쳐진 잎 (아랫면이 살짝 보임)
  function tallLeaf(x, y, r, tilt) {
    let veins = "";
    for (let k = 0; k < 16; k++) { const a = rad(k * 360 / 16); veins += `M${x} ${y}l${(r * .9 * Math.cos(a)).toFixed(1)} ${(r * .3 * Math.sin(a)).toFixed(1)}`; }
    return `<g transform="rotate(${tilt} ${x} ${y})">` +
      `<ellipse cx="${x}" cy="${y + 6}" rx="${r}" ry="${r * .34}" fill="#35662c"/>` +
      `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .32}" fill="url(#padG)" stroke="#2f5e29" stroke-width="1.5"/>` +
      `<ellipse cx="${x}" cy="${y + 3}" rx="${r * .75}" ry="${r * .2}" fill="rgba(40,90,40,.25)"/>` +
      `<path d="${veins}" stroke="rgba(235,255,205,.35)" stroke-width="1.2"/>` +
      `<ellipse cx="${x}" cy="${y}" rx="${r * .1}" ry="${r * .04}" fill="#c9e39a"/></g>`;
  }
  // 돌돌 말린 새잎 (물 위로 갓 올라온 잎)
  const curl = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="M0 0C-9 -6 -10 -24 2 -30C12 -26 10 -14 2 -12C-2 -14 -1 -20 3 -21" fill="#8bc86a" stroke="#4e8a3e" stroke-width="1.5"/></g>`;
  // 꽃봉오리: 물방울 모양 + 꽃잎 겹친 선 + 아래 초록 꽃받침
  function bud(x, y, s, pink) {
    const d = "M0 0C-30 -8 -34 -62 0 -104C34 -62 30 -8 0 0Z";
    return `<g transform="translate(${x} ${y}) scale(${s})">` +
      `<path d="${d}" fill="url(#${pink ? "budPink" : "budG"})" stroke="rgba(150,60,90,.3)" stroke-width="1.5"/>` +
      `<path d="M-2 -2C-22 -24 -16 -74 0 -104M4 -2C24 -26 16 -74 0 -104" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.8"/>` +
      `<path d="M-6 0C-26 -6 -30 -28 -22 -40M6 0C26 -6 30 -28 22 -40" stroke="#5f9a45" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
  }
  // 꽃잎 한 장: 넓고 끝이 뾰족 + 가는 잎맥 여러 줄 (진짜 연꽃잎처럼)
  const PETAL = "M0 0C-28 -12 -32 -66 0 -98C32 -66 28 -12 0 0Z";
  const VEIN = "M0 -6V-88M-1 -8C-10 -30 -13 -60 -7 -82M1 -8C10 -30 13 -60 7 -82M-2 -8C-17 -28 -21 -52 -15 -70M2 -8C17 -28 21 -52 15 -70";
  const pet = (x, y, deg, sx, sy, fill) =>
    `<g transform="translate(${x} ${y}) rotate(${deg.toFixed(1)}) scale(${sx} ${sy})"><path d="${PETAL}" fill="${fill}" stroke="rgba(200,70,110,.25)" stroke-width="1"/>` +
    `<path d="${VEIN}" stroke="rgba(205,80,120,.18)" stroke-width=".8" fill="none"/></g>`;
  // 활짝 핀 연꽃 (f: 0 = 오므림 ~ 1 = 활짝, k: 크기). 뒷줄 → 옆 → 꽃술 → 앞줄 순서로 쌓아서 "컵" 모양
  function flower(cx, cy, f, k = 1.45) {
    let g = "";
    [-60, -36, -12, 12, 36, 60].forEach((a) => { g += pet(cx, cy, a * f, .95 * k, .95 * k, "url(#petalBack)"); });
    [-102, 102].forEach((a) => { g += pet(cx, cy + 8 * k, a * f, .9 * k, .78 * k, "url(#petal)"); });
    [-80, 80].forEach((a) => { g += pet(cx, cy + 5 * k, a * f, .92 * k, .9 * k, "url(#petal)"); });
    if (f > .5) {                                   // 가운데 연밥과 노란 꽃술 (꽃이 열려야 보임)
      const py = cy - 20 * k, rx = 24 * k, ry = 9 * k;
      let st = "";
      for (let n = 0; n < 40; n++) {
        const a = rad(n * 360 / 40), x = cx + (rx + 5 * k) * Math.cos(a), y = py + 4 * k + (ry + 2 * k) * Math.sin(a);
        st += `M${x.toFixed(1)} ${y.toFixed(1)}l${(3 * k * Math.cos(a)).toFixed(1)} ${(-8 * k).toFixed(1)}`;
      }
      g += `<g opacity="${Math.min(1, (f - .5) * 3).toFixed(2)}"><path d="${st}" stroke="#f4c542" stroke-width="${2 * k}" stroke-linecap="round"/>` +
        `<path d="M${cx - rx} ${py}v${9 * k}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-9 * k}Z" fill="#b9ae48"/>` +
        `<ellipse cx="${cx}" cy="${py}" rx="${rx}" ry="${ry}" fill="#e3d86e" stroke="#c2b24a"/>`;
      [[0, 0], [-10, -2], [10, -2], [-14, 3], [14, 3], [-5, 4], [6, 4], [0, -5]].forEach(([dx, dy]) => {
        g += `<ellipse cx="${cx + dx * k}" cy="${py + dy * k}" rx="${2.2 * k}" ry="${1.2 * k}" fill="#8f8128"/>`;
      });
      g += `</g>`;
    }
    [-50, -20, 20, 50].forEach((a) => { g += pet(cx, cy + 12 * k, a * f, .85 * k, .6 * k, "url(#petalFront)"); });
    g += pet(cx, cy + 14 * k, 0, .8 * k, .45 * k, "url(#petalFront)");
    return g;
  }
  function drawLotus(f = 1) {
    const st = S.stage;
    let pads = "", up = "";
    if (st === 0) {                                   // 물속 씨앗: 물결 동그라미만 살짝
      pads = `<ellipse cx="200" cy="452" rx="9" ry="4" fill="#6b4a2e" opacity=".45"/>` +
             `<ellipse cx="200" cy="450" rx="26" ry="7" fill="none" stroke="rgba(255,255,255,.35)"/>`;
    }
    if (st === 1) { pads = `<ellipse cx="200" cy="442" rx="24" ry="6" fill="none" stroke="rgba(255,255,255,.4)"/>`; up = stem(200, 202, 408, 5) + curl(202, 410, 1.2); }
    if (st >= 2) pads += pad(140, 452, 74, 40);
    if (st === 2) up = stem(205, 210, 372, 5.5) + curl(210, 374, 1.6);
    if (st >= 3) { pads += pad(285, 464, 56, 200); up = stem(236, 272, 352, 6) + tallLeaf(272, 352, 76, -8); }
    if (st === 3) up += stem(200, 196, 396, 5) + curl(196, 398, 1.3);
    if (st >= 5) pads += pad(95, 492, 44, -30, true);
    // 봉오리 · 꽃은 3D로 그려요 (lotus3d.js). 3D가 안 되는 기기에서만 그림으로 대신 그림
    const flat = stage.dataset.lotus3d !== "1";
    if (flat && st === 4) up += stem(200, 196, 300, 6.5) + bud(196, 304, .6, false);
    if (flat && st === 5) up += stem(200, 196, 250, 7.5) + bud(196, 256, 1.05, true);
    if (flat && st >= 6) up += stem(200, 198, 262, 8) + flower(198, 266, f);
    $("#lotusPads").innerHTML = pads;
    $("#lotusUp").innerHTML = up;
  }
  // 뒤쪽 흐린 꽃 · 봉오리: 주인공 연꽃과 같이 자라요 (주인공이 피기 전엔 뒤도 봉오리, 주인공이 피면 뒤도 몇 송이 핌)
  // 줄기 밑동(물에 닿은 곳)이 위쪽일수록 멀리 있으니 작게
  let midStage = -1;
  function drawMidFlowers() {
    if (midStage === S.stage) return;
    midStage = S.stage;
    let g = "";
    if (S.stage >= 3) {
      [[60, 262, 1], [330, 252, 0], [118, 296, 0], [300, 300, 1], [210, 248, 0]].forEach(([x, base, canOpen]) => {
        const d = (base - 158) / 200, k = 0.1 + d * 0.22, y = base - 30 - d * 50;
        g += `<path d="M${x} ${y.toFixed(0)}V${base}" stroke="#5d8f4c" stroke-width="${(1 + d * 2).toFixed(1)}"/>`;
        g += canOpen && S.stage >= 6 ? `<g transform="translate(${x} ${y.toFixed(0)}) scale(${k.toFixed(2)})">${flower(0, 0, 1, 1)}</g>`
                                     : bud(x, y + 2, k * (S.stage >= 5 ? .9 : .6), S.stage >= 5);
      });
    }
    $("#midFlowers").innerHTML = g;
    // 아주 먼 꽃: 봉오리 단계부터 작은 점으로 보이고, 주인공이 필 때 같이 핌
    let f = "";
    if (S.stage >= 4) {
      seed = 99;
      for (let i = 0; i < 9; i++) {
        const x = srnd(20, 380), y = srnd(162, 205);
        f += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}V${(y + 10).toFixed(0)}" stroke="#7da588"/>` +
          (S.stage >= 6 ? `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="3.6" ry="2.6" fill="#f2a9c0"/>`          // 핀 꽃: 옆으로 넓게
                        : `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="1.8" ry="3" fill="${S.stage >= 5 ? "#e6a9ba" : "#a9c48e"}"/>`);  // 봉오리: 가늘게
      }
    }
    $("#farFlowers").innerHTML = f;
  }
  window.addEventListener("lotus3dready", () => drawLotus());   // 3D 준비되면 그림 연꽃은 치움
  function openBloom() {       // 피는 순간: 꽃잎이 4초 동안 천천히 펼쳐짐
    if (stage.dataset.lotus3d === "1") { window.dispatchEvent(new Event("lotusbloom")); return; }   // 3D 연꽃에게 "펴!" 하고 알림
    const t0 = performance.now();
    (function frame(now) {
      const p = Math.min(1, (now - t0) / 4000), ease = 1 - (1 - p) ** 3;
      drawLotus(0.12 + 0.88 * ease);
      if (p < 1) requestAnimationFrame(frame);
    })(t0);
  }

  // 한 번만 그리면 되는 것: 뒤의 연잎 밭 · 물 위 연잎 · 앞쪽 흐린 잎 · 물 위 반짝 줄 · 햇살 반짝임
  function buildPond() {
    // 연잎 밭은 물 위에 떠 있어요: 멀수록(위쪽) 작고 · 납작하고(낮은 시점) · 흐리고 · 뿌옇게
    // 잎이 위에서 아래로 자연스럽게 이어져서 "물가에 딱 잘린 선"이 생기지 않게 함
    const leafAt = (x, y, cols, tallChance) => {
      const d = (y - 158) / 200;                       // 0 먼 곳 ~ 1 가까운 곳
      const r = 5 + d * 34 + srnd(0, 4 + d * 6), tall = srnd(0, 1) < tallChance;   // 멀수록 작게 (원근)
      const top = tall ? y - srnd(8, 30) * (0.4 + d) : y;   // 키 큰 잎은 물 위로 솟음
      return fieldLeaf(x.toFixed(0), top, r, srnd(-12, 12), cols, y + 2, 0.1 + d * 0.22);
    };
    // 산 모양 정하기: 봉우리 [가로 위치, 높이, 너비]를 종 모양으로 더하고 + 잔물결(나무 끝선)을 살짝 얹음
    // 봉우리를 직접 골라 둬서 "큰 산은 왼쪽 뒤, 작은 산은 오른쪽"처럼 그림 같은 구도가 나와요
    const range = (base, peaks, bump) => {
      const pts = [];
      for (let x = 0; x <= 400; x += 4) {
        let y = base;
        peaks.forEach(([px, h, w]) => { y -= h * Math.exp(-(((x - px) / w) ** 2)); });
        y += Math.sin(x * .21 + base) * bump + Math.sin(x * .53 + base * 2) * bump * .5;   // 나무 끝선의 잔물결
        pts.push(`${x} ${y.toFixed(1)}`);
      }
      return "M" + pts.join("L") + "V172H0Z";
    };
    //        기준 높이   봉우리들                                                잔물결  흐림
    const M = [[124, [[80, 44, 70], [215, 58, 62], [345, 38, 58]],                   .3, "blurFar"],   // 제일 먼 산: 높고 푸르스름
               [136, [[20, 24, 50], [150, 32, 56], [290, 40, 52], [405, 22, 40]],   .5, "blurMid"],   // 가운데 산
               [148, [[105, 17, 60], [245, 12, 70], [370, 16, 44]],                1, ""],           // 가까운 언덕: 나무 끝선이 보임
               [156, [[60, 4, 60], [200, 3, 80], [330, 5, 60]],                    1.2, ""]];        // 물가 숲
    $("#forest").innerHTML = M.map(([base, peaks, bump, blur], i) =>
      `<linearGradient id="mt${i}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color: var(--m${i})"/><stop offset=".75" style="stop-color: var(--m${i})"/><stop offset="1" style="stop-color: var(--mist)"/></linearGradient>` +
      `<path d="${range(base, peaks, bump)}" fill="url(#mt${i})" ${blur ? `filter="url(#${blur})"` : ""}/>`).join("");
    const FAR = ["#9cc3a4", "#86b190", "#6f9c7c", "#7da588"];
    const pts = (n, y0, y1) => Array.from({ length: n }, () => [srnd(-20, 420), srnd(y0, y1)]).sort((a, b) => a[1] - b[1]);
    let far = "";
    pts(90, 160, 235).forEach(([x, y]) => { far += leafAt(x, y, FAR, .3); });
    $("#farField").innerHTML = far;
    const MID = ["#79b56a", "#4f8f48", "#3c6e3a", "#5d8f4c"];
    let mid = "";
    // 가운데 밭: 위쪽은 빽빽, 아래로 갈수록 듬성듬성 (가운데 연꽃 자리 앞은 비움)
    pts(40, 228, 300).forEach(([x, y]) => { mid += leafAt(x, y, MID, .4); });
    pts(22, 300, 352).filter(([x]) => x < 120 || x > 290).forEach(([x, y]) => { mid += leafAt(x, y, MID, .3); });
    $("#midField").innerHTML = mid;
    // 물 위 연잎 (가까이 있어 또렷): 가운데(연꽃 자리)는 비워 둠
    const EDGE = [[30, 370, 40, -20], [372, 366, 36, 160, 1], [62, 480, 66, -60, 1], [352, 500, 70, 250], [236, 520, 44, 120]];
    $("#pads").innerHTML = EDGE.map(([x, y, r, n, ylw]) => pad(x, y, r, n, ylw)).join("");
    let gl = "";
    for (let i = 0; i < 18; i++) {               // 물 위 반짝 줄: 위쪽(먼 곳)일수록 짧게
      const k = Math.random(), y = (346 + k * 165).toFixed(0), len = 10 + k * 40, x = rnd(0, 380);
      gl += `<line class="glint" x1="${x.toFixed(0)}" y1="${y}" x2="${(x + len).toFixed(0)}" y2="${y}" stroke-width="${(0.6 + k * 1.4).toFixed(1)}" style="animation-delay:${rnd(-6, 0).toFixed(1)}s"/>`;
    }
    $("#glints").innerHTML = gl;
    let s = "";
    for (let i = 0; i < 14; i++) {
      const x = rnd(30, 370), y = rnd(350, 510);
      s += `<path class="spark" d="M${x.toFixed(0)} ${(y - 4).toFixed(0)}l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z" style="animation-delay:${rnd(0, 2.4).toFixed(1)}s"/>`;
    }
    $("#sparkles").innerHTML = s;
  }

  // ---------- 5) 화면 맞추기 ----------
  // ---------- 진짜 시간에 맞춘 하늘 · 물 · 산 색 ----------
  // 시간(시)마다 색을 정해 두고, 그 사이 시간은 두 색을 섞어요 → 해 뜨고 지는 게 몇 분 단위로 서서히 바뀜
  //          시   하늘 위   하늘 아래  먼 물     밭 밑 물   가까운 물  깊은 물    먼 산~가까운 산 (4개)                    안개       어둠(0~1)
  const SKY = [
    [0,    "#070c1e", "#22304e", "#34465c", "#1d3530", "#2a4050", "#0c2024", "#3a4a66", "#2f4256", "#24384a", "#1d3038", "#3a4a60", .38],
    [5,    "#0b1430", "#2e3d63", "#3a4c66", "#203a36", "#2f4758", "#0f2428", "#43557a", "#374b66", "#2b4054", "#223842", "#46587a", .32],
    [6.2,  "#6f7fb0", "#f6c6a0", "#d9c3b6", "#5f7f72", "#8fa9b0", "#2f5a5a", "#a9a7c4", "#8f99b0", "#6f8a8a", "#5a7a6a", "#e6d0c4", .08],
    [7.5,  "#8fbde0", "#f6dcc0", "#e6dccb", "#6a957f", "#8bb7b5", "#3f7f78", "#b9c9d8", "#9ab8bc", "#78a08f", "#5f8a6e", "#eae6dc", 0],
    [10,   "#3f93dc", "#d8eef8", "#cfe6ee", "#6f9f86", "#8fc3cc", "#3f8584", "#a9c6dc", "#8fb3c0", "#6f9a88", "#55836a", "#dfeef0", 0],
    [16,   "#3f93dc", "#d8eef8", "#cfe6ee", "#6f9f86", "#8fc3cc", "#3f8584", "#a9c6dc", "#8fb3c0", "#6f9a88", "#55836a", "#dfeef0", 0],
    [17.5, "#6f9fd0", "#f8d8a6", "#e8dcc0", "#6f9a7a", "#9abfb8", "#3f7f74", "#c0bfcf", "#a4aeb8", "#7a9a86", "#5f8668", "#f0e2cc", .02],
    [18.6, "#5d5f9a", "#f2a074", "#e0b49a", "#6f7f6a", "#9a9aa0", "#2f4a4a", "#a88ea8", "#8a7f98", "#6a7078", "#4f6258", "#e8b8a0", .1],
    [19.6, "#2b3560", "#9a6f8a", "#7a6f84", "#3a4a48", "#5a6478", "#1c3034", "#5f5a7a", "#4d4f6a", "#3d4a58", "#2f4044", "#7a6f88", .22],
    [20.6, "#070c1e", "#22304e", "#34465c", "#1d3530", "#2a4050", "#0c2024", "#3a4a66", "#2f4256", "#24384a", "#1d3038", "#3a4a60", .38],
    [24,   "#070c1e", "#22304e", "#34465c", "#1d3530", "#2a4050", "#0c2024", "#3a4a66", "#2f4256", "#24384a", "#1d3038", "#3a4a60", .38],
  ];
  const VARS = ["--sky1", "--sky2", "--w1", "--wf", "--w2", "--w3", "--m0", "--m1", "--m2", "--m3", "--mist"];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => "rgb(" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t)).join(",") + ")";
  const toward = (rgb, gray, t) => rgb.replace(/\d+/g, (v, k) => Math.round(+v + (gray - v) * t));   // 흐리거나 비 오면 회색 쪽으로
  // "맑은 낮으로 보기"는 꽃이 가장 활짝 핀 오전(9시 반)으로 보여 줌
  function hourNow() { if (forceDay) return 9.5; const d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  function applySky() {
    const h = hourNow();
    let i = 0; while (SKY[i + 1][0] <= h) i++;
    const A = SKY[i], B = SKY[i + 1], t = (h - A[0]) / (B[0] - A[0]);
    const gray = S.weather === "rain" ? .55 : S.weather === "cloudy" ? .35 : 0;
    VARS.forEach((v, k) => stage.style.setProperty(v, toward(mix(A[k + 1], B[k + 1], t), 150, gray)));
    const dark = A[12] + (B[12] - A[12]) * t;
    stage.style.setProperty("--tint", `rgba(4,12,36,${(beam ? dark * .4 : dark).toFixed(2)})`);
    // 해 · 달: 진짜 시간에 맞춰 왼쪽(동쪽)에서 떠서 오른쪽(서쪽)으로 짐. 산보다 뒤에 그려서 산 너머로 넘어가요
    const arc = (p) => [20 + p * 360, 150 - Math.sin(p * Math.PI) * 125];
    const sp = (h - 6) / 13, mp = ((h + 24 - 19) % 24) / 11;
    const [sx, sy] = arc(Math.min(Math.max(sp, -.05), 1.05)), [mx, my] = arc(Math.min(Math.max(mp, -.05), 1.05));
    $("#sunDisc").setAttribute("cx", sx.toFixed(0)); $("#sunDisc").setAttribute("cy", sy.toFixed(0));
    $("#sunDisc").style.fill = sp < .12 || sp > .88 ? "#ffc58a" : "#fff3c4";              // 해 뜰 때 · 질 때는 주황빛
    $("#moon").setAttribute("cx", mx.toFixed(0)); $("#moon").setAttribute("cy", my.toFixed(0));
    $("#sunStreak").setAttribute("cx", sx.toFixed(0)); $("#moonStreak").setAttribute("cx", mx.toFixed(0));
  }
  let beam = false;            // 햇볕 버튼을 눌러 햇살이 쏟아지는 중인지
  function render() {
    const t = timeOfDay();
    stage.className = ["sceneWrap", t, S.weather, S.stage >= 6 ? "bloomed" : "", S.missed >= 2 ? "wilt" : "", beam ? "beam" : ""].join(" ");
    stage.dataset.lotus = S.stage;     // 3D 연꽃이 지금 단계를 보고 모양을 맞춤
    stage.dataset.open = bloomOpen().toFixed(2);                        // 지금 얼마나 폈나 (진짜 시간 따라)
    stage.dataset.petals = S.stage < 6 ? 1 : [1, 1, .6, 0][Math.min(age(), 3)];   // 남은 꽃잎 (3일째 지기 시작, 4일째 연밥만)
    drawLotus();
    drawMidFlowers();
    applySky();
    // 비단잉어 친구: 처음엔 1마리, 첫 잎이 나면 2마리, 꽃봉오리 때 3마리
    stage.dataset.koi = S.stage >= 4 ? 3 : S.stage >= 2 ? 2 : 1;   // 3D 잉어 그림(koi3d.js)이 이 숫자를 보고 마릿수를 맞춤
    const name = S.stage < 6 ? STAGES[S.stage] : ["막 핀 연꽃", "활짝 핀 연꽃", "지기 시작한 연꽃", "연밥"][Math.min(age(), 3)];
    $("#status").textContent = `${S.day}일째 · ${name} · ${WEATHER[S.weather]}` + (S.flowers ? ` · 🪷${S.flowers}` : "");
    const c = Math.min(S.care.length, 3);
    $("#dots").innerHTML = "●".repeat(c) + "○".repeat(3 - c) + (c === 3 ? ' <span class="doneTxt">다 했어요</span>' : "");
    document.querySelectorAll(".act").forEach((b) => {
      const done = S.care.includes(b.dataset.act);
      b.classList.toggle("done", done);            // 오늘 한 돌봄은 청록색 테두리 (다시 눌러도 돼요)
    });
    $("#replantBtn").hidden = !(S.stage >= 6 && age() >= 3);   // 꽃이 다 지고 연밥이 남으면 새 씨앗 심기
  }

  // ---------- 6) 잠깐 나오는 효과: 물결 · 떠오르는 그림 · 말풍선 ----------
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  }
  function ripple(x, y, r, delay = 0, big = false) {   // 비스듬히 보니 물결은 납작한 동그라미
    setTimeout(() => {
      const c = el("ellipse", { cx: x, cy: y, rx: r, ry: r * 0.35, class: big ? "ripple big" : "ripple" }, ripples);
      setTimeout(() => c.remove(), big ? 3300 : 1900);
    }, delay);
  }
  function floatUp(txt, x, y) {
    const t = el("text", { x, y, "text-anchor": "middle", "font-size": 26, class: "float" }, extra);
    t.textContent = txt;
    setTimeout(() => t.remove(), 2300);
  }
  let sayTimer = 0;
  function say(msg, ms = 3200) {
    const b = $("#bubble");
    b.textContent = msg; b.hidden = false;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { b.hidden = true; }, ms);
  }

  // ---------- 7) 소리: 소리 파일 없이 코드로 만듦 ----------
  // 진짜처럼 들리게 하는 비밀
  //   · 잔향(울림): 소리 뒤에 "공간"을 붙여서 밖에 있는 느낌
  //   · 좌우 위치: 새는 왼쪽·오른쪽 여기저기서, 빗방울도 사방에서
  //   · 여러 겹: 빗소리 = "쏴아"(높은 잡음) + "솨"(가운데) + "우웅"(낮은 울림) + "톡톡"(빗방울 하나하나)
  // 아이폰 무음 스위치 대책은 극락 울림과 같음 (조용한 소리 파일을 같이 틀어 "음악 재생"으로 만들기)
  let ac = null, master = null, verb = null, noiseBuf = null, silence = null, soundOn = false;
  let rainBus = null, pondBus = null;
  function makeSilence() {
    const rate = 8000, n = rate / 2, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
    const text = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    text(0, "RIFF"); v.setUint32(4, 36 + n, true); text(8, "WAVE"); text(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    text(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);   // 128 = 소리 없음
    const a = new Audio(URL.createObjectURL(new Blob([buf], { type: "audio/wav" })));
    a.loop = true; a.setAttribute("playsinline", "");
    return a;
  }
  function unlock() {          // 첫 터치 때 소리 장치를 켬 (브라우저 규칙: 사람이 눌러야 소리가 남)
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      if (!silence) silence = makeSilence();
      silence.play().catch(() => {});
      if (!ac) setupAudio();
      if (ac.state !== "running") ac.resume();
    } catch (e) { ac = null; }
  }
  function setupAudio() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();           // 갑자기 큰 소리를 눌러 줌
    master = ac.createGain(); master.gain.value = 0.9;
    master.connect(comp).connect(ac.destination);
    // 잔향: 2.5초 동안 점점 작아지는 잡음 = "밖의 공간" 울림
    const len = ac.sampleRate * 2.5, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4; }
    const conv = ac.createConvolver(); conv.buffer = ir;
    verb = ac.createGain(); verb.gain.value = 0.35;
    verb.connect(conv).connect(master);
    // 잡음 재료 (3초, 좌우 따로)
    noiseBuf = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = noiseBuf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    makeRain(); makePond();
  }
  // 소리 하나를 내보냄: 좌우 위치(pan) + 잔향을 얼마나 섞을지(wet)
  function out(node, pan = 0, wet = 0.3) {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (p.pan) p.pan.value = pan;
    node.connect(p); p.connect(master);
    const w = ac.createGain(); w.gain.value = wet; p.connect(w).connect(verb);
  }
  function noise(filterType, freq, q = 1) {        // 계속 나는 잡음 + 거름망
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    src.loopStart = Math.random(); src.start(0, Math.random() * 2);
    const f = ac.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    src.connect(f);
    return f;
  }
  // 소리 높이가 움직이는 한 음 (새소리 · 물방울 · 종소리의 재료)
  // pts = [[시간, 높이], ...]  예) [[0, 3000], [0.05, 4500]] → 0.05초 만에 3000에서 4500으로
  function voice(t, pts, dur, vol, pan = 0, wet = 0.3, vib = 0, type = "sine") {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(pts[0][1], t);
    pts.slice(1).forEach(([dt, f]) => o.frequency.exponentialRampToValueAtTime(f, t + dt));
    if (vib) {                                         // 떨림 (새소리의 "르르르")
      const l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = vib; lg.gain.value = pts[0][1] * 0.03;
      l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.008, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); out(g, pan, wet);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(t, freq, q, dur, vol, pan = 0, wet = 0.2) {   // 아주 짧은 "톡" (빗방울 · 물 튀김)
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g); out(g, pan, wet);
    src.start(t, Math.random() * 2); src.stop(t + dur + 0.02);
  }

  // 빗소리: 세 겹 잡음 + 빗방울 하나하나 (크기는 rainBus로 켜고 끔)
  function makeRain() {
    rainBus = ac.createGain(); rainBus.gain.value = 0; rainBus.connect(master);
    const hiss = noise("highpass", 1200); const hg = ac.createGain(); hg.gain.value = 0.05; hiss.connect(hg).connect(rainBus);
    const body = noise("bandpass", 700, 0.6); const bg = ac.createGain(); bg.gain.value = 0.16; body.connect(bg).connect(rainBus);
    const low = noise("lowpass", 220); const lg = ac.createGain(); lg.gain.value = 0.12; low.connect(lg).connect(rainBus);
  }
  function rainDrops() {       // 빗방울: 잎에 "톡", 물에 "퐁"
    const t = ac.currentTime;
    for (let i = 0; i < 4; i++) {
      const at = t + Math.random() * 0.12, pan = rnd(-0.9, 0.9);
      if (Math.random() < 0.75) burst(at, rnd(2500, 7000), rnd(2, 6), rnd(0.01, 0.03), rnd(0.03, 0.09), pan, 0.15);
      else voice(at, [[0, rnd(900, 2200)], [0.03, rnd(2200, 3500)]], 0.06, rnd(0.015, 0.04), pan, 0.3);
    }
  }
  // 맑은 날 연못: 물이 찰랑이는 낮은 소리 (천천히 커졌다 작아짐)
  function makePond() {
    pondBus = ac.createGain(); pondBus.gain.value = 0; pondBus.connect(master);
    const lap = noise("lowpass", 380, 0.7); const g = ac.createGain(); g.gain.value = 0.06;
    const lfo = ac.createOscillator(), lfoG = ac.createGain();
    lfo.frequency.value = 0.15; lfoG.gain.value = 0.04; lfo.connect(lfoG).connect(g.gain); lfo.start();
    lap.connect(g).connect(pondBus);
  }
  // 산새: 세 가지 새가 번갈아 노래 (높이 · 좌우 위치 · 거리가 매번 다름)
  function birdCall() {
    if (!ac) return;
    const t = ac.currentTime + 0.05, pan = rnd(-0.85, 0.85), far = rnd(0.4, 1), vol = 0.06 * far, wet = 0.6 - far * 0.35;
    const k = rnd(0.85, 1.2), kind = Math.floor(Math.random() * 3);
    if (kind === 0) {          // "삐-요" 휘파람새 느낌: 길게 올라갔다 내려오는 두 음
      voice(t, [[0, 2900 * k], [0.25, 3300 * k]], 0.32, vol, pan, wet, 28);
      voice(t + 0.42, [[0, 3600 * k], [0.3, 2500 * k]], 0.4, vol * 0.9, pan, wet, 28);
    } else if (kind === 1) {   // "또르르르" 굴리는 소리: 짧은 음을 빠르게 여러 번
      const n = 8 + Math.floor(Math.random() * 7);
      for (let i = 0; i < n; i++) voice(t + i * 0.065, [[0, (4600 - i * 70) * k], [0.04, (3300 - i * 50) * k]], 0.05, vol * 0.8, pan, wet);
    } else {                   // "칩 칩 칩" 작은 새: 위로 튀었다 내려오는 짧은 소리
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) voice(t + i * rnd(0.12, 0.2), [[0, 3000 * k], [0.03, 5200 * k], [0.07, 3600 * k]], 0.08, vol, pan, wet);
    }
  }
  function cricket() {         // 밤: 풀벌레 "찌르르" (아주 작게)
    const t = ac.currentTime, pan = rnd(-0.7, 0.7);
    for (let i = 0; i < 3; i++) voice(t + i * 0.045, [[0, 4300], [0.03, 4250]], 0.03, 0.012, pan, 0.5);
  }
  function bowl() {            // 싱잉볼 "웅~": 극락 울림의 가운데 그릇과 같은 소리
    const t = ac.currentTime, base = 175;
    [[1, .45, 20, .8], [2.76, .28, 14, 1.6], [5.4, .1, 8, 2.3], [8.9, .04, 4, 3.1]].forEach(([ratio, v, decay, beat]) => {
      [-beat / 2, beat / 2].forEach((shift) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = base * ratio + shift;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v / 2 * 0.5, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        o.connect(g); out(g, 0, 0.5); o.start(t); o.stop(t + decay);
      });
    });
  }
  function updateAmbient() {   // 소리 켬: 비 오는 날은 빗소리, 맑은 날은 찰랑이는 물소리
    if (!ac) return;
    const rain = S.weather === "rain";
    rainBus.gain.setTargetAtTime(soundOn && rain ? 1 : 0, ac.currentTime, 0.8);
    pondBus.gain.setTargetAtTime(soundOn && !rain ? 1 : 0, ac.currentTime, 0.8);
  }
  // 돌볼 때 나는 소리
  const SFX = {
    sun: () => {               // 햇살: 맑은 풍경 소리 "띠링-" (금속 배음 + 긴 울림)
      const t = ac.currentTime;
      [1319, 1760, 1976, 2637].forEach((f, i) => {
        [[1, .05, 2.6], [2.4, .02, 1.4], [3.9, .01, .8]].forEach(([r, v, d]) =>
          voice(t + i * 0.16, [[0, f * r], [d, f * r * 0.998]], d, v, rnd(-0.5, 0.5), 0.6));
      });
    },
    talk: () => {              // 말 걸기: 연꽃의 대답 "뾰롱"
      const t = ac.currentTime;
      voice(t, [[0, 660], [0.08, 990]], 0.25, 0.08, 0, 0.4, 0, "triangle");
      voice(t + 0.12, [[0, 990], [0.08, 1320]], 0.35, 0.06, 0, 0.5, 0, "triangle");
    },
    bowl,
    fish: () => {              // 물고기 밥: "퐁 퐁 퐁" (물에 떨어지는 소리는 높이가 올라감)
      const t = ac.currentTime;
      for (let i = 0; i < 5; i++) {
        const at = t + i * 0.12 + Math.random() * 0.05, f = rnd(250, 420);
        voice(at, [[0, f], [0.06, f * 2.4]], 0.09, 0.12, rnd(-0.5, 0), 0.3);
        burst(at, 3000, 1.5, 0.05, 0.03, -0.3, 0.2);
      }
      voice(t + 1.1, [[0, 200], [0.05, 420]], 0.08, 0.1, -0.3, 0.3);   // 물고기가 "뻐끔"
    },
  };
  function play(act) { if (ac) SFX[act](); }

  // ---------- 8) 돌보기 ----------
  const REPLY = ["고마워요. 마음이 따뜻해져요", "그 말 들으니 쑥쑥 자랄 것 같아요", "오늘 하루는 어땠어요?",
                 "천천히, 같이 자라요", "목소리가 참 좋아요", "내일도 와 줄 거죠?"];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  // 버튼은 몇 번이든 누를 수 있어요 (소리·그림은 매번), 돌봄 점수는 하루에 한 가지당 한 번만
  function care(act) {
    play(act);
    if (S.care.includes(act)) return false;        // 이미 한 돌봄 → 점수는 그대로
    S.care.push(act);
    if (S.care.length >= 3) S.missed = 0;          // 3가지 채우면 시든 것도 다시 생생해짐
    save();
    render();
    if (S.care.length === 3 && S.stage < 6) setTimeout(() => say("오늘 돌봄 끝! 내일 자라 있을 거예요 🌱", 4000), 2600);
    return true;
  }
  document.querySelectorAll(".act").forEach((b) => b.addEventListener("click", () => {
    unlock();
    const act = b.dataset.act, night = timeOfDay() === "night";
    if (act === "talk") {                           // 말 걸기는 글을 써서 보내야 끝남
      $("#talkForm").hidden = !$("#talkForm").hidden;
      if (!$("#talkForm").hidden) $("#talkIn").focus();
      return;
    }
    care(act);
    if (act === "sun") {                           // 햇살(밤엔 달빛)이 5초 동안 쏟아짐
      beam = true; render();
      setTimeout(() => { beam = false; render(); }, 5000);
      say(night ? "달빛이 포근해요 🌙" : "햇살이 따뜻해요 ☀️");
    }
    if (act === "bowl")  { [80, 140, 200].forEach((r, i) => ripple(200, WATER_Y + 4, r, i * 600, true)); say("마음이 편안해져요"); }
    if (act === "fish")  {
      // 밥 주는 자리: 연꽃 · 연잎을 피한 물 위 여러 곳 중에서 매번 다른 곳 (같은 곳 두 번 연속 안 됨)
      let spot; do spot = Math.floor(Math.random() * FEED_SPOTS.length); while (spot === lastSpot);
      lastSpot = spot;
      const [fx, fy] = FEED_SPOTS[spot];
      window.dispatchEvent(new CustomEvent("koifeed", { detail: { x: fx, y: fy } }));   // 잉어들에게 "밥 왔다!" 알림 → 헤엄쳐 옴
      for (let i = 0; i < 5; i++) {                // 물고기 밥이 물 위에 톡톡
        const x = fx - 30 + Math.random() * 60, y = fy - 15 + Math.random() * 30;
        const dot = el("ellipse", { cx: x, cy: y, rx: 2.5, ry: 1.4, fill: "#d9b37a" }, extra);
        ripple(x, y, 10, i * 120);
        setTimeout(() => dot.remove(), 2500);
      }
      floatUp("💕", fx, fy - 20); say("물고기 친구가 좋아해요");
    }
  }));
  // 한글 입력 문제 고치기: 한글은 글자를 "조립 중"인 상태가 있어요 (ㅇ+ㅏ+ㄴ → 안).
  //   조립 중에 엔터를 누르면, 브라우저에 따라 첫 엔터는 "글자 조립 끝내기"로만 쓰이고 안 보내져서 두 번 눌러야 했어요.
  //   그래서 엔터는 우리가 직접 받아서: 조립 중이면 조립이 끝나는 순간 보내고, 아니면 바로 보내요. (한 번만 보내지게 잠금)
  let composing = false, sendAfterIME = false, lastSend = 0;
  const sendTalk = () => { if (Date.now() - lastSend < 500) return; lastSend = Date.now(); $("#talkForm").requestSubmit(); };
  $("#talkIn").addEventListener("compositionstart", () => { composing = true; });
  $("#talkIn").addEventListener("compositionend", () => {
    composing = false;
    if (sendAfterIME) { sendAfterIME = false; setTimeout(sendTalk, 0); }
  });
  $("#talkIn").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();                               // 브라우저가 알아서 보내지 않게 (두 번 보내지는 것도 막음)
    if (composing || e.isComposing) {
      sendAfterIME = true;
      setTimeout(() => { if (sendAfterIME) { sendAfterIME = false; sendTalk(); } }, 150);   // 조립 끝 신호가 안 오는 브라우저 대비: 잠깐 뒤 그냥 보냄
    } else setTimeout(sendTalk, 0);
  });
  $("#talkForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (Date.now() - lastSend > 500) lastSend = Date.now();   // "보내기" 버튼으로 보낸 경우도 잠금
    unlock();
    const words = $("#talkIn").value.trim();
    $("#talkIn").value = "";
    $("#talkForm").hidden = true;
    care("talk");
    // 내가 적은 말이 연꽃 위쪽에서 하늘로 둥실 떠올라 사라짐 → 연꽃이 듣고 나서 대답
    if (words) {
      const p = document.createElement("p");
      p.className = "myWords"; p.textContent = words;
      stage.appendChild(p);
      setTimeout(() => p.remove(), 4200);
    }
    setTimeout(() => say(/사랑|좋아/.test(words) ? "저도 좋아해요 🪷" : pick(REPLY), 4000), words ? 1500 : 0);   // 내 말이 떠오르고 잠깐 뒤에 대답
  });

  const FEED_SPOTS = [[330, 420], [100, 400], [60, 450], [370, 398], [150, 392]];   // 연잎에 가려지지 않는 트인 물 위
  let lastSpot = 0;

  // 연습용 버튼: 평소엔 숨기고, 주소 끝에 ?test 를 붙였을 때만 보여 줌 (하루 넘기기 같은 "반칙" 버튼이라서)
  if (new URLSearchParams(location.search).has("test")) $("#testBar").hidden = false;
  // 비밀 문: 제목 "극락 피우기"를 5번 빠르게 톡톡 누르면 연습용 버튼이 나타났다 사라졌다 함
  let taps = 0, tapTimer = 0;
  $("h1").addEventListener("click", () => {
    taps++; clearTimeout(tapTimer); tapTimer = setTimeout(() => { taps = 0; }, 1500);
    if (taps >= 5) { taps = 0; $("#testBar").hidden = !$("#testBar").hidden; }
  });

  // ---------- 9) 새 씨앗 · 연습 버튼 ----------
  $("#replantBtn").addEventListener("click", () => {
    S.flowers++; S.stage = 0; S.day = 1; S.care = []; S.missed = 0; S.bloomAge = 0;
    if (S.weather === "rain") S.care.push("water");
    save(); render(); say("새 씨앗을 심었어요 🌰");
  });
  $("#nextDayBtn").addEventListener("click", () => {       // 기다리지 않고 하루를 넘겨 보는 연습용
    const was = S.stage;
    while (S.care.length < 3) S.care.push("practice");   // 연습용이니 돌봄을 다 한 걸로 치고 넘김
    passDays(1); render(); updateAmbient(); greet(was);
  });
  $("#bloomBtn").addEventListener("click", () => {        // 연습용: 바로 활짝 핀 모습 보기 (가장 예쁜 둘째 날 · 오전 · 맑음)
    const was = S.stage;
    S.stage = 6; S.bloomAge = 1; S.missed = 0; S.weather = "sunny";
    forceDay = true; save(); dayLabel(); render(); updateAmbient();
    if (was < 6) openBloom();
  });
  $("#dayBtn").addEventListener("click", () => {          // 시계와 상관없이 맑은 낮으로 보기 (한 번 더 누르면 원래대로)
    forceDay = !forceDay;
    if (forceDay) { S.weather = "sunny"; save(); }
    dayLabel(); render(); updateAmbient();
  });
  function dayLabel() { $("#dayBtn").textContent = forceDay ? "진짜 시간으로" : "맑은 낮으로 보기 ☀️"; }
  dayLabel();
  $("#resetBtn").addEventListener("click", () => {
    if (!confirm("처음부터 다시 할까요? 키우던 연꽃이 사라져요.")) return;
    S = fresh(); save(); render(); updateAmbient(); say("새 씨앗을 심었어요 🌰");
  });
  // ---------- 진짜 연꽃처럼 ----------
  // 꽃의 일생: 0일 막 핌(반쯤) → 1일 활짝 → 2일 더 넓게 벌어지고 꽃잎이 떨어짐 → 3일 연밥만 남음
  // 하루 중: 새벽에 피기 시작 → 아침에 활짝 → 오후에 오므림 → 밤엔 봉오리처럼 꼭 닫음
  function age() { return S.bloomAge || 0; }
  function bloomOpen() {
    const h = hourNow();
    const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
    // 하루 리듬: 4시반~7시 피어남, 11시까지 활짝, 11~15시 반쯤 오므림, 15~19시 꼭 닫힘
    const day = .12 + .88 * ramp(4.5, 7, h) - .55 * ramp(11, 15, h) - .33 * ramp(15, 19, h);
    const most = [.6, 1, 1.15, 1.15][Math.min(age(), 3)];      // 첫날은 반쯤만, 셋째 날은 더 활짝 벌어짐
    return Math.max(.12, day * most);
  }
  function greet(was) {        // 들어왔을 때 연꽃의 인사
    if (S.stage >= 6 && was < 6) openBloom();      // 처음 핀 날: 꽃잎이 천천히 펼쳐지는 장면
    if (S.stage > was) say(S.stage >= 6 ? "활짝 피었어요! 고마워요 🪷" : `쑥 자랐어요! 이제 ${STAGES[S.stage]}예요 🌱`, 4500);
    else if (S.missed >= 2) say("목이 말라요… 오늘은 돌봐 줄래요?", 4500);
    else if (S.weather === "rain") say("비가 와요. 비가 돌봄 하나를 대신해 줬어요 🌧️", 4000);
  }

  // ---------- 10) 소리 켜기 버튼 · 산새 ----------
  $("#soundBtn").addEventListener("click", () => {
    unlock();
    soundOn = !soundOn;
    $("#soundBtn").textContent = soundOn ? "🔊" : "🔈";
    $("#soundBtn").setAttribute("aria-pressed", soundOn);
    $("#soundBtn").setAttribute("aria-label", soundOn ? "자연 소리 끄기" : "자연 소리 켜기");
    updateAmbient();
    if (soundOn && S.weather !== "rain" && timeOfDay() !== "night") birdCall();
  });
  function natureTick() {      // 자연 소리 시계: 비 오면 빗방울, 맑은 낮엔 새, 밤엔 풀벌레
    if (ac && soundOn) {
      const t = timeOfDay();
      if (S.weather === "rain") rainDrops();
      else if (t === "night") { if (Math.random() < 0.5) cricket(); }
      else if (Math.random() < (t === "morning" ? 0.09 : 0.05)) birdCall();   // 아침엔 새가 더 많이
    }
    setTimeout(natureTick, S.weather === "rain" ? 70 : 120);
  }
  natureTick();
  const bird = $("#bird");
  function flyBird() {         // 가끔 산새 그림자가 연못 위를 휙 지나감
    if (S.weather !== "rain" && timeOfDay() !== "night") {
      bird.classList.remove("fly"); void bird.getBoundingClientRect(); bird.classList.add("fly");
      if (soundOn) { birdCall(); setTimeout(birdCall, 1500); }
    }
    setTimeout(flyBird, 20000 + Math.random() * 25000);
  }
  bird.addEventListener("animationend", () => bird.classList.remove("fly"));
  setTimeout(flyBird, 3000);

  // ---------- 11) 비 그리기: 빗줄기 + 연못 가득 빗방울 동그라미 ----------
  const cv = $("#rain"), g2 = cv.getContext("2d");
  let drops = [];
  function sizeCanvas() {
    const d = window.devicePixelRatio || 1;
    cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d;
    g2.setTransform(d, 0, 0, d, 0, 0);
  }
  function rainLoop() {
    const w = cv.clientWidth, h = cv.clientHeight;
    g2.clearRect(0, 0, w, h);
    if (S.weather === "rain") {
      while (drops.length < 70) drops.push({ x: Math.random() * w * 1.3, y: -Math.random() * h, v: 7 + Math.random() * 5 });
      g2.strokeStyle = "rgba(225,232,240,.35)"; g2.lineWidth = 1; g2.beginPath();
      for (const d of drops) {
        d.y += d.v; d.x -= d.v * 0.2;                         // 바람에 살짝 비스듬히
        if (d.y > h) { d.y = -10; d.x = Math.random() * w * 1.3; }
        g2.moveTo(d.x, d.y); g2.lineTo(d.x + 2, d.y - 8);
      }
      g2.stroke();
    } else drops = [];
    requestAnimationFrame(rainLoop);
  }
  setInterval(() => {          // 비 오는 날: 연못 여기저기 작은 물결
    if (S.weather !== "rain") return;
    const y = 165 + Math.random() * 355;          // 먼 물(위쪽)은 작은 물결, 가까운 물은 큰 물결
    ripple(Math.random() * 400, y, (y - 150) / 22 + Math.random() * 4);
  }, 140);
  window.addEventListener("resize", sizeCanvas);

  // ---------- 12) 게임 방법 창 ----------
  const help = $("#helpDlg");
  $("#helpBtn").addEventListener("click", () => help.showModal());
  help.querySelector(".close").addEventListener("click", () => { unlock(); help.close(); });
  help.addEventListener("click", (e) => { if (e.target === help) help.close(); });   // 바깥 누르면 닫힘

  // ---------- 시작! ----------
  buildPond(); sizeCanvas(); rainLoop(); render();
  setInterval(render, 60000);  // 1분마다 하늘 색(시간대) 맞춤
  if (!localStorage.getItem("lotus-seen")) { localStorage.setItem("lotus-seen", "1"); help.showModal(); }
  else greet(before);
})();
