/* 競馬予想力ラボ ツール
   window.KLAB_TOOLKIT[id] = { title, mount(root) }
   合成オッズ計算は server.py の /api/race・/api/odds（ネット競馬の中継）を使う */
(function(){
"use strict";
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c]);
const pad = n => String(n).padStart(2, "0");
const yen = n => Math.round(n).toLocaleString("ja-JP") + "円";
const num = s => { if (s == null) return null; const v = parseFloat(String(s).replace(/[,，\s]/g, "")); return isFinite(v) && v > 0 ? v : null; };
const f1 = v => v == null ? "—" : v.toLocaleString("ja-JP", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = v => v == null ? "—" : v.toLocaleString("ja-JP", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const alive = root => document.body.contains(root);

/* ---------- 共通スタイル ---------- */
const css = `
.tl-card{padding:18px 20px;margin-bottom:16px}
.tl-card h2{font-size:17px;margin:0 0 12px;font-weight:900;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tl-card h2 .tag{font-weight:700}
.tl-row{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}
.tl-f{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--sub);font-weight:700}
.tl-f.grow{flex:1;min-width:220px}
.tl-in{padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--text);font:inherit;font-size:15px;min-width:0}
.tl-in:focus{outline:2px solid var(--brand2);outline-offset:1px}
textarea.tl-in{min-height:84px;resize:vertical;line-height:1.6}
.tl-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 16px;border-radius:999px;font-weight:700;font-size:14px;border:1px solid var(--line);background:var(--surface);cursor:pointer;white-space:nowrap}
.tl-btn.g{background:var(--brand);border-color:var(--brand);color:#fff}
.tl-btn.s{padding:4px 10px;font-size:12.5px}
.tl-btn:disabled{opacity:.5;cursor:default}
.tl-btn:hover:not(:disabled){filter:brightness(1.05)}
.tl-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.tl-note{font-size:13px;color:var(--sub);line-height:1.7;margin:8px 0 0}
.tl-err{background:var(--red-soft);color:var(--red);border-radius:10px;padding:10px 14px;font-size:14px;margin-top:10px}
.tl-warn{background:var(--accent-soft);color:var(--accent);border-radius:10px;padding:10px 14px;font-size:13.5px;margin-top:10px;line-height:1.7}
.tl-tbl{overflow-x:auto;border:1px solid var(--line);border-radius:10px;-webkit-overflow-scrolling:touch}
.tl-tbl table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.5}
.tl-tbl th,.tl-tbl td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
.tl-tbl th{background:var(--surface2);font-size:12.5px;color:var(--sub)}
.tl-tbl tr:last-child td{border-bottom:0}
.tl-tbl td.r,.tl-tbl th.r{text-align:right}
.tl-tbl td.c,.tl-tbl th.c{text-align:center}
.tl-tbl tr.off td{opacity:.4}
.tl-tbl tr.pick td{background:var(--brand-soft)}
.tl-tbl input[type=checkbox]{width:20px;height:20px;accent-color:var(--brand);cursor:pointer;vertical-align:middle}
.tl-tbl .nm{white-space:normal;min-width:8em}
.tl-sub{font-size:11.5px;color:var(--muted)}
.waku{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:5px;font-weight:900;font-size:13px;border:1px solid rgba(0,0,0,.15)}
.w1{background:#fff;color:#222}.w2{background:#222;color:#fff}.w3{background:#e03a3a;color:#fff}.w4{background:#2d6fd6;color:#fff}
.w5{background:#f2d43a;color:#222}.w6{background:#2e9e4f;color:#fff}.w7{background:#f39a2b;color:#fff}.w8{background:#f28fb5;color:#fff}
.big{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.big div{background:var(--surface2);border-radius:12px;padding:12px 14px}
.big b{display:block;font-size:26px;font-weight:900;line-height:1.25;color:var(--text)}
.big b.ok{color:var(--brand)}.big b.ng{color:var(--red)}
.big span{font-size:12px;color:var(--sub);font-weight:700}
.race-h{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start}
.race-h h2{margin:0 0 2px}
.race-h .meta{font-size:13px;color:var(--sub);line-height:1.7}
.tl-x{border:0;background:none;color:var(--muted);cursor:pointer;font-size:18px;line-height:1;padding:2px 6px}
.tl-x:hover{color:var(--red)}
.lapbars{display:flex;align-items:flex-end;gap:4px;height:140px;margin:12px 0 4px;padding:0 2px}
.lapbars div{flex:1;background:var(--brand2);border-radius:4px 4px 0 0;position:relative;min-width:10px}
.lapbars div.slow{background:var(--accent)}
.lapbars div span{position:absolute;top:-18px;left:50%;transform:translateX(-50%);font-size:10.5px;color:var(--sub);white-space:nowrap}
.chk li{list-style:none;margin:0 0 8px;padding:0}
.chk ul{padding:0;margin:0}
.chk label{display:flex;gap:10px;align-items:flex-start;cursor:pointer;line-height:1.6}
.chk input{width:20px;height:20px;margin-top:2px;accent-color:var(--brand);flex:none}
.chk h3{font-size:15px;margin:16px 0 8px}
.tl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
@media (max-width:560px){.tl-card{padding:16px 14px}.big b{font-size:22px}}
`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

/* ---------- 合成オッズ・資金配分の計算（共通） ---------- */
// 合成オッズ = 1 ÷ Σ(1 ÷ 各オッズ)
function gosei(list){ const s = list.reduce((a, o) => a + 1 / o, 0); return s > 0 ? 1 / s : null; }
// 予算を100円単位で、どれが当たっても払戻がそろうように配分する
function allocate(odds, budget){
  const units = Math.floor(budget / 100), n = odds.length;
  if (!n || units < n) return null;
  const inv = odds.map(o => 1 / o), S = inv.reduce((a, b) => a + b, 0);
  const u = inv.map(x => Math.max(1, Math.floor(units * x / S)));
  let used = u.reduce((a, b) => a + b, 0);
  while (used < units) { let k = 0; for (let i = 1; i < n; i++) if (u[i] * odds[i] < u[k] * odds[k]) k = i; u[k]++; used++; }
  while (used > units) { let k = -1; for (let i = 0; i < n; i++) if (u[i] > 1 && (k < 0 || u[i] * odds[i] > u[k] * odds[k])) k = i; if (k < 0) break; u[k]--; used--; }
  return u.map(x => x * 100);
}
function combos(arr, k){ const out = []; (function rec(s, cur){ if (cur.length === k) { out.push(cur.slice()); return; } for (let i = s; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); } })(0, []); return out; }
function perms(arr, k){ const out = []; (function rec(cur, used){ if (cur.length === k) { out.push(cur.slice()); return; } arr.forEach((v, i) => { if (used[i]) return; used[i] = 1; cur.push(v); rec(cur, used); cur.pop(); used[i] = 0; }); })([], []); return out; }

/* ================================================================
   合成オッズ計算（ネット競馬連携）
   ================================================================ */
const BT = {
  tan:     { label: "単勝",  api: 1, sub: "1", n: 1 },
  fuku:    { label: "複勝",  api: 1, sub: "2", n: 1, range: true },
  waku:    { label: "枠連",  api: 3, sub: "3", n: 2, waku: true },
  umaren:  { label: "馬連",  api: 4, sub: "4", n: 2 },
  wide:    { label: "ワイド", api: 5, sub: "5", n: 2, range: true },
  umatan:  { label: "馬単",  api: 6, sub: "6", n: 2, ordered: true },
  sanpuku: { label: "3連複", api: 7, sub: "7", n: 3 },
  santan:  { label: "3連単", api: 8, sub: "8", n: 3, ordered: true },
};
const STATUS = { result: "確定オッズ", middle: "発売中", yoso: "予想オッズ" };
const G = { race: null, label: "", odds: {}, cart: [], bt: "umaren", mode: "normal", multi: false, sel: [new Set(), new Set(), new Set()], budget: 1000, err: "", loading: false, auto: false, timer: null };

const keyOf = arr => arr.map(pad).join("");
const splitKey = k => k.match(/\d\d/g).map(Number);
function horse(n){ return G.race && G.race.horses.find(h => h.umaban === n); }
function wakuHorses(w){ return G.race ? G.race.horses.filter(h => h.waku === w && !h.cancel) : []; }
function comboLabel(t, k){ const a = splitKey(k); return (BT[t].waku ? a.map(x => x + "枠") : a).join(BT[t].ordered ? " → " : " - "); }
function comboNames(t, k){ return BT[t].waku ? "" : splitKey(k).map(n => (horse(n) || {}).name || "").join("・"); }
function oddsOf(t, k){
  const d = G.odds[BT[t].api]; const o = d && d.data && d.data.odds && d.data.odds[BT[t].sub] && d.data.odds[BT[t].sub][k];
  if (!o) return null;
  const min = num(o[0]); if (min == null) return null;
  return { min, max: BT[t].range ? (num(o[1]) || min) : min, ninki: o[2] };
}
function tanOdds(n){ return oddsOf("tan", pad(n)); }

/* 公開版（GitHub Pages）はサーバーがないので、ドリルは書き出し済みの重賞データから出題する */
let STATIC_IDX = null;
async function staticJson(p){ const r = await fetch(p); if (!r.ok) throw new Error("このレースは公開版のドリルに入っていません（2018〜2025年の重賞のみ）。"); return r.json(); }
async function staticApi(path){
  const u = new URL(path, location.href), q = Object.fromEntries(u.searchParams);
  if (u.pathname.endsWith("/api/drill/race")) {
    const rid = (q.race_id || "").match(/\d{12}/); if (!rid) throw new Error("race_id（12桁）が見つかりません。");
    return staticJson("drill/" + (q.part === "result" ? "a" : "q") + "/" + rid[0] + ".json");
  }
  if (u.pathname.endsWith("/api/drill/random")) {
    STATIC_IDX = STATIC_IDX || await staticJson("drill/index.json");
    const ex = new Set((q.exclude || "").split(",")), y1 = +q.from || 0, y2 = +q.to || 9999, dmin = +q.dmin || 0, dmax = +q.dmax || 9999;
    const c = STATIC_IDX.filter(r => (!q.place || r.race_id.slice(4, 6) === q.place) && (!q.surface || r.surface === q.surface) && r.dist >= dmin && r.dist <= dmax &&
      +r.date.slice(0, 4) >= Math.min(y1, y2) && +r.date.slice(0, 4) <= Math.max(y1, y2) && !ex.has(r.race_id));
    if (!c.length) throw new Error("条件に合うレースが見つかりませんでした。公開版のドリルは2018〜2025年の重賞から出題します。条件をゆるめてください。");
    return { race: c[Math.floor(Math.random() * c.length)] };
  }
  throw new Error("公開版では、ネット競馬からの自動取得は使えません。オッズを手入力する「買い目・資金配分計算機」を使ってください。");
}
async function api(path){
  if (window.KLAB_STATIC) return staticApi(path);
  const r = await fetch(path, { cache: "no-store" });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok || !j || j.error) throw new Error((j && j.error) || "サーバーに接続できません。server.py で起動しているか確認してください。");
  return j;
}
async function loadOdds(types, force){
  if (!G.race) return;
  const need = [...new Set(types)].filter(t => force || !G.odds[t]);
  await Promise.all(need.map(async t => { G.odds[t] = await api("/api/odds?race_id=" + G.race.race_id + "&type=" + t); }));
}
function cartTypes(){ return [1].concat(G.cart.map(c => BT[c.t].api)); }
function saveCart(){ if (G.race) save("klab-gosei-cart-" + G.race.race_id, G.cart); }

async function loadRace(root, url, label){
  G.err = ""; G.loading = true; drawGosei(root);
  try {
    const race = await api("/api/race?url=" + encodeURIComponent(url));
    G.race = race; G.label = label || ""; G.odds = {};
    G.cart = load("klab-gosei-cart-" + race.race_id, []);
    G.sel = [new Set(), new Set(), new Set()];
    await loadOdds(cartTypes(), true);
    const rec = load("klab-gosei-recent", []).filter(r => r.race_id !== race.race_id);
    rec.unshift({ race_id: race.race_id, url, label: G.label, name: race.name, date: race.date, place: race.place });
    save("klab-gosei-recent", rec.slice(0, 8));
  } catch (e) { G.err = e.message; }
  G.loading = false; drawGosei(root);
}

function generate(){
  const b = BT[G.bt], n = b.n;
  const S = G.sel.map(s => [...s].sort((x, y) => x - y));
  let tuples = [];
  if (n === 1) tuples = S[0].map(x => [x]);
  else if (G.mode === "box") {
    if (S[0].length < n) return { keys: [], msg: n + "頭（枠）以上を選んでください" };
    tuples = b.ordered ? perms(S[0], n) : combos(S[0], n);
  } else if (G.mode === "nagashi") {
    const A = S[0], P = S[1].filter(x => !A.includes(x));
    if (!A.length) return { keys: [], msg: "軸を選んでください" };
    if (A.length >= n) return { keys: [], msg: "軸は" + (n - 1) + "頭までです" };
    if (P.length < n - A.length) return { keys: [], msg: "相手をあと" + (n - A.length - P.length) + "頭以上選んでください" };
    if (b.ordered && !G.multi) {
      if (A.length !== 1) return { keys: [], msg: "軸2頭の流しは「マルチ」にチェックを入れてください（着順を決めたい場合はフォーメーションで）" };
      tuples = perms(P, n - 1).map(c => [A[0]].concat(c));
    } else {
      const sets = combos(P, n - A.length).map(c => A.concat(c));
      tuples = b.ordered ? [].concat(...sets.map(s => perms(s, n))) : sets;
    }
  } else {
    const cols = S.slice(0, n);
    if (cols.some(c => !c.length)) return { keys: [], msg: "すべての列で1つ以上選んでください" };
    (function rec(i, cur){
      if (i === n) { tuples.push(cur.slice()); return; }
      cols[i].forEach(x => {
        const dup = cur.includes(x);
        if (dup && !(b.waku && wakuHorses(x).length >= 2)) return;
        cur.push(x); rec(i + 1, cur); cur.pop();
      });
    })(0, []);
  }
  const seen = new Set(), keys = [];
  tuples.forEach(t => { const a = b.ordered ? t : t.slice().sort((x, y) => x - y); const k = keyOf(a); if (!seen.has(k)) { seen.add(k); keys.push(k); } });
  if (keys.length > 3000) return { keys: [], msg: "組み合わせが" + keys.length + "点と多すぎます（3000点まで）" };
  return { keys, msg: keys.length ? "" : "組み合わせがありません" };
}

function colsFor(){
  const b = BT[G.bt];
  if (b.n === 1 || G.mode === "box") return ["選択"];
  if (G.mode === "nagashi") return ["軸", "相手"];
  return b.ordered ? ["1着", "2着", "3着"].slice(0, b.n) : ["1列目", "2列目", "3列目"].slice(0, b.n);
}

function drawGosei(root){
  if (!alive(root)) return;
  const rec = load("klab-gosei-recent", []);
  let h = (window.KLAB_STATIC ? '<div class="card tl-card" style="border-color:#e0b84c"><b>公開版について</b><p style="margin:6px 0 0">ネット競馬からの出走馬・オッズの自動取得は、パソコンで server.py を起動したときだけ使えます。公開版では <a href="#/t/manual">買い目・資金配分計算機</a> にオッズを手入力して計算してください。</p></div>' : "") + '<div class="card tl-card"><h2>① レースを読み込む</h2>' +
    '<div class="tl-row"><label class="tl-f" style="min-width:180px">レース名（任意）<input class="tl-in" id="g-label" placeholder="例：ラピスラズリS" value="' + esc(G.label) + '"></label>' +
    '<label class="tl-f grow">ネット競馬の出馬表URL<input class="tl-in" id="g-url" inputmode="url" placeholder="https://race.netkeiba.com/race/shutuba.html?race_id=..." value="' + esc(G.race ? G.race.shutuba_url : "") + '"></label>' +
    '<button class="tl-btn g" data-act="load"' + (G.loading ? " disabled" : "") + '>' + (G.loading ? "読み込み中…" : "読み込む") + "</button></div>";
  if (rec.length) h += '<div class="tl-note">最近のレース：</div><div class="tl-chips" style="margin-top:4px">' + rec.map(r => '<button class="chip" data-act="recent" data-url="' + esc(r.url) + '" data-label="' + esc(r.label) + '">' + esc(r.label || r.name) + ' <span class="tl-sub">' + esc((r.date || "").replace(/^\d{4}年/, "") + " " + (r.place || "")) + "</span></button>").join("") + "</div>";
  h += '<p class="tl-note">JRAのレースに対応しています（地方競馬は未対応）。スマホ版（race.sp.netkeiba.com）のURLや、オッズページのURLでも読み込めます。</p>';
  if (G.err) h += '<div class="tl-err">' + esc(G.err) + "</div>";
  h += "</div>";

  if (G.race) {
    const r = G.race, d1 = G.odds[1];
    const stt = d1 ? (STATUS[d1.status] || d1.status) : "";
    const tm = d1 && d1.data ? (d1.data.official_datetime || "").slice(5, 16).replace("-", "/") : "";
    h += '<div class="card tl-card"><div class="race-h"><div><h2>' + esc(G.label || r.name) + (r.grade ? ' <span class="tag lv3">' + esc(r.grade) + "</span>" : "") + "</h2>" +
      '<div class="meta">' + (G.label && G.label !== r.name ? esc(r.name) + "　" : "") + esc(r.date + " " + r.place) + "<br>" + esc(r.info) + "</div>" +
      '<div class="meta">オッズ：<b>' + esc(stt) + "</b>" + (tm ? "（" + esc(tm) + " 時点）" : "") + "</div></div>" +
      '<div class="tl-row"><button class="tl-btn" data-act="refresh">オッズを更新</button>' +
      '<label class="tl-f" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="g-auto"' + (G.auto ? " checked" : "") + '>1分ごとに自動更新</label></div></div>' +
      '<div class="tl-chips" style="margin-top:10px"><a class="chip" href="' + esc(r.shutuba_url) + '" target="_blank" rel="noopener">ネット競馬の出馬表 ↗</a><a class="chip" href="' + esc(r.odds_url) + '" target="_blank" rel="noopener">ネット競馬のオッズ ↗</a></div></div>';

    // ② 買い目を選ぶ
    const b = BT[G.bt], cols = colsFor();
    h += '<div class="card tl-card"><h2>② 買い目を選ぶ</h2><div class="tl-chips">' +
      Object.keys(BT).map(t => '<button class="chip' + (t === G.bt ? " on" : "") + '" data-act="bt" data-v="' + t + '">' + BT[t].label + "</button>").join("") + "</div>";
    if (b.n > 1) {
      h += '<div class="tl-chips">' + [["normal", "フォーメーション"], ["box", "ボックス"], ["nagashi", "流し"]].map(m => '<button class="chip' + (m[0] === G.mode ? " on" : "") + '" data-act="mode" data-v="' + m[0] + '">' + m[1] + "</button>").join("") +
        (b.ordered && G.mode === "nagashi" ? '<label class="chip" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="g-multi"' + (G.multi ? " checked" : "") + ">マルチ</label>" : "") + "</div>";
    }
    const units = b.waku
      ? [1,2,3,4,5,6,7,8].map(w => ({ id: w, waku: w, hs: wakuHorses(w) })).filter(u => u.hs.length)
      : r.horses.map(hh => ({ id: hh.umaban, waku: hh.waku, h: hh }));
    h += '<div class="tl-tbl"><table><thead><tr>' + cols.map((c, i) => '<th class="c">' + c + '<br><button class="tl-btn s" data-act="all" data-col="' + i + '">全</button></th>').join("") +
      (b.waku ? "<th>枠</th><th>馬</th>" : '<th class="c">枠</th><th class="c">馬番</th><th>馬名</th><th>騎手</th><th class="r">単勝</th><th class="c">人気</th>') + "</tr></thead><tbody>";
    units.forEach(u => {
      const off = !b.waku && (u.h.cancel || u.h.umaban == null);
      const picked = cols.some((c, i) => G.sel[i].has(u.id));
      h += '<tr class="' + (off ? "off" : picked ? "pick" : "") + '">' + cols.map((c, i) => '<td class="c"><input type="checkbox" data-act="sel" data-col="' + i + '" data-id="' + u.id + '"' + (G.sel[i].has(u.id) ? " checked" : "") + (off ? " disabled" : "") + "></td>").join("");
      if (b.waku) h += '<td><span class="waku w' + u.waku + '">' + u.waku + '</span></td><td class="nm">' + u.hs.map(x => x.umaban + " " + esc(x.name)).join("<br>") + "</td>";
      else {
        const o = tanOdds(u.id);
        h += '<td class="c"><span class="waku w' + u.waku + '">' + (u.waku || "") + '</span></td><td class="c"><b>' + (u.id || "") + '</b></td><td class="nm">' + esc(u.h.name) + (u.h.cancel ? ' <span class="tag">取消</span>' : "") + '<div class="tl-sub">' + esc(u.h.sexage + " " + u.h.kinryo) + "</div></td><td>" + esc(u.h.jockey) + '</td><td class="r">' + (o ? f1(o.min) : "—") + '</td><td class="c">' + (o ? esc(o.ninki) : "") + "</td>";
      }
      h += "</tr>";
    });
    h += "</tbody></table></div>";
    const g = generate();
    h += '<div class="tl-row" style="margin-top:12px;justify-content:space-between;align-items:center"><div><b style="font-size:18px">' + g.keys.length + "点</b>" + (g.msg ? ' <span class="tl-sub">' + esc(g.msg) + "</span>" : "") + "</div>" +
      '<div class="tl-row"><button class="tl-btn" data-act="clearsel">選択をクリア</button><button class="tl-btn g" data-act="add"' + (g.keys.length ? "" : " disabled") + ">買い目に追加</button></div></div>" +
      '<p class="tl-note">券種や買い方を変えて、何回でも追加できます。追加した買い目はすべてまとめて合成オッズを計算します。</p></div>';

    // ③ 買い目一覧
    h += '<div class="card tl-card"><h2>③ 買い目一覧 <span class="tag">' + G.cart.length + "点</span></h2>";
    if (!G.cart.length) h += '<p class="tl-note">まだ買い目がありません。②で選んで「買い目に追加」を押してください。</p>';
    else {
      h += '<div class="tl-tbl"><table><thead><tr><th>券種</th><th>組み合わせ</th><th class="r">オッズ</th><th class="c">人気</th><th></th></tr></thead><tbody>';
      G.cart.forEach((c, i) => {
        const o = oddsOf(c.t, c.k);
        h += '<tr class="' + (o ? "" : "off") + '"><td>' + BT[c.t].label + "</td><td><b>" + esc(comboLabel(c.t, c.k)) + '</b><div class="tl-sub" style="white-space:normal">' + esc(comboNames(c.t, c.k)) + '</div></td><td class="r">' +
          (o ? (BT[c.t].range ? f1(o.min) + "〜" + f1(o.max) : f1(o.min)) : "発売なし") + '</td><td class="c">' + (o ? esc(o.ninki) : "") + '</td><td class="c"><button class="tl-x" data-act="del" data-i="' + i + '" title="削除">×</button></td></tr>';
      });
      h += '</tbody></table></div><div class="tl-row" style="margin-top:10px"><button class="tl-btn s" data-act="clearcart">すべて削除</button></div>';
    }
    h += "</div>";

    // ④ 合成オッズ
    h += drawResult();
  }
  root.innerHTML = h;
}

function drawResult(){
  const items = G.cart.map(c => ({ c, o: oddsOf(c.t, c.k) })).filter(x => x.o);
  const miss = G.cart.length - items.length;
  let h = '<div class="card tl-card"><h2>④ 合成オッズ</h2>';
  if (!items.length) return h + '<p class="tl-note">買い目を追加すると、ここに合成オッズが表示されます。</p></div>';
  const hasRange = items.some(x => BT[x.c.t].range);
  const gMin = gosei(items.map(x => x.o.min)), gMax = gosei(items.map(x => x.o.max));
  const need = 100 / gMin;
  h += '<div class="big"><div><span>合成オッズ' + (hasRange ? "（下限〜上限）" : "") + '</span><b class="' + (gMin < 1 ? "ng" : "ok") + '">' + f2(gMin) + (hasRange && gMax - gMin > 0.005 ? "〜" + f2(gMax) : "") + '倍</b></div>' +
    "<div><span>点数</span><b>" + items.length + "点</b></div>" +
    "<div><span>期待値1を超えるのに必要な的中率</span><b>" + (need >= 100 ? "100%超" : f1(need) + "%") + "</b></div></div>";
  if (gMin < 1) h += '<div class="tl-warn">合成オッズが1倍を下回っています。どれが当たっても、払戻が購入金額の合計を下回ります（トリガミ）。点数を減らすか、低いオッズの買い目を削りましょう。</div>';
  const types = new Set(items.map(x => x.c.t));
  if (types.size > 1 || items.filter(x => BT[x.c.t].range).length > 1)
    h += '<div class="tl-warn">同時に当たる可能性がある買い目（複勝・ワイドの複数点、券種の組み合わせなど）が含まれています。合成オッズは「どれか1つだけ当たる」前提の計算なので目安としてください（実際は同時的中で払戻が増えることがあります）。</div>';
  if (miss) h += '<div class="tl-warn">オッズが取得できない買い目が' + miss + "点あります（取消・発売なしなど）。計算から外しています。</div>";

  // 資金配分
  const odds = items.map(x => x.o.min), al = allocate(odds, G.budget);
  h += '<h2 style="margin-top:18px">資金配分（どれが当たっても払戻がそろうように）</h2>' +
    '<div class="tl-row" style="margin-bottom:10px"><label class="tl-f">予算（円）<input class="tl-in" id="g-budget" type="number" min="100" step="100" value="' + G.budget + '" style="width:140px"></label>' +
    [1000, 3000, 5000, 10000].map(v => '<button class="tl-btn s" data-act="budget" data-v="' + v + '">' + yen(v) + "</button>").join("") + "</div>";
  if (!al) h += '<p class="tl-note">予算が足りません。最低 ' + yen(items.length * 100) + " 必要です（1点100円から）。</p>";
  else {
    const total = al.reduce((a, b) => a + b, 0);
    const pays = al.map((v, i) => v * odds[i]);
    const pMin = Math.min(...pays), pMax = Math.max(...pays);
    h += '<div class="big"><div><span>購入金額の合計</span><b>' + yen(total) + "</b></div><div><span>的中時の払戻" + (hasRange ? "（下限オッズで計算）" : "") + '</span><b class="' + (pMin < total ? "ng" : "ok") + '">' + yen(pMin) + (pMax - pMin >= 1 ? "〜" + yen(pMax) : "") + "</b></div></div>";
    h += '<div class="tl-tbl"><table><thead><tr><th>券種</th><th>組み合わせ</th><th class="r">オッズ</th><th class="r">金額</th><th class="r">的中時の払戻</th><th class="r">収支</th></tr></thead><tbody>';
    items.forEach((x, i) => {
      const p = pays[i];
      h += "<tr><td>" + BT[x.c.t].label + "</td><td>" + esc(comboLabel(x.c.t, x.c.k)) + '</td><td class="r">' + f1(odds[i]) + '</td><td class="r"><b>' + yen(al[i]) + '</b></td><td class="r">' + yen(p) + '</td><td class="r" style="color:var(--' + (p >= total ? "brand" : "red") + ')">' + (p >= total ? "+" : "") + yen(p - total) + "</td></tr>";
    });
    h += "</tbody></table></div>";
    const flat = odds.map(o => o * 100), trig = flat.filter(p => p < items.length * 100).length;
    h += '<p class="tl-note">参考：全部100円ずつ買った場合は 合計' + yen(items.length * 100) + "、払戻 " + yen(Math.min(...flat)) + "〜" + yen(Math.max(...flat)) + (trig ? "（うち" + trig + "点はトリガミ）" : "") + "。</p>";
  }
  h += '<details class="tl-note" style="margin-top:10px"><summary>合成オッズの計算方法</summary>合成オッズ ＝ 1 ÷（1 ÷ オッズ1 ＋ 1 ÷ オッズ2 ＋ …）。複数の買い目を「1つの馬券」とみなしたときのオッズです。合成オッズ × 必要な的中率 ＝ 1 なので、この買い目全体の的中率が上の「必要な的中率」を超えると見込めれば、期待値が1を超えます。</details></div>';
  return h;
}

function mountGosei(root){
  drawGosei(root);
  const tick = async () => { if (!alive(root)) { clearInterval(G.timer); G.timer = null; return; } if (!G.race) return; try { await loadOdds(cartTypes(), true); } catch (e) { G.err = e.message; } drawGosei(root); };
  if (G.auto && !G.timer) G.timer = setInterval(tick, 60000);
  root.addEventListener("click", async e => {
    const el = e.target.closest("[data-act]"); if (!el || el.tagName === "INPUT") return;
    const a = el.dataset.act;
    if (a === "load") return loadRace(root, $("#g-url", root).value.trim(), $("#g-label", root).value.trim());
    if (a === "recent") { $("#g-url", root).value = el.dataset.url; return loadRace(root, el.dataset.url, el.dataset.label); }
    if (a === "refresh") { el.disabled = true; el.textContent = "更新中…"; try { G.err = ""; await loadOdds(cartTypes(), true); } catch (er) { G.err = er.message; } return drawGosei(root); }
    if (a === "bt") { G.bt = el.dataset.v; G.sel = [new Set(), new Set(), new Set()]; if (BT[G.bt].n === 1) G.mode = "normal"; try { await loadOdds([BT[G.bt].api]); } catch (er) { G.err = er.message; } return drawGosei(root); }
    if (a === "mode") { G.mode = el.dataset.v; G.sel = [new Set(), new Set(), new Set()]; return drawGosei(root); }
    if (a === "all") {
      const i = +el.dataset.col, ids = $$('input[data-act="sel"][data-col="' + i + '"]:not(:disabled)', root).map(x => +x.dataset.id);
      const allOn = ids.every(id => G.sel[i].has(id)); ids.forEach(id => allOn ? G.sel[i].delete(id) : G.sel[i].add(id)); return drawGosei(root);
    }
    if (a === "clearsel") { G.sel = [new Set(), new Set(), new Set()]; return drawGosei(root); }
    if (a === "add") {
      const g = generate(); const have = new Set(G.cart.map(c => c.t + ":" + c.k));
      g.keys.forEach(k => { if (!have.has(G.bt + ":" + k)) G.cart.push({ t: G.bt, k }); });
      G.sel = [new Set(), new Set(), new Set()];
      try { await loadOdds([BT[G.bt].api]); } catch (er) { G.err = er.message; }
      saveCart(); return drawGosei(root);
    }
    if (a === "del") { G.cart.splice(+el.dataset.i, 1); saveCart(); return drawGosei(root); }
    if (a === "clearcart") { if (confirm("買い目をすべて削除しますか？")) { G.cart = []; saveCart(); drawGosei(root); } return; }
    if (a === "budget") { G.budget = +el.dataset.v; return drawGosei(root); }
  });
  root.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.act === "sel") { const i = +t.dataset.col, id = +t.dataset.id; t.checked ? G.sel[i].add(id) : G.sel[i].delete(id); return drawGosei(root); }
    if (t.id === "g-multi") { G.multi = t.checked; return drawGosei(root); }
    if (t.id === "g-budget") { G.budget = Math.max(100, Math.floor((+t.value || 0) / 100) * 100); return drawGosei(root); }
    if (t.id === "g-auto") { G.auto = t.checked; clearInterval(G.timer); G.timer = G.auto ? setInterval(tick, 60000) : null; }
    if (t.id === "g-label") G.label = t.value.trim();
  });
  root.addEventListener("keydown", e => { if (e.key === "Enter" && (e.target.id === "g-url" || e.target.id === "g-label")) { e.preventDefault(); loadRace(root, $("#g-url", root).value.trim(), $("#g-label", root).value.trim()); } });
}

/* ================================================================
   買い目・資金配分計算機（手入力）
   ================================================================ */
function mountManual(root){
  let rows = load("klab-manual-rows", [{ name: "", odds: "" }, { name: "", odds: "" }, { name: "", odds: "" }]), budget = load("klab-manual-budget", 1000);
  function result(){
    const valid = rows.map((r, i) => ({ r, i, o: num(r.odds) })).filter(x => x.o);
    let h = "<h2>結果</h2>";
    if (!valid.length) return h + '<p class="tl-note">オッズを入力すると、合成オッズと資金配分が表示されます。</p>';
    const odds = valid.map(x => x.o), g = gosei(odds), al = allocate(odds, budget);
    h += '<div class="big"><div><span>合成オッズ</span><b class="' + (g < 1 ? "ng" : "ok") + '">' + f2(g) + '倍</b></div><div><span>点数</span><b>' + odds.length + "点</b></div><div><span>必要な的中率</span><b>" + f1(Math.min(100, 100 / g)) + "%</b></div></div>";
    if (g < 1) h += '<div class="tl-warn">合成オッズが1倍を下回っています。どれが当たってもトリガミです。</div>';
    if (!al) return h + '<p class="tl-note">予算が足りません（最低 ' + yen(odds.length * 100) + "）。</p>";
    const total = al.reduce((a, b) => a + b, 0);
    return h + '<div class="tl-tbl"><table><thead><tr><th>買い目</th><th class="r">オッズ</th><th class="r">金額</th><th class="r">的中時の払戻</th><th class="r">収支</th></tr></thead><tbody>' +
      valid.map((x, j) => { const p = al[j] * x.o; return "<tr><td>" + esc(x.r.name || "買い目" + (x.i + 1)) + '</td><td class="r">' + f1(x.o) + '</td><td class="r"><b>' + yen(al[j]) + '</b></td><td class="r">' + yen(p) + '</td><td class="r" style="color:var(--' + (p >= total ? "brand" : "red") + ')">' + (p >= total ? "+" : "") + yen(p - total) + "</td></tr>"; }).join("") +
      '</tbody></table></div><p class="tl-note">合計 ' + yen(total) + "。100円単位で、どれが当たっても払戻がそろうように配分しています。</p>";
  }
  function draw(){
    let h = '<div class="card tl-card"><h2>買い目とオッズを入力</h2><div class="tl-tbl"><table><thead><tr><th>買い目（メモ）</th><th>オッズ</th><th></th></tr></thead><tbody>';
    rows.forEach((r, i) => { h += '<tr><td><input class="tl-in" data-i="' + i + '" data-k="name" value="' + esc(r.name) + '" placeholder="例：馬連 3-7" style="width:100%"></td><td><input class="tl-in" data-i="' + i + '" data-k="odds" value="' + esc(r.odds) + '" inputmode="decimal" placeholder="12.5" style="width:110px"></td><td><button class="tl-x" data-act="del" data-i="' + i + '">×</button></td></tr>'; });
    h += '</tbody></table></div><div class="tl-row" style="margin-top:10px"><button class="tl-btn" data-act="addrow">＋ 行を追加</button><label class="tl-f">予算（円）<input class="tl-in" id="m-budget" type="number" step="100" min="100" value="' + budget + '" style="width:140px"></label></div></div>';
    root.innerHTML = h + '<div class="card tl-card" id="m-res">' + result() + "</div>";
  }
  const persist = () => { save("klab-manual-rows", rows); save("klab-manual-budget", budget); };
  root.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (!el) return;
    if (el.dataset.act === "addrow") rows.push({ name: "", odds: "" });
    if (el.dataset.act === "del") { rows.splice(+el.dataset.i, 1); if (!rows.length) rows.push({ name: "", odds: "" }); }
    persist(); draw(); });
  root.addEventListener("input", e => { const t = e.target;
    if (t.dataset.k) rows[+t.dataset.i][t.dataset.k] = t.value;
    else if (t.id === "m-budget") budget = Math.max(100, Math.floor((+t.value || 0) / 100) * 100);
    else return;
    persist(); $("#m-res", root).innerHTML = result(); });
  draw();
}

/* ================================================================
   期待値計算機
   ================================================================ */
function mountEV(root){
  let rows = load("klab-ev-rows", [{ name: "", odds: "", p: "" }, { name: "", odds: "", p: "" }, { name: "", odds: "", p: "" }]), bank = load("klab-ev-bank", 30000);
  function calc(r){
    const o = num(r.odds), p = num(r.p);
    const ev = o && p ? o * p / 100 : null;
    const kelly = o && p && o > 1 ? (o * p / 100 - 1) / (o - 1) : null;
    const bet = kelly && kelly > 0 ? Math.floor(bank * kelly / 2 / 100 + 1e-9) * 100 : 0;
    return '<td class="r">' + (o ? f1(80 / o) + "%" : "—") + '<div class="tl-sub">単勝の目安</div></td>' +
      '<td class="r"><b style="color:var(--' + (ev == null ? "text" : ev > 1 ? "brand" : "red") + ')">' + (ev == null ? "—" : f2(ev)) + "</b></td>" +
      '<td class="c">' + (ev == null ? "" : ev > 1 ? '<span class="tag lv1">買い</span>' : '<span class="tag lv4">見送り</span>') + "</td>" +
      '<td class="r">' + (ev == null ? "—" : bet ? yen(bet) : "0円") + "</td>";
  }
  function draw(){
    let h = '<div class="card tl-card"><h2>オッズと、あなたが考える確率を入力</h2><div class="tl-tbl"><table><thead><tr><th>馬・買い目</th><th>オッズ</th><th>あなたの確率(%)</th><th class="r">市場の確率</th><th class="r">期待値</th><th class="c">判定</th><th class="r">賭け金の目安</th><th></th></tr></thead><tbody>';
    rows.forEach((r, i) => {
      h += '<tr data-row="' + i + '"><td><input class="tl-in" data-i="' + i + '" data-k="name" value="' + esc(r.name) + '" placeholder="例：単勝 5番" style="width:140px"></td>' +
        '<td><input class="tl-in" data-i="' + i + '" data-k="odds" value="' + esc(r.odds) + '" inputmode="decimal" placeholder="6.0" style="width:80px"></td>' +
        '<td><input class="tl-in" data-i="' + i + '" data-k="p" value="' + esc(r.p) + '" inputmode="decimal" placeholder="20" style="width:80px"></td>' +
        calc(r) + '<td><button class="tl-x" data-act="del" data-i="' + i + '">×</button></td></tr>';
    });
    h += '</tbody></table></div><div class="tl-row" style="margin-top:10px"><button class="tl-btn" data-act="addrow">＋ 行を追加</button><label class="tl-f">軍資金（円）<input class="tl-in" id="ev-bank" type="number" step="1000" value="' + bank + '" style="width:150px"></label></div>' +
      '<p class="tl-note">期待値 ＝ あなたの確率 × オッズ。1を超えたら「買う価値がある」馬券です。市場の確率は単勝の控除率20%で計算した目安（80 ÷ オッズ）です。賭け金の目安は、ケリー基準の半分（ハーフケリー）で計算しています。くわしくは <a href="#/l/baken-02">オッズと期待値</a>・<a href="#/l/baken-04">資金管理</a> のレッスンへ。</p></div>';
    root.innerHTML = h;
  }
  function refresh(i){
    const tr = $('tr[data-row="' + i + '"]', root); if (!tr) return;
    const tds = tr.children; for (let k = 0; k < 4; k++) tds[3].remove();
    tds[2].insertAdjacentHTML("afterend", calc(rows[i]));
  }
  const persist = () => { save("klab-ev-rows", rows); save("klab-ev-bank", bank); };
  root.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (!el) return;
    if (el.dataset.act === "addrow") rows.push({ name: "", odds: "", p: "" });
    if (el.dataset.act === "del") { rows.splice(+el.dataset.i, 1); if (!rows.length) rows.push({ name: "", odds: "", p: "" }); }
    persist(); draw(); });
  root.addEventListener("input", e => { const t = e.target;
    if (t.dataset.k) { rows[+t.dataset.i][t.dataset.k] = t.value; persist(); refresh(+t.dataset.i); }
    else if (t.id === "ev-bank") { bank = Math.max(0, +t.value || 0); persist(); rows.forEach((r, i) => refresh(i)); } });
  draw();
}

/* ================================================================
   オッズ→確率 換算表
   ================================================================ */
function mountOddsProb(root){
  const TAKE = [["単勝・複勝", 20], ["枠連・馬連・ワイド", 22.5], ["馬単・3連複", 25], ["3連単", 27.5]];
  let ti = 0, val = "";
  function draw(){
    const back = 100 - TAKE[ti][1], o = num(val);
    let h = '<div class="card tl-card"><h2>オッズを確率に直す</h2><div class="tl-chips">' + TAKE.map((t, i) => '<button class="chip' + (i === ti ? " on" : "") + '" data-act="t" data-i="' + i + '">' + t[0] + "（控除率" + t[1] + "%）</button>").join("") + "</div>" +
      '<div class="tl-row"><label class="tl-f">オッズ<input class="tl-in" id="op-v" inputmode="decimal" value="' + esc(val) + '" placeholder="例：8.0" style="width:140px"></label>' +
      (o ? '<div class="big" style="margin:0;flex:1"><div><span>支持率（市場が考える確率）</span><b>' + f1(back / o) + "%</b></div><div><span>何回に1回</span><b>" + f1(o * 100 / back) + "回に1回</b></div></div>" : "") + "</div>" +
      '<p class="tl-note">支持率 ≒ ' + back + " ÷ オッズ。オッズは「みんなの予想」です。あなたの見立てがこの確率より高ければ、過小評価されている馬券です。</p></div>";
    const list = [1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 50, 100, 200, 500, 1000];
    h += '<div class="card tl-card"><h2>換算表（' + TAKE[ti][0] + '）</h2><div class="tl-tbl"><table><thead><tr><th class="r">オッズ</th><th class="r">支持率</th><th class="r">何回に1回</th><th class="r">期待値1に必要な確率</th></tr></thead><tbody>' +
      list.map(x => '<tr><td class="r"><b>' + f1(x) + '倍</b></td><td class="r">' + f2(back / x) + '%</td><td class="r">' + f1(x * 100 / back) + '回</td><td class="r">' + f2(100 / x) + "%</td></tr>").join("") + "</tbody></table></div>" +
      '<p class="tl-note">「期待値1に必要な確率」＝ 100 ÷ オッズ。あなたの確率がこれを上回れば、期待値が1を超えます。</p></div>';
    root.innerHTML = h;
  }
  root.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (el) { ti = +el.dataset.i; draw(); } });
  root.addEventListener("input", e => { if (e.target.id === "op-v") { val = e.target.value; const pos = e.target.selectionStart; draw(); const n = $("#op-v", root); n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} } });
  draw();
}

/* ================================================================
   ラップ計算・ペース判定
   ================================================================ */
function mountLap(root){
  let text = load("klab-lap", "12.0-10.8-11.2-11.5-11.6-12.1");
  function draw(){
    const laps = (text.match(/\d+(\.\d+)?/g) || []).map(Number).filter(v => v > 0 && v < 30);
    let h = '<div class="card tl-card"><h2>ラップを入力</h2><label class="tl-f">ネット競馬やJRAのレース結果のラップを貼り付け（区切りは「-」やスペースでOK）<textarea class="tl-in" id="lap-in">' + esc(text) + "</textarea></label></div>";
    if (laps.length >= 4) {
      const partial = laps[0] < 9.5; // 距離が200mで割り切れないとき、最初は100m・150mなどの半端
      const L = laps, total = L.reduce((a, b) => a + b, 0);
      const dist = (L.length - (partial ? 1 : 0)) * 200 + (partial ? (L[0] < 8 ? 100 : 150) : 0);
      const body = partial ? L.slice(1) : L;
      const f3 = body.slice(0, 3).reduce((a, b) => a + b, 0), l3 = L.slice(-3).reduce((a, b) => a + b, 0);
      const diff = f3 - l3;
      const pace = diff <= -1.0 ? ["ハイペース", "lv4", "前半が速く、前の馬には厳しい流れ。差し・追い込みが有利になりやすい"] : diff >= 1.0 ? ["スローペース", "lv1", "前半がゆっくりで、前に行った馬が有利になりやすい。後半の瞬発力勝負"] : ["平均ペース", "lv2", "前半と後半の差が小さい流れ。能力どおりに決まりやすい"];
      const mid = body.length >= 5 ? body.slice(2, -2) : [];
      const maxL = Math.max(...L), minL = Math.min(...body);
      const m = Math.floor(total / 60), s = total - m * 60;
      h += '<div class="card tl-card"><h2>判定 <span class="tag ' + pace[1] + '">' + pace[0] + "</span></h2>" +
        '<div class="big"><div><span>走破タイム（約' + dist + "m）</span><b>" + (m ? m + ":" : "") + (m ? s.toFixed(1).padStart(4, "0") : s.toFixed(1)) + "</b></div><div><span>前半3ハロン</span><b>" + f1(f3) + "</b></div><div><span>後半3ハロン（上がり）</span><b>" + f1(l3) + '</b></div><div><span>前半 − 後半</span><b class="' + (diff <= -1 ? "ng" : diff >= 1 ? "ok" : "") + '">' + (diff > 0 ? "+" : "") + f1(diff) + "秒</b></div>" +
        (body.length >= 8 ? "<div><span>前半1000m</span><b>" + f1(body.slice(0, 5).reduce((a, b) => a + b, 0)) + "</b></div>" : "") + "</div>" +
        '<p class="tl-note">' + pace[2] + "。</p>" +
        '<div class="lapbars">' + L.map((v, i) => '<div class="' + (v >= 12.5 ? "slow" : "") + '" style="height:' + Math.max(8, (maxL + 0.6 - v) / (maxL + 0.6 - minL) * 100) + '%"><span>' + v.toFixed(1) + "</span></div>").join("") + "</div>" +
        '<p class="tl-note">棒が高いほど速い区間です（12.5秒以上はオレンジ）。' + (mid.length ? "中盤（" + mid.map(v => v.toFixed(1)).join("-") + "）がゆるんでいれば、後半の瞬発力勝負になりやすい形です。" : "") + (partial ? "最初のラップは200m未満の半端な区間として扱っています。" : "") + "</p>" +
        '<p class="tl-note">判定は「前半3ハロン − 後半3ハロン」が −1.0秒以下でハイ、+1.0秒以上でスローとした目安です。コースの形（下り坂スタートなど）でも変わるので、<a href="#/l/tenkai-02">ラップ分析の仕方</a> もあわせて確認しましょう。</p></div>';
    } else h += '<div class="card tl-card"><p class="tl-note">ラップを4つ以上入力すると判定が表示されます。</p></div>';
    root.innerHTML = h;
  }
  root.addEventListener("change", e => { if (e.target.id === "lap-in") { text = e.target.value; save("klab-lap", text); draw(); } });
  draw();
}

/* ================================================================
   予想チェックリスト
   ================================================================ */
const CHECK = [
  ["① 舞台を確認", ["コースの特徴（直線の長さ・坂・最初のコーナーまでの距離）を確認した", "有利な枠・脚質・血統の傾向を⑦舞台で確認した"]],
  ["② 馬を評価", ["前走の着順だけでなく、レースレベルと不利（映像）を確認した", "今回の距離・コース・馬場への適性を確認した", "ローテーション（間隔・叩き何戦目）を確認した"]],
  ["③ 展開と馬場", ["逃げ馬の数と「どうしても逃げたい度」からペースを予想した", "当日の同じ馬場のレースを3つ以上見て、トラックバイアスを確認した", "馬場状態の変化（雨・含水率）を反映した"]],
  ["④ 人と状態", ["騎手・乗り替わりの意味を確認した", "追い切り・馬体重・パドックで大きな不安がないか確認した"]],
  ["⑤ 馬券", ["印をつけ、本命の根拠を1〜2行で書いた", "期待値が1を超える馬券か確認した（オッズと自分の確率）", "点数・合成オッズ・トリガミを確認した", "金額は1レースの上限（軍資金の2〜5%）以内"]],
  ["⑥ レース後", ["結果を記録し、外れた理由を4分類で振り返る準備ができている"]],
];
function mountCheck(root){
  let on = load("klab-check", {});
  function draw(){
    const all = CHECK.reduce((a, c) => a + c[1].length, 0), done = Object.values(on).filter(Boolean).length;
    let h = '<div class="card tl-card chk"><div class="race-h"><h2>予想チェックリスト <span class="tag lv1">' + done + " / " + all + '</span></h2><button class="tl-btn s" data-act="reset">リセット</button></div>';
    CHECK.forEach((c, gi) => { h += "<h3>" + c[0] + "</h3><ul>" + c[1].map((t, i) => { const k = gi + "-" + i; return '<li><label><input type="checkbox" data-k="' + k + '"' + (on[k] ? " checked" : "") + "><span>" + esc(t) + "</span></label></li>"; }).join("") + "</ul>"; });
    h += '<p class="tl-note">全部にチェックがつかなくても大丈夫です。自分がよくやってしまう外れ方（<a href="#/l/jissen-04">失敗事例集</a>）の項目から習慣にしましょう。</p></div>';
    root.innerHTML = h;
  }
  root.addEventListener("change", e => { const k = e.target.dataset.k; if (k) { on[k] = e.target.checked; save("klab-check", on); draw(); } });
  root.addEventListener("click", e => { if (e.target.closest('[data-act="reset"]')) { on = {}; save("klab-check", on); draw(); } });
  draw();
}

/* ================================================================
   予想ノート（収支管理と共通のデータ）
   ================================================================ */
const NOTE_KEY = "klab-notes";
const REASONS = ["", "評価のミス", "読みのミス", "買い方のミス", "不運"];
const KENSHU = ["単勝", "複勝", "枠連", "馬連", "ワイド", "馬単", "3連複", "3連単", "複数"];
const PLACES = ["札幌", "函館", "福島", "新潟", "東京", "中山", "中京", "京都", "阪神", "小倉", "その他"];
function today(){ const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function mountNote(root){
  let notes = load(NOTE_KEY, []), edit = null;
  const blank = () => ({ id: Date.now(), date: today(), place: "中山", race: "", kenshu: "単勝", conf: "B", mark: "", reason: "", bet: "", stake: "", pay: "", miss: "", memo: "" });
  function form(n){
    const sel = (k, arr) => '<select class="tl-in" data-k="' + k + '">' + arr.map(v => "<option" + (n[k] === v ? " selected" : "") + ">" + esc(v) + "</option>").join("") + "</select>";
    const inp = (k, ph, w, t) => '<input class="tl-in" data-k="' + k + '" value="' + esc(n[k]) + '" placeholder="' + esc(ph) + '"' + (t ? ' type="' + t + '"' : "") + (w ? ' style="width:' + w + '"' : "") + ">";
    return '<div class="card tl-card"><h2>' + (notes.some(x => x.id === n.id) ? "ノートを編集" : "新しいノート") + '</h2><div class="tl-grid">' +
      '<label class="tl-f">日付' + inp("date", "", "", "date") + '</label><label class="tl-f">競馬場' + sel("place", PLACES) + '</label><label class="tl-f">レース' + inp("race", "例：11R ラピスラズリS") + '</label>' +
      '<label class="tl-f">券種' + sel("kenshu", KENSHU) + '</label><label class="tl-f">自信度' + sel("conf", ["A", "B", "C"]) + '</label><label class="tl-f">購入金額（円）' + inp("stake", "1000", "", "number") + '</label><label class="tl-f">払戻金（円）' + inp("pay", "0", "", "number") + "</label></div>" +
      '<label class="tl-f" style="margin-top:10px">印（◎○▲△）' + inp("mark", "例：◎5 ○3 ▲12 △1,8") + '</label>' +
      '<label class="tl-f" style="margin-top:10px">本命の根拠<textarea class="tl-in" data-k="reason" placeholder="例：内枠の先行馬。逃げ馬が1頭で前残り濃厚">' + esc(n.reason) + "</textarea></label>" +
      '<label class="tl-f" style="margin-top:10px">買い目' + inp("bet", "例：馬連 5-3,12,1,8") + "</label>" +
      '<div class="tl-grid" style="margin-top:10px"><label class="tl-f">外れた理由（4分類）' + sel("miss", REASONS) + "</label></div>" +
      '<label class="tl-f" style="margin-top:10px">振り返りメモ<textarea class="tl-in" data-k="memo" placeholder="次にどうするかを1行で">' + esc(n.memo) + "</textarea></label>" +
      '<div class="tl-row" style="margin-top:12px"><button class="tl-btn g" data-act="save">保存</button><button class="tl-btn" data-act="cancel">キャンセル</button></div></div>';
  }
  function draw(){
    let h = edit ? form(edit) : '<div class="tl-row" style="margin-bottom:14px"><button class="tl-btn g" data-act="new">＋ 新しいノートを書く</button>' + (notes.length ? '<button class="tl-btn" data-act="csv">CSVで書き出す</button>' : "") + '<a class="tl-btn" href="#/t/shushi">収支・回収率を見る</a></div>';
    h += '<div class="card tl-card"><h2>ノート一覧 <span class="tag">' + notes.length + "件</span></h2>";
    if (!notes.length) h += '<p class="tl-note">まだノートがありません。予想した内容・根拠・結果を記録して、あとから見返しましょう。データはこのブラウザに保存されます。</p>';
    else {
      h += '<div class="tl-tbl"><table><thead><tr><th>日付</th><th>レース</th><th>券種</th><th class="c">自信</th><th class="r">購入</th><th class="r">払戻</th><th>外れた理由</th><th></th></tr></thead><tbody>' +
        notes.slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).map(n => {
          const s = +n.stake || 0, p = +n.pay || 0;
          return "<tr><td>" + esc(n.date) + '</td><td class="nm">' + esc(n.place + " " + n.race) + '<div class="tl-sub" style="white-space:normal">' + esc(n.mark) + "</div></td><td>" + esc(n.kenshu) + '</td><td class="c">' + esc(n.conf) + '</td><td class="r">' + yen(s) + '</td><td class="r" style="color:var(--' + (p > s ? "brand" : p ? "text" : "muted") + ')">' + yen(p) + "</td><td>" + esc(n.miss) + '</td><td><button class="tl-btn s" data-act="edit" data-id="' + n.id + '">編集</button> <button class="tl-x" data-act="del" data-id="' + n.id + '">×</button></td></tr>';
        }).join("") + "</tbody></table></div>";
    }
    root.innerHTML = h + "</div>";
  }
  root.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (!el) return; const a = el.dataset.act;
    if (a === "new") edit = blank();
    if (a === "cancel") edit = null;
    if (a === "edit") edit = Object.assign({}, notes.find(n => n.id === +el.dataset.id));
    if (a === "save") { $$("[data-k]", root).forEach(x => edit[x.dataset.k] = x.value); const i = notes.findIndex(n => n.id === edit.id); if (i >= 0) notes[i] = edit; else notes.push(edit); save(NOTE_KEY, notes); edit = null; }
    if (a === "del") { if (!confirm("このノートを削除しますか？")) return; notes = notes.filter(n => n.id !== +el.dataset.id); save(NOTE_KEY, notes); }
    if (a === "csv") {
      const cols = ["date", "place", "race", "kenshu", "conf", "mark", "reason", "bet", "stake", "pay", "miss", "memo"];
      const head = ["日付", "競馬場", "レース", "券種", "自信度", "印", "根拠", "買い目", "購入金額", "払戻金", "外れた理由", "メモ"];
      const csv = "﻿" + [head].concat(notes.map(n => cols.map(c => n[c] == null ? "" : n[c]))).map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
      const aEl = document.createElement("a"); aEl.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); aEl.download = "yosou-note.csv"; aEl.click(); return;
    }
    draw(); });
  draw();
}

/* ================================================================
   収支・回収率の管理（予想ノートのデータを集計）
   ================================================================ */
function mountShushi(root){
  const notes = load(NOTE_KEY, []);
  const sum = arr => { const s = arr.reduce((a, n) => a + (+n.stake || 0), 0), p = arr.reduce((a, n) => a + (+n.pay || 0), 0), hit = arr.filter(n => (+n.pay || 0) > 0).length; return { n: arr.length, s, p, hit }; };
  const row = (label, x) => "<tr><td><b>" + esc(label) + '</b></td><td class="r">' + x.n + '</td><td class="r">' + yen(x.s) + '</td><td class="r">' + yen(x.p) + '</td><td class="r" style="color:var(--' + (x.p >= x.s ? "brand" : "red") + ')">' + (x.p - x.s >= 0 ? "+" : "") + yen(x.p - x.s) + '</td><td class="r"><b style="color:var(--' + (x.p >= x.s ? "brand" : "red") + ')">' + (x.s ? f1(x.p / x.s * 100) + "%" : "—") + '</b></td><td class="r">' + (x.n ? f1(x.hit / x.n * 100) + "%" : "—") + "</td></tr>";
  const table = (title, key, order) => {
    const g = {}; notes.forEach(n => { const k = (typeof key === "function" ? key(n) : n[key]) || "（未入力）"; (g[k] = g[k] || []).push(n); });
    const ks = Object.keys(g).sort((a, b) => order ? order.indexOf(a) - order.indexOf(b) : b.localeCompare(a));
    return '<div class="card tl-card"><h2>' + title + '</h2><div class="tl-tbl"><table><thead><tr><th></th><th class="r">レース数</th><th class="r">購入</th><th class="r">払戻</th><th class="r">収支</th><th class="r">回収率</th><th class="r">的中率</th></tr></thead><tbody>' + ks.map(k => row(k, sum(g[k]))).join("") + "</tbody></table></div></div>";
  };
  if (!notes.length) { root.innerHTML = '<div class="card tl-card"><h2>収支・回収率</h2><p class="tl-note">まだデータがありません。<a href="#/t/note">予想ノート</a>に、購入金額と払戻金を記録すると、ここで自動的に集計されます。</p></div>'; return; }
  const all = sum(notes);
  let h = '<div class="card tl-card"><h2>全体</h2><div class="big"><div><span>回収率</span><b class="' + (all.p >= all.s ? "ok" : "ng") + '">' + (all.s ? f1(all.p / all.s * 100) : "—") + '%</b></div><div><span>収支</span><b class="' + (all.p >= all.s ? "ok" : "ng") + '">' + (all.p - all.s >= 0 ? "+" : "") + yen(all.p - all.s) + "</b></div><div><span>的中率</span><b>" + f1(all.hit / all.n * 100) + "%</b></div><div><span>レース数</span><b>" + all.n + '</b></div></div><p class="tl-note">データは <a href="#/t/note">予想ノート</a> から集計しています。目標は的中率ではなく回収率100%以上です。</p></div>';
  h += table("券種別", "kenshu", KENSHU.concat(["（未入力）"])) + table("自信度別", "conf", ["A", "B", "C", "（未入力）"]) + table("競馬場別", "place", PLACES.concat(["（未入力）"])) + table("月別", n => (n.date || "").slice(0, 7));
  const miss = notes.filter(n => n.miss);
  if (miss.length) {
    const c = {}; miss.forEach(n => c[n.miss] = (c[n.miss] || 0) + 1);
    h += '<div class="card tl-card"><h2>外れた理由（4分類）</h2><div class="tl-tbl"><table><thead><tr><th></th><th class="r">回数</th><th class="r">割合</th></tr></thead><tbody>' + REASONS.slice(1).map(r => "<tr><td><b>" + r + '</b></td><td class="r">' + (c[r] || 0) + '</td><td class="r">' + f1((c[r] || 0) / miss.length * 100) + "%</td></tr>").join("") + '</tbody></table></div><p class="tl-note">一番多いミスから直していきましょう（<a href="#/l/jissen-02">振り返りの方法</a>）。</p></div>';
  }
  root.innerHTML = h;
}

/* ================================================================
   予想ドリル（ネット競馬の過去レースで出題）
   ================================================================ */
const PLACES_CODE = { "01": "札幌", "02": "函館", "03": "福島", "04": "新潟", "05": "東京", "06": "中山", "07": "中京", "08": "京都", "09": "阪神", "10": "小倉" };
const COURSE_PLACE = { kokura: "10", niigata: "04", nakayama: "06", kyoto: "08", tokyo: "05", hanshin: "09", chukyo: "07", fukushima: "03", sapporo: "01", hakodate: "02" };
const MARKS = ["◎", "○", "▲", "△", "☆", "消"];
const PACE_JP = { S: "スロー", M: "平均", H: "ハイ" };
const D = {
  f: load("klab-drill-filter", { place: "", surface: "芝", dmin: 0, dmax: 9999, grade: "", from: 2021, to: new Date().getFullYear(), nonew: true }),
  q: null, res: null, marks: {}, pace: "", nige: "", reason: "", hide: load("klab-drill-hide", false),
  err: "", loading: "", miss: "", memo: "", saved: false,
};
const HIST = "klab-drill-history";
function courseLessons(){ return (window.KLAB_LESSONS || []).filter(l => /^[a-z]+-[td]\d+(in|out)?$/.test(l.id)); }
function courseOf(id){ const m = id.match(/^([a-z]+)-([td])(\d+)/); return m ? { place: COURSE_PLACE[m[1]] || "", surface: m[2] === "t" ? "芝" : "ダ", dist: +m[3] } : null; }
function lessonForRace(q){
  if (!q) return null;
  const pc = q.race_id.slice(4, 6);
  return courseLessons().find(l => { const c = courseOf(l.id); return c.place === pc && c.surface === q.info.surface && c.dist === q.info.dist; });
}
function saveCur(){ save("klab-drill-cur", D.q ? { race_id: D.q.race_id, marks: D.marks, pace: D.pace, nige: D.nige, reason: D.reason, done: !!D.res } : null); }
function rankCls(r){ return r === "1" ? "r1" : r === "2" ? "r2" : r === "3" ? "r3" : ""; }
function short(d){ return (d || "").replace(/^20(\d\d)\./, "$1."); }
function distOf(s){ const m = String(s || "").match(/(\d{3,4})/); return m ? +m[1] : 0; }
function lastCorner(p){ const a = String(p || "").split("-").filter(Boolean); return a.length ? +a[a.length - 1] : null; }
function firstCorner(p){ const a = String(p || "").split("-").filter(Boolean); return a.length ? +a[0] : null; }
function lapPace(laps){
  if (!laps || laps.length < 6) return null;
  const body = laps[0] < 9.5 ? laps.slice(1) : laps;
  const f3 = body.slice(0, 3).reduce((a, b) => a + b, 0), l3 = laps.slice(-3).reduce((a, b) => a + b, 0);
  const diff = f3 - l3;
  return { f3, l3, diff, pace: diff <= -1 ? "ハイ" : diff >= 1 ? "スロー" : "平均" };
}

async function drillLoad(root, rid){
  D.loading = "レースを読み込んでいます…"; D.err = ""; drawDrill(root);
  try {
    const q = await api("/api/drill/race?race_id=" + rid);
    D.q = q; D.res = null; D.marks = {}; D.pace = ""; D.nige = ""; D.reason = ""; D.miss = ""; D.memo = ""; D.saved = false;
    saveCur();
  } catch (e) { D.err = e.message; }
  D.loading = ""; drawDrill(root); window.scrollTo(0, 0);
}
async function drillRandom(root){
  D.loading = "条件に合うレースを探しています…（数秒かかることがあります）"; D.err = ""; drawDrill(root);
  try {
    const f = D.f, done = load(HIST, []).map(h => h.race_id).slice(-300).join(",");
    const p = new URLSearchParams({ place: f.place, surface: f.surface, dmin: f.dmin, dmax: f.dmax, grade: f.grade, from: f.from, to: f.to, nonew: f.nonew ? "1" : "", exclude: done });
    const r = await api("/api/drill/random?" + p);
    return drillLoad(root, r.race.race_id);
  } catch (e) { D.err = e.message; D.loading = ""; drawDrill(root); }
}
async function drillAnswer(root){
  D.loading = "答え合わせ中…"; drawDrill(root);
  try { const r = await api("/api/drill/race?part=result&race_id=" + D.q.race_id); D.res = r.result; D.res.urls = { result: r.result_url, movie: r.movie_url }; saveCur(); }
  catch (e) { D.err = e.message; }
  D.loading = ""; drawDrill(root); const t = $("#dr-result", root); if (t) t.scrollIntoView({ behavior: "smooth" });
}

/* ---- 仮想馬券（各100円） ---- */
function virtualBets(){
  const mk = D.marks, res = D.res, pay = res.payouts;
  const hon = +Object.keys(mk).find(k => mk[k] === "◎");
  const aite = Object.keys(mk).filter(k => ["○", "▲", "△", "☆"].includes(mk[k])).map(Number);
  const hit = (type, combo, sorted) => { const list = pay[type] || []; const c = sorted ? combo.slice().sort((a, b) => a - b) : combo; const x = list.find(p => (sorted ? p.combo.slice().sort((a, b) => a - b) : p.combo).join("-") === c.join("-")); return x ? x.pay : 0; };
  const bets = [];
  const add = (label, type, combos, sorted) => { if (!combos.length) return; let p = 0; combos.forEach(c => p += hit(type, c, sorted)); bets.push({ label, n: combos.length, stake: combos.length * 100, pay: p }); };
  if (hon) {
    add("単勝 ◎", "Tansho", [[hon]]);
    add("複勝 ◎", "Fukusho", [[hon]]);
    add("馬連 ◎→相手", "Umaren", aite.map(a => [hon, a]), true);
    add("ワイド ◎→相手", "Wide", aite.map(a => [hon, a]), true);
    if (aite.length >= 2) add("3連複 ◎軸→相手", "Fuku3", combos(aite, 2).map(c => [hon].concat(c)), true);
  }
  return { hon, aite, bets, stake: bets.reduce((a, b) => a + b.stake, 0), pay: bets.reduce((a, b) => a + b.pay, 0) };
}

function commentary(){
  const q = D.q, res = D.res, rows = res.rows, H = n => q.horses.find(h => h.umaban === n) || {};
  const out = [], heads = rows.length;
  const lp = lapPace(res.laps), netPace = PACE_JP[res.pace] || "";
  const actual = netPace || (lp && lp.pace) || "";
  if (lp) out.push("【ペース】前半3ハロン " + f1(lp.f3) + " − 後半3ハロン " + f1(lp.l3) + " ＝ " + (lp.diff > 0 ? "+" : "") + f1(lp.diff) + "秒" + (netPace ? "。ネット競馬の判定は「" + netPace + "ペース」" : "") + "。" + (D.pace ? "あなたの予想は「" + D.pace + "」で、" + (D.pace === actual ? "【的中】です。" : "外れでした。") : ""));
  const top = rows.filter(r => /^\d+$/.test(r.rank) && +r.rank <= 3);
  const lc = top.map(r => lastCorner(r.pass)).filter(x => x != null);
  if (lc.length) {
    if (lc.every(x => x <= 4)) out.push("【位置取り】上位3頭はすべて4コーナー4番手以内。前に行った馬が有利な流れでした。");
    else if (lc.every(x => x > heads / 2)) out.push("【位置取り】上位3頭はすべて4コーナーで中団より後ろ。後ろから差した馬が有利な流れでした。");
    else out.push("【位置取り】上位3頭の4コーナー通過順は " + top.map(r => r.umaban + "番:" + (lastCorner(r.pass) || "?") + "番手").join("、") + "。前と後ろが混ざった決着です。");
  }
  const nige = rows.filter(r => firstCorner(r.pass) === 1);
  if (nige.length) out.push("【逃げ馬】" + nige.map(r => r.umaban + "番 " + r.name + "（" + r.rank + "着）").join("、") + (D.nige ? "。あなたが逃げると予想したのは " + D.nige + "番で、" + (nige.some(r => r.umaban === +D.nige) ? "【的中】です。" : "外れでした。") : "。"));
  const l3 = rows.map(r => +r.last3f).filter(x => x > 0), best = Math.min(...l3);
  const fastest = rows.filter(r => +r.last3f === best);
  if (fastest.length) out.push("【上がり最速】" + fastest.map(r => r.umaban + "番 " + r.name + "（" + r.last3f + "・" + r.rank + "着）").join("、") + "。");
  const w = rows.find(r => r.rank === "1"), fav = rows.find(r => r.ninki === "1");
  if (w) {
    let s = "【人気】勝ち馬は" + w.ninki + "番人気（単勝" + w.odds + "倍）";
    if (fav && fav !== w) s += "、1番人気の " + fav.name + " は" + fav.rank + "着";
    s += "。" + (+w.ninki >= 6 ? "人気薄が勝った波乱のレースです。" : +w.ninki <= 2 ? "人気どおりの決着に近いレースです。" : "");
    out.push(s);
    const h = H(w.umaban), p0 = (h.past || [])[0];
    if (p0) {
      const dd = distOf(p0.course), now = q.info.dist;
      out.push("【勝ち馬の前走】" + short(p0.date) + " " + p0.place + " " + p0.race + (p0.grade ? "(" + p0.grade + ")" : "") + " " + p0.course.split(" ")[0] + " で" + p0.rank + "着。" + (dd ? (dd < now ? "距離延長（+" + (now - dd) + "m）" : dd > now ? "距離短縮（−" + (dd - now) + "m）" : "同じ距離") + "での出走でした。" : "") + (h.interval ? "間隔は" + h.interval + "。" : ""));
    }
    if (h.sire) out.push("【勝ち馬の血統】父 " + h.sire + "／母父 " + (h.damsire || "—") + "。脚質の目安は「" + (h.kyaku || "—") + "」、" + w.waku + "枠" + w.umaban + "番でした。");
  }
  const v = virtualBets();
  if (v.hon) {
    const r = rows.find(x => x.umaban === v.hon) || {}, lcn = lastCorner(r.pass);
    const l3rank = l3.slice().sort((a, b) => a - b).indexOf(+r.last3f) + 1;
    let s = "【あなたの◎】" + v.hon + "番 " + (r.name || "") + " は" + (r.rank || "?") + "着（" + (r.ninki || "?") + "番人気、4コーナー" + (lcn || "?") + "番手、上がり" + (r.last3f || "?") + "＝" + (l3rank || "?") + "位）。";
    let guess = "";
    if (/^\d+$/.test(r.rank) && +r.rank <= 3) s += "見立ては合っていました。根拠が当たった理由と合っていたかも確認しましょう。";
    else if (!/^\d+$/.test(r.rank)) { s += "競走中止・取消などの例外です。"; guess = "不運"; }
    else if (lcn && lcn <= 3 && actual === "ハイ") { s += "前に行ってハイペースに巻き込まれた形です。展開の読みを見直しましょう。"; guess = "読みのミス"; }
    else if (lcn && lcn > heads / 2 && l3rank && l3rank <= 3) { s += "上がりは上位なのに位置が後ろでした。前が止まらない流れ・位置取りの読みを見直しましょう。"; guess = "読みのミス"; }
    else if (lcn && lcn > heads / 2 && actual === "スロー") { s += "スローペースで後ろからでは届きにくい流れでした。"; guess = "読みのミス"; }
    else { s += "位置も上がりも目立たず、能力・適性の評価を見直す必要がありそうです。"; guess = "評価のミス"; }
    out.push(s);
    if (!D.miss && guess) D.miss = guess;
  }
  return out;
}

function drawDrill(root){
  if (!alive(root)) return;
  let h = "";
  if (D.loading) h += '<div class="tl-warn" style="margin:0 0 14px">' + esc(D.loading) + "</div>";
  if (D.err) h += '<div class="tl-err" style="margin:0 0 14px">' + esc(D.err) + "</div>";
  if (!D.q) h += drillSetup();
  else h += drillQuestion() + (D.res ? drillResult() : "");
  root.innerHTML = h;
}

function drillSetup(){
  const f = D.f, y = new Date().getFullYear();
  const years = []; for (let i = y; i >= 2010; i--) years.push(i);
  const opt = (arr, v) => arr.map(a => '<option value="' + esc(a[0]) + '"' + (String(a[0]) === String(v) ? " selected" : "") + ">" + esc(a[1]) + "</option>").join("");
  const DIST = [["0-9999", "指定なし"], ["1000-1400", "短距離（〜1400m）"], ["1500-1700", "マイル（1600m前後）"], ["1800-2200", "中距離（1800〜2200m）"], ["2300-9999", "長距離（2300m〜）"]];
  const dv = f.dmin + "-" + f.dmax;
  let h = (window.KLAB_STATIC ? '<p class="tl-note" style="margin:0 0 10px">公開版のドリルは、2018〜2025年の重賞（G1〜G3）約1,000レースから出題します。</p>' : "") + '<div class="card tl-card"><h2>出題の条件</h2><div class="tl-grid">' +
    '<label class="tl-f">競馬場<select class="tl-in" data-f="place">' + opt([["", "指定なし"]].concat(Object.entries(PLACES_CODE)), f.place) + "</select></label>" +
    '<label class="tl-f">芝・ダート<select class="tl-in" data-f="surface">' + opt([["", "指定なし"], ["芝", "芝"], ["ダ", "ダート"]], f.surface) + "</select></label>" +
    '<label class="tl-f">距離<select class="tl-in" data-f="dist">' + opt(DIST.some(d => d[0] === dv) ? DIST : DIST.concat([[dv, f.dmin + "m"]]), dv) + "</select></label>" +
    '<label class="tl-f">クラス<select class="tl-in" data-f="grade">' + opt([["", "すべて"], ["open", "オープン以上"], ["jusho", "重賞のみ"]], f.grade) + "</select></label>" +
    '<label class="tl-f">期間（から）<select class="tl-in" data-f="from">' + opt(years.map(v => [v, v + "年"]), f.from) + "</select></label>" +
    '<label class="tl-f">期間（まで）<select class="tl-in" data-f="to">' + opt(years.map(v => [v, v + "年"]), f.to) + "</select></label></div>" +
    '<label class="tl-f" style="flex-direction:row;align-items:center;gap:8px;margin-top:10px"><input type="checkbox" data-f="nonew"' + (f.nonew ? " checked" : "") + ">新馬戦を除く（過去の成績がないため）</label>" +
    '<div class="tl-row" style="margin-top:12px"><label class="tl-f grow">⑦舞台のコースから出題<select class="tl-in" id="dr-course"><option value="">コースを選ぶ</option>' +
    (function(){ const g = {}; courseLessons().forEach(l => { (g[l.group] = g[l.group] || []).push(l); }); return Object.keys(g).map(k => '<optgroup label="' + esc(k) + '">' + g[k].map(l => '<option value="' + l.id + '">' + esc(l.title.replace(/＋.*/, "")) + "</option>").join("") + "</optgroup>").join(""); })() +
    '</select></label><button class="tl-btn" data-act="course">このコースで出題</button></div>' +
    '<div class="tl-row" style="margin-top:6px"><button class="tl-btn g" data-act="random"' + (D.loading ? " disabled" : "") + ">ランダムに出題</button></div>" +
    '<p class="tl-note">すでに解いたレースは出題しません。結果を覚えているレースが出たら「別のレースにする」で飛ばしましょう。</p></div>' +
    '<div class="card tl-card"><h2>レースを指定して出題</h2><div class="tl-row"><label class="tl-f grow">ネット競馬のレースURL（結果・出馬表どちらでも）<input class="tl-in" id="dr-url" placeholder="https://race.netkeiba.com/race/result.html?race_id=..."></label><button class="tl-btn" data-act="byurl">出題する</button></div></div>';
  return h + drillHistory();
}

function drillHistory(){
  const hs = load(HIST, []);
  let h = '<div class="card tl-card"><h2>あなたの成績 <span class="tag">' + hs.length + "レース</span></h2>";
  if (!hs.length) return h + '<p class="tl-note">まだ記録がありません。1レース解くごとに、◎の成績・仮想馬券の回収率・ペース予想の的中率がたまっていきます。</p></div>';
  const n = hs.length, win = hs.filter(x => x.honRank === 1).length, top3 = hs.filter(x => x.honRank && x.honRank <= 3).length;
  const tanS = hs.filter(x => x.hon).length * 100, tanP = hs.reduce((a, x) => a + (x.tanPay || 0), 0);
  const st = hs.reduce((a, x) => a + (x.stake || 0), 0), py = hs.reduce((a, x) => a + (x.pay || 0), 0);
  const pc = hs.filter(x => x.paceGuess), pok = pc.filter(x => x.paceOk).length;
  h += '<div class="big"><div><span>◎の勝率</span><b>' + f1(win / n * 100) + "%</b></div><div><span>◎の複勝率</span><b>" + f1(top3 / n * 100) + "%</b></div><div><span>◎の単勝回収率</span><b class=\"" + (tanP >= tanS ? "ok" : "ng") + '">' + (tanS ? f1(tanP / tanS * 100) : "—") + "%</b></div><div><span>仮想馬券の回収率</span><b class=\"" + (py >= st ? "ok" : "ng") + '">' + (st ? f1(py / st * 100) : "—") + "%</b></div><div><span>ペース予想の的中率</span><b>" + (pc.length ? f1(pok / pc.length * 100) + "%" : "—") + "</b></div></div>";
  const mc = {}; hs.forEach(x => { if (x.miss) mc[x.miss] = (mc[x.miss] || 0) + 1; });
  if (Object.keys(mc).length) h += '<p class="tl-note">外れた理由：' + Object.entries(mc).sort((a, b) => b[1] - a[1]).map(e => e[0] + " " + e[1] + "回").join("、") + "</p>";
  h += '<div class="tl-tbl" style="margin-top:10px"><table><thead><tr><th>日付</th><th>レース</th><th class="c">◎</th><th class="r">仮想馬券</th><th>ペース</th><th>理由</th><th></th></tr></thead><tbody>' +
    hs.slice().reverse().slice(0, 30).map(x => "<tr><td>" + esc(x.date) + '</td><td class="nm">' + esc(x.title) + '</td><td class="c"><b>' + (x.honRank || "—") + '着</b></td><td class="r" style="color:var(--' + (x.pay >= x.stake ? "brand" : "red") + ')">' + yen(x.pay) + " / " + yen(x.stake) + "</td><td>" + esc((x.paceGuess || "—") + " → " + (x.paceActual || "—")) + "</td><td>" + esc(x.miss || "") + '</td><td><button class="tl-btn s" data-act="reopen" data-id="' + x.race_id + '">もう一度</button></td></tr>').join("") +
    "</tbody></table></div>" + '<div class="tl-row" style="margin-top:10px"><button class="tl-btn s" data-act="clearhist">記録をすべて削除</button></div></div>';
  return h;
}

function pastCell(p){
  if (!p) return '<td class="pc"></td>';
  return '<td class="pc ' + rankCls(p.rank) + '"><div class="pc1">' + esc(short(p.date)) + " " + esc(p.place) + ' <b class="rk">' + esc(p.rank) + "着</b></div>" +
    '<div class="pc2">' + esc(p.race) + (p.grade ? ' <span class="tag">' + esc(p.grade) + "</span>" : "") + "</div>" +
    '<div class="pc3">' + esc(p.course) + "</div><div class=\"tl-sub\">" + esc(p.detail) + '</div><div class="tl-sub">' + esc(p.pass) + '</div><div class="tl-sub">' + esc(p.rival) + "</div></td>";
}

function drillQuestion(){
  const q = D.q, i = q.info, les = lessonForRace(q), locked = !!D.res;
  let h = '<div class="card tl-card"><div class="race-h"><div><h2>' + esc(i.name) + (i.grade ? ' <span class="tag lv3">' + esc(i.grade) + "</span>" : "") + "</h2>" +
    '<div class="meta">' + esc(i.date + " " + i.place) + "<br>" + esc(i.info) + "<br>" + esc(i.cond) + "</div></div>" +
    '<div class="tl-row">' + (locked ? "" : '<button class="tl-btn" data-act="skip">別のレースにする</button>') + '<button class="tl-btn" data-act="home">条件設定に戻る</button></div></div>' +
    (les ? '<p class="tl-note">このコースの解説：<a href="#/l/' + les.id + '" target="_blank">' + esc(les.title) + "</a>（新しいタブで開きます）</p>" : "") +
    '<label class="tl-f" style="flex-direction:row;align-items:center;gap:8px;margin-top:8px"><input type="checkbox" id="dr-hide"' + (D.hide ? " checked" : "") + ">オッズ・人気を隠す（自分の評価だけで予想する練習）</label></div>";

  h += '<div class="card tl-card"><h2>出馬表と過去5走</h2><p class="tl-note" style="margin:0 0 10px">左の欄で印をつけましょう。◎・○・▲は1頭ずつ、△・☆・消は何頭でもつけられます。過去5走の着順の色は 1着＝赤、2着＝青、3着＝緑です。</p><div class="tl-tbl drill"><table><thead><tr><th class="c">印</th><th class="c">馬番</th><th>馬名・血統・騎手</th>' + (D.hide && !locked ? "" : '<th class="r">単勝</th>') + "<th>前走</th><th>2走前</th><th>3走前</th><th>4走前</th><th>5走前</th></tr></thead><tbody>";
  q.horses.forEach(x => {
    const m = D.marks[x.umaban] || "";
    h += '<tr class="' + (x.cancel ? "off" : m && m !== "消" ? "pick" : "") + '"><td class="c"><select class="tl-in mk" data-u="' + x.umaban + '"' + (locked || x.cancel ? " disabled" : "") + ">" + ['<option value=""></option>'].concat(MARKS.map(k => "<option" + (m === k ? " selected" : "") + ">" + k + "</option>")).join("") + "</select></td>" +
      '<td class="c"><span class="waku w' + x.waku + '">' + x.waku + '</span><div style="font-weight:900;font-size:17px">' + x.umaban + "</div></td>" +
      '<td class="hi"><b style="font-size:15px">' + esc(x.name) + "</b>" + (x.cancel ? ' <span class="tag">取消</span>' : "") + '<div class="tl-sub">' + esc(x.sexage) + " " + esc(x.kinryo) + "kg　" + esc(x.jockey) + "</div>" +
      '<div class="tl-sub">父 ' + esc(x.sire) + "<br>母父 " + esc(x.damsire) + "</div>" +
      '<div class="tl-sub">' + esc(x.trainer) + "</div>" +
      '<div class="tl-sub">' + (x.kyaku ? '<span class="tag">' + esc(x.kyaku) + "</span> " : "") + esc(x.interval) + "　" + esc(x.weight) + "</div>" +
      (x.rest && x.rest.length ? '<div class="tl-sub">' + esc(x.rest.join("／")) + "</div>" : "") + "</td>" +
      (D.hide && !locked ? "" : '<td class="r"><b>' + esc(x.odds || "—") + '</b><div class="tl-sub">' + (x.ninki ? esc(x.ninki) + "人気" : "") + "</div></td>") +
      [0, 1, 2, 3, 4].map(k => pastCell(x.past[k])).join("") + "</tr>";
  });
  h += "</tbody></table></div></div>";

  const opt = q.horses.filter(x => !x.cancel).map(x => '<option value="' + x.umaban + '"' + (String(D.nige) === String(x.umaban) ? " selected" : "") + ">" + x.umaban + " " + esc(x.name) + "</option>").join("");
  h += '<div class="card tl-card"><h2>あなたの予想</h2><div class="tl-grid">' +
    '<label class="tl-f">ペース予想<select class="tl-in" id="dr-pace"' + (locked ? " disabled" : "") + '><option value=""></option>' + ["スロー", "平均", "ハイ"].map(p => "<option" + (D.pace === p ? " selected" : "") + ">" + p + "</option>").join("") + "</select></label>" +
    '<label class="tl-f">逃げると思う馬<select class="tl-in" id="dr-nige"' + (locked ? " disabled" : "") + '><option value=""></option>' + opt + "</select></label></div>" +
    '<label class="tl-f" style="margin-top:10px">◎の根拠（1〜2行で）<textarea class="tl-in" id="dr-reason"' + (locked ? " disabled" : "") + ' placeholder="例：前走は外を回って0.2秒差。今回は内枠で先行できる。逃げ馬が1頭でペースは落ち着きそう">' + esc(D.reason) + "</textarea></label>";
  const hon = Object.values(D.marks).includes("◎");
  if (!locked) h += '<div class="tl-row" style="margin-top:12px"><button class="tl-btn g" data-act="answer"' + (hon ? "" : " disabled") + ">答え合わせ</button>" + (hon ? "" : '<span class="tl-sub">◎をつけると答え合わせできます</span>') + "</div>";
  return h + "</div>";
}

function drillResult(){
  const res = D.res, rows = res.rows, v = virtualBets(), lp = lapPace(res.laps), heads = rows.length;
  const actual = PACE_JP[res.pace] || (lp && lp.pace) || "";
  const marked = Object.keys(D.marks).filter(k => ["◎", "○", "▲", "△", "☆"].includes(D.marks[k])).map(Number);
  const in3 = rows.filter(r => /^\d+$/.test(r.rank) && +r.rank <= 3 && marked.includes(r.umaban)).length;
  const hr = rows.find(r => r.umaban === v.hon) || {};
  const notes = commentary();
  const l3s = rows.map(r => +r.last3f).filter(x => x > 0).sort((a, b) => a - b);
  let h = '<div id="dr-result"></div><div class="card tl-card"><h2>答え合わせ</h2><div class="big">' +
    '<div><span>◎の着順</span><b class="' + (/^\d+$/.test(hr.rank) && +hr.rank <= 3 ? "ok" : "ng") + '">' + esc(hr.rank || "—") + (/^\d+$/.test(hr.rank) ? "着" : "") + "</b></div>" +
    "<div><span>印の馬の3着以内</span><b>" + in3 + " / 3頭</b></div>" +
    '<div><span>仮想馬券（各100円）</span><b class="' + (v.pay >= v.stake ? "ok" : "ng") + '">' + (v.pay - v.stake >= 0 ? "+" : "") + yen(v.pay - v.stake) + "</b></div>" +
    '<div><span>ペース</span><b class="' + (D.pace ? (D.pace === actual ? "ok" : "ng") : "") + '">' + esc(actual || "—") + '</b><span>予想：' + esc(D.pace || "なし") + "</span></div></div>";
  h += '<div class="tl-tbl"><table><thead><tr><th class="c">着順</th><th class="c">馬番</th><th>馬名</th><th class="c">印</th><th class="c">人気</th><th class="r">単勝</th><th>タイム</th><th>着差</th><th>通過</th><th class="r">上がり</th><th>馬体重</th></tr></thead><tbody>' +
    rows.map(r => { const m = D.marks[r.umaban] || ""; const lr = l3s.indexOf(+r.last3f) + 1;
      return '<tr class="' + (m && m !== "消" ? "pick" : "") + '"><td class="c"><b>' + esc(r.rank) + '</b></td><td class="c"><span class="waku w' + r.waku + '">' + r.umaban + '</span></td><td class="nm">' + esc(r.name) + '</td><td class="c"><b>' + esc(m) + '</b></td><td class="c">' + esc(r.ninki) + '</td><td class="r">' + esc(r.odds) + "</td><td>" + esc(r.time) + "</td><td>" + esc(r.margin) + "</td><td>" + esc(r.pass) + '</td><td class="r"' + (lr && lr <= 3 ? ' style="font-weight:900;color:var(--' + (lr === 1 ? "red" : "accent") + ')"' : "") + ">" + esc(r.last3f) + "</td><td>" + esc(r.weight) + "</td></tr>"; }).join("") +
    "</tbody></table></div>";
  if (res.laps.length) h += '<p class="tl-note"><b>ラップ</b>：' + res.laps.map(x => x.toFixed(1)).join(" - ") + (lp ? "（前半3F " + f1(lp.f3) + "／後半3F " + f1(lp.l3) + "）" : "") + "</p>";
  h += '<div class="tl-chips" style="margin-top:10px"><a class="chip" href="' + esc(res.urls.result) + '" target="_blank" rel="noopener">ネット競馬の結果 ↗</a><a class="chip" href="' + esc(res.urls.movie) + '" target="_blank" rel="noopener">レース映像 ↗</a></div></div>';

  h += '<div class="card tl-card"><h2>解説</h2><ul class="dr-notes">' + notes.map(n => "<li>" + esc(n).replace(/^【(.*?)】/, "<b>$1</b>　").replace(/【(.*?)】/g, "<b>$1</b>") + "</li>").join("") + "</ul></div>";

  if (v.bets.length) {
    h += '<div class="card tl-card"><h2>仮想馬券（各100円）</h2><div class="tl-tbl"><table><thead><tr><th>馬券</th><th class="r">点数</th><th class="r">購入</th><th class="r">払戻</th></tr></thead><tbody>' +
      v.bets.map(b => "<tr><td>" + esc(b.label) + '</td><td class="r">' + b.n + '</td><td class="r">' + yen(b.stake) + '</td><td class="r" style="color:var(--' + (b.pay ? "brand" : "muted") + ')"><b>' + yen(b.pay) + "</b></td></tr>").join("") +
      '<tr><td><b>合計</b></td><td></td><td class="r"><b>' + yen(v.stake) + '</b></td><td class="r"><b>' + yen(v.pay) + "</b>（回収率" + f1(v.pay / v.stake * 100) + "%）</td></tr></tbody></table></div>" +
      '<p class="tl-note">相手は ○▲△☆ の馬です（' + (v.aite.length ? v.aite.join("・") + "番" : "なし") + "）。実際の払戻金で計算しています。</p></div>";
  }

  h += '<div class="card tl-card"><h2>振り返り</h2><div class="tl-grid"><label class="tl-f">外れた理由（4分類）<select class="tl-in" id="dr-miss">' + ["", "評価のミス", "読みのミス", "買い方のミス", "不運", "的中（予想どおり）", "的中（たまたま）"].map(x => "<option" + (D.miss === x ? " selected" : "") + ">" + x + "</option>").join("") + "</select></label></div>" +
    '<label class="tl-f" style="margin-top:10px">次にどうするか（1行で）<textarea class="tl-in" id="dr-memo" placeholder="例：逃げたい馬が2頭いるときはハイペースを想定する">' + esc(D.memo) + "</textarea></label>" +
    '<p class="tl-note">理由は解説をもとに自動で候補を入れています。違うと思ったら変えてください（<a href="#/l/jissen-02" target="_blank">振り返りの方法</a>）。</p>' +
    '<div class="tl-row" style="margin-top:10px">' + (D.saved ? '<span class="tag lv1">記録しました</span>' : '<button class="tl-btn g" data-act="record">記録して次の問題へ</button>') + '<button class="tl-btn" data-act="next">記録せずに次の問題へ</button><button class="tl-btn" data-act="home">条件設定に戻る</button></div></div>';
  return h;
}

function mountDrill(root){
  if (!$("#drill-css")) { const s = document.createElement("style"); s.id = "drill-css"; s.textContent =
    ".drill td{vertical-align:top}.drill .hi{min-width:13em;white-space:normal;line-height:1.55}.drill .pc{min-width:11.5em;white-space:normal;font-size:12.5px;line-height:1.45;border-left:1px solid var(--line)}" +
    ".drill .pc1{font-size:12px;color:var(--sub)}.drill .pc2{font-weight:700;font-size:13px}.drill .pc3{font-size:12px}.drill .rk{font-size:14px;color:var(--text)}" +
    ".drill .r1 .rk{color:#d33}.drill .r2 .rk{color:#2463a6}.drill .r3 .rk{color:#2e9e4f}.drill .r1{background:color-mix(in srgb,#d33 7%,transparent)}.drill .r2{background:color-mix(in srgb,#2463a6 7%,transparent)}.drill .r3{background:color-mix(in srgb,#2e9e4f 7%,transparent)}" +
    ".drill select.mk{width:58px;padding:6px;font-size:17px;font-weight:900;text-align:center}.dr-notes{margin:0;padding-left:1.2em;line-height:1.85}.dr-notes li{margin-bottom:8px}";
    document.head.appendChild(s); }
  const cur = load("klab-drill-cur", null);
  if (!D.q && cur && cur.race_id) {
    api("/api/drill/race?race_id=" + cur.race_id).then(q => { D.q = q; D.marks = cur.marks || {}; D.pace = cur.pace || ""; D.nige = cur.nige || ""; D.reason = cur.reason || ""; if (cur.done) return drillAnswer(root); drawDrill(root); }).catch(() => drawDrill(root));
  }
  drawDrill(root);
  const next = () => drillRandom(root);
  root.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || el.tagName === "SELECT") return;
    const a = el.dataset.act;
    if (a === "random") return next();
    if (a === "course") {
      const id = ($("#dr-course", root) || {}).value; const c = id && courseOf(id);
      if (!c) { D.err = "コースを選んでください。"; return drawDrill(root); }
      Object.assign(D.f, { place: c.place, surface: c.surface, dmin: c.dist, dmax: c.dist }); save("klab-drill-filter", D.f); return next();
    }
    if (a === "byurl") { const u = $("#dr-url", root).value; const m = u.match(/race_id=(\d{12})/) || u.match(/^\s*(\d{12})\s*$/); if (!m) { D.err = "URLから race_id（12桁）が見つかりません。"; return drawDrill(root); } return drillLoad(root, m[1]); }
    if (a === "reopen") return drillLoad(root, el.dataset.id);
    if (a === "skip" || a === "next") return next();
    if (a === "home") { D.q = null; D.res = null; D.err = ""; saveCur(); drawDrill(root); return window.scrollTo(0, 0); }
    if (a === "answer") { D.reason = ($("#dr-reason", root) || {}).value || D.reason; return drillAnswer(root); }
    if (a === "clearhist") { if (confirm("ドリルの記録をすべて削除しますか？（元に戻せません）")) { save(HIST, []); drawDrill(root); } return; }
    if (a === "record") {
      const v = virtualBets(), res = D.res, hr = res.rows.find(r => r.umaban === v.hon) || {};
      const lp = lapPace(res.laps), actual = PACE_JP[res.pace] || (lp && lp.pace) || "";
      const tan = (res.payouts.Tansho || []).find(p => p.combo[0] === v.hon);
      const hs = load(HIST, []).filter(x => x.race_id !== D.q.race_id);
      hs.push({ race_id: D.q.race_id, date: (D.q.info.date || "").replace(/年|月/g, "/").replace("日", ""), title: D.q.info.place + " " + D.q.info.name + " " + D.q.info.surface + D.q.info.dist,
        hon: v.hon, honRank: /^\d+$/.test(hr.rank) ? +hr.rank : null, tanPay: tan ? tan.pay : 0, stake: v.stake, pay: v.pay,
        paceGuess: D.pace, paceActual: actual, paceOk: !!D.pace && D.pace === actual, miss: D.miss, memo: D.memo, reason: D.reason, at: Date.now() });
      save(HIST, hs); D.saved = true; return next();
    }
  });
  root.addEventListener("change", e => {
    const t = e.target;
    if (t.classList.contains("mk")) {
      const u = +t.dataset.u, m = t.value;
      if (["◎", "○", "▲"].includes(m)) Object.keys(D.marks).forEach(k => { if (D.marks[k] === m) delete D.marks[k]; });
      if (m) D.marks[u] = m; else delete D.marks[u];
      saveCur(); return drawDrill(root);
    }
    if (t.dataset.f) {
      if (t.dataset.f === "dist") { const [a, b] = t.value.split("-").map(Number); D.f.dmin = a; D.f.dmax = b; }
      else if (t.dataset.f === "nonew") D.f.nonew = t.checked;
      else D.f[t.dataset.f] = t.value;
      save("klab-drill-filter", D.f); return;
    }
    if (t.id === "dr-hide") { D.hide = t.checked; save("klab-drill-hide", D.hide); return drawDrill(root); }
    if (t.id === "dr-pace") { D.pace = t.value; saveCur(); }
    if (t.id === "dr-nige") { D.nige = t.value; saveCur(); }
    if (t.id === "dr-miss") D.miss = t.value;
  });
  root.addEventListener("input", e => {
    if (e.target.id === "dr-reason") { D.reason = e.target.value; saveCur(); }
    if (e.target.id === "dr-memo") D.memo = e.target.value;
  });
}

window.KLAB_TOOLKIT = {
  drill:  { title: "予想ドリル", lead: "ネット競馬の過去のレースを、結果を隠して出題します。出馬表と過去5走を見て印をつけ、答え合わせで着順・ペース・仮想馬券の収支と解説を確認しましょう。", mount: mountDrill },
  gosei:  { title: "合成オッズ計算（ネット競馬連携）", lead: "ネット競馬の出馬表URLを貼ると出走馬とオッズを読み込みます。買い目を選ぶと、ネット競馬の最新オッズで合成オッズと資金配分を計算します。券種や買い方の違う買い目もまとめて計算できます。", mount: mountGosei },
  manual: { title: "買い目・資金配分計算機", lead: "オッズを手入力して、合成オッズと「どれが当たっても払戻がそろう」資金配分を計算します。", mount: mountManual },
  ev:     { title: "期待値計算機", lead: "オッズと、あなたが考える確率から、その馬券を買う価値があるか（期待値が1を超えるか）を判定します。", mount: mountEV },
  odds:   { title: "オッズ→確率 換算表", lead: "オッズが何%の確率を意味しているのかを確認できます。", mount: mountOddsProb },
  lap:    { title: "ラップ計算・ペース判定", lead: "ラップを貼り付けると、前半・後半の差を計算して、ハイペースかスローかを判定します。", mount: mountLap },
  check:  { title: "予想チェックリスト", lead: "予想するときに確認する項目を、チェックを入れながら順番に確認できます。", mount: mountCheck },
  note:   { title: "予想ノート", lead: "予想した内容・根拠・結果を記録して、あとから見返せます。データはこのブラウザに保存されます。", mount: mountNote },
  shushi: { title: "収支・回収率の管理", lead: "予想ノートの記録から、券種別・自信度別・競馬場別に回収率を集計します。", mount: mountShushi },
};
})();
