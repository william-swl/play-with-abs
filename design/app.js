const { hinge, diff, chains, cl } = window.DATA;
const SUBS = ["IgG1", "IgG2", "IgG3", "IgG4"];
const TABLE = [
  ["15", "12", "62", "12"], ["2", "4", "11", "2"],
  ["+++", "−", "++++", "++"], ["+++", "++", "++++", "++"], ["+++", "+", "++++", "++"], ["+", "−", "++", "+"],
  ["++", "−", "++++", "−"], ["+++", "+", "++++", "++"], ["++", "+", "+++", "−"],
  ["+++", "+++", "++/+++", "+++"], ["21", "21", "7 to 21", "21"], ["60%", "32%", "4%", "4%"],
];
const params = new URLSearchParams(location.search);
const S = {
  sub: params.get("sub") || "IgG1", sel: params.get("sel") || "IgG1",
  chain: params.get("chain") || "H", pos: 0, playing: false, rep: params.get("rep") || "line",
  iso: params.get("iso") || "A", arms: params.get("arms") || "own", state: params.get("state") || "full",
  follow: stored("follow") !== "off", // zoom the camera on the domain being walked
  lang: params.get("lang") || stored("lang") || "en",
  mode: params.get("mode") || stored("mode") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"),
};
function stored(k) { try { return localStorage.getItem(k); } catch { return null; } }
function store(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } }
const $ = (q) => document.querySelector(q);
const T = () => window.TEXT[S.lang];
const residues = () => chains[S.chain];
S.pos = Math.min(residues().length - 1, Number(params.get("pos") ?? residues().length - 1));
let viewer = null, viewerFailed = false;
// a pick on the second copy (K, M) moves the cursor to the same residue of the walked chain (H, L)
function pick(chain, i) {
  stop();
  S.chain = "HK".includes(chain) ? "H" : "L";
  const at = residues().findIndex((r) => r.n === chains[chain][i].n);
  if (at >= 0) S.pos = at;
  S.sel = S.sub;
  render();
}
window.createViewer($("#view"), chains, window.STRUCTURE, pick)
  .then((v) => { viewer = v; renderView(); })
  .catch((e) => { console.error(e); viewerFailed = true; renderView(); });

const part = (id, sub, body, cls = "") => {
  const on = (S.sel === id && S.sub === sub) ? " is-on" : "";
  return `<g class="part ${cls}${on}" data-part="${id}" data-sub="${sub}" data-key="${sub}-${id}" tabindex="0" role="button" aria-label="${sub} ${T().cards[id][0]}">${body}</g>`;
};
const box = (x, y, w, h) => `<rect class="shape" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>`;
const bond = (a, b) => `<line class="hit" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line class="bond" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;

function diagram(sub) {
  const W = 300, H = 400, cx = 150;
  const seq = hinge[sub], n = seq.length;
  const PX = (14 + n * 1.7) / n; // compressed so the 62-residue IgG3 hinge stays readable
  const fcTop = H - 138, top = fcTop - n * PX;
  const yRes = (i) => top + (i + 0.5) * PX;
  const half = sub === "IgG4" && S.arms === "half";
  const swapped = sub === "IgG4" && S.arms === "swapped";
  const cys = [...seq].flatMap((aa, i) => (aa === "C" ? [i] : []));
  const hlHinge = sub === "IgG1" ? cys[0] : null;
  const bArms = sub === "IgG2" ? { A: [], AB: [-1], B: [-1, 1] }[S.iso] : [];
  const used = bArms.map((side) => (side === -1 ? cys[0] : cys[1]));
  const hh = cys.filter((i) => i !== hlHinge && !used.includes(i));
  const hex = (x, y) => `<path class="shape" d="M${x - 6} ${y}l3-5h6l3 5-3 5h-6z"/>`;
  let out = "";
  for (const side of [-1, 1]) {
    let body = "", bonds = "";
    const other = swapped && side === 1 ? "is-other" : "";
    const fx = cx + (side === -1 ? -43 : 1);
    body += part("CH2", sub, box(fx, fcTop + 6, 42, 60), other);
    body += part("CH3", sub, box(fx, fcTop + 70, 42, 60), other);
    const x = cx + side * 10;
    const path = `M${cx + side * 22} ${fcTop + 8} L${x} ${fcTop - 2} L${x} ${top} L${cx + side * 18} ${top - 8}`;
    body += part("hinge", sub, `<path class="hit" d="${path}"/><path class="strand" d="${path}"/>`, other);
    // arm frame: origin at the arm base, rotated 45 degrees outwards
    const o = [cx + side * 18, top - 8], c = Math.SQRT1_2;
    const g = (u, v) => [o[0] - side * c * (u + v), o[1] + c * (v - u)]; // v<0 is along the arm, u<0 outwards
    const rot = (u, v, w, h) => {
      const p = g(u + w / 2, v + h / 2);
      return `<rect class="shape" x="${p[0] - w / 2}" y="${p[1] - h / 2}" width="${w}" height="${h}" rx="12" transform="rotate(${side * 45} ${p[0]} ${p[1]})"/>`;
    };
    body += part("CH1", sub, rot(-17, -62, 34, 58), other);
    body += part("VH", sub, rot(-17, -124, 34, 58), other);
    body += part("CL", sub, rot(-55, -62, 34, 58), `is-light ${other}`);
    body += part("VL", sub, rot(-55, -124, 34, 58), `is-light ${other}`);
    body += part("glycan", sub, hex(cx + side, fcTop + (side === -1 ? 24 : 40)), "is-sugar");
    const clEnd = g(-38, -6);
    if (bArms.includes(side)) {
      const row = yRes(side === -1 ? cys[0] : cys[1]);
      bonds += part("ssB", sub, bond(g(0, -40), [cx - side * 10, row]) + bond(clEnd, [cx + side * 10, row]));
    } else if (hlHinge !== null) {
      bonds += part("ssHL", sub, bond(clEnd, [cx + side * 10, yRes(hlHinge)]));
    } else {
      bonds += part("ssHL", sub, bond(clEnd, g(-4, -40)));
    }
    if (half) { // the two hinge cysteines of one chain bond to each other
      const [y1, y2] = [yRes(hh[0]), yRes(hh[1])], bulge = x - side * 16;
      bonds += part("ssHH", sub, `<path class="bond loop" d="M${x} ${y1} C${bulge} ${y1 - 5} ${bulge} ${y2 + 5} ${x} ${y2}"/>`);
    }
    out += `<g transform="translate(${half ? side * 20 : 0} 0)">${body}${bonds}</g>`;
  }
  if (!half) out += part("ssHH", sub, hh.map((i) => bond([cx - 10, yRes(i)], [cx + 10, yRes(i)])).join(""));
  return `<svg viewBox="-20 0 ${W + 40} ${H}" role="group" aria-label="${sub}">${out}</svg>`;
}

// close-up of the IgG4 core hinge (CPSC, EU 226-229) through the arm exchange
function armDetail() {
  const half = S.arms === "half", other = S.arms === "swapped" ? " is-other" : "";
  const xs = half ? [64, 184] : [96, 152];
  const strand = (x, cls) => `<line class="strand${cls}" x1="${x}" y1="8" x2="${x}" y2="104"/>`;
  const bonds = half
    ? xs.map((x, i) => { const b = x + (i ? -36 : 36); return `<path class="bond" d="M${x} 28 C${b} 24 ${b} 88 ${x} 84"/>`; }).join("")
    : [28, 84].map((y) => `<line class="bond" x1="${xs[0]}" y1="${y}" x2="${xs[1]}" y2="${y}"/>`).join("");
  const names = [["C226", 28], ["S228", 65], ["C229", 84]].map(([l, y]) => `<text x="${xs[0] - 10}" y="${y + 4}" text-anchor="end">${l}</text>`).join("");
  return `<figure class="closeup"><svg viewBox="0 0 240 112" aria-hidden="true">${strand(xs[0], "")}${strand(xs[1], other)}${bonds}${names}</svg><figcaption>${T().armNotes[S.arms]}</figcaption></figure>`;
}

function seg(name, options, current) {
  return `<div class="seg" data-ctl="${name}">${options.map(([v, l]) => `<button type="button" data-v="${v}" data-key="${name}-${v}" aria-pressed="${v === current}">${l}</button>`).join("")}</div>`;
}

function renderFour() {
  const t = T();
  $("#four").innerHTML = SUBS.map((sub) => {
    const nHH = hinge[sub].split("C").length - 1 - (sub === "IgG1" ? 1 : 0);
    return `<div class="col" data-current="${sub === S.sub}">
      <button type="button" class="name" data-name="${sub}" data-key="name-${sub}" aria-pressed="${sub === S.sub}">${sub}</button>
      ${diagram(sub)}
      <div class="facts">${t.hingeAa} <b>${hinge[sub].length}</b>, ${t.bonds} <b>${nHH}</b></div></div>`;
  }).join("");
  $("#variant").innerHTML = S.sub === "IgG2" ? `<span>${t.iso}</span>${seg("iso", [["A", "A"], ["AB", "A/B"], ["B", "B"]], S.iso)}`
    : S.sub === "IgG4" ? `<span>${t.arms}</span>${seg("arms", [["own", t.own], ["half", t.half], ["swapped", t.swapped]], S.arms)}${armDetail()}` : "";
}

const DOMAINS = { H: ["VH", "CH1", "hinge", "CH2", "CH3"], L: ["VL", "CL"] };
const selectedDomain = () => (S.state !== "empty" && DOMAINS[S.chain].includes(S.sel) ? S.sel : null);
const SOURCES = {
  cdr: ["IMGT", "https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html"],
  ss: ["PDB 1HZH", "https://www.rcsb.org/structure/1HZH"],
  fcrn: ["Shields 2001", "https://doi.org/10.1074/jbc.M009483200"],
  fcgr: ["Shields 2001", "https://doi.org/10.1074/jbc.M009483200"],
  c1q: ["Idusogie 2000", "https://doi.org/10.4049/jimmunol.164.8.4178"],
  glycan: ["Vidarsson 2014", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/"],
  diff: ["UniProt", "https://www.uniprot.org/uniprotkb/P01857"],
};
const CDR_RANGE = { CDR1: "27–38", CDR2: "56–65", CDR3: "105–117" };
const number = (r) => (r.eu === undefined ? `IMGT ${r.imgt}` : `EU ${r.eu}`);
// which lanes a residue belongs to; sets the colour of its tick and of its hint
const kinds = (r) => [r.cdr && "cdr", r.bond && "ss", r.sites?.includes("fcrn") && "fcrn", r.sites?.some((k) => k !== "fcrn") && "fx"].filter(Boolean);

function hints(r) {
  const t = T(), out = [];
  const add = (kind, source, title, text) => out.push({ kind, source, title, text });
  if (r.cdr) add("cdr", "cdr", `${S.chain}-${r.cdr}`, `IMGT ${CDR_RANGE[r.cdr]}${t.hint.sep}${t.hint.cdr}`);
  if (r.bond) {
    const b = r.bond;
    const to = b.intra ? t.hint.intra : "LM".includes(b.chain) ? t.hint.toLight : S.chain === "L" ? t.hint.toPartnerHeavy : t.hint.toHeavy;
    add("ss", "ss", t.hint.ss, `${number(r)} ↔ ${b.label}${t.hint.sep}${to}${S.chain === "H" && r.eu === 229 ? ` ${t.hint.unrecorded}` : ""}`);
  }
  for (const k of r.sites ?? []) add(k === "fcrn" ? "fcrn" : "fx", k, ...t.hint[k]);
  const site = S.chain === "H" && S.sub !== "IgG1" && diff.find((d) => d.eu === r.eu);
  const aa = site && site.aa[SUBS.indexOf(S.sub)];
  if (site && aa !== site.aa[0]) add("diff", "diff", t.hint.diff, `IgG1 ${site.aa[0]} → ${S.sub} ${aa === "-" ? t.hint.absent : aa}`);
  return out;
}

function renderHints() {
  const t = T(), el = $("#callout");
  const list = S.state === "full" ? hints(residues()[S.pos]) : [];
  el.hidden = !list.length;
  el.innerHTML = list.map((h) => `<div class="tip" data-kind="${h.kind}"><b>${h.title}</b><p>${h.text} <a href="${SOURCES[h.source][1]}" aria-label="${t.source}: ${SOURCES[h.source][0]}">${SOURCES[h.source][0]}</a></p></div>`).join("");
}

function renderLanes() {
  const res = residues(), present = new Set(res.flatMap(kinds));
  $("#lanes").innerHTML = ["cdr", "ss", "fcrn", "fx"].filter((k) => present.has(k)).map((k) => `<div class="lane" data-kind="${k}"><span>${T().lanes[k]}</span><svg viewBox="0 0 ${res.length} 1" preserveAspectRatio="none" aria-hidden="true">${res.map((r, i) => (kinds(r).includes(k) ? `<line x1="${i + 0.5}" y1="0" x2="${i + 0.5}" y2="1"/>` : "")).join("")}</svg></div>`).join("");
}

function renderWalk() {
  const t = T(), res = residues(), r = res[S.pos];
  const total = res.at(-1).n;
  $("#play").textContent = S.playing ? t.pause : t.play;
  const input = $("#pos");
  input.max = res.length - 1; input.value = S.pos;
  input.disabled = S.state === "loading" || S.state === "error";
  input.setAttribute("aria-label", t.residue);
  input.setAttribute("aria-valuetext", number(r));
  $("#ruler").innerHTML = DOMAINS[S.chain].map((d) => `<button type="button" data-domain="${d}" data-key="dom-${d}" aria-pressed="${selectedDomain() === d}" style="flex:${res.filter((x) => x.d === d).length}">${d === "hinge" ? t.cards.hinge[0] : d}</button>`).join("");
  const where = S.lang === "zh" ? `第 ${r.n} / ${total} 个残基` : `residue ${r.n} of ${total}`;
  $("#readout").innerHTML = `<strong>${number(r)}</strong>${t.hint.sep}${r.d === "hinge" ? t.cards.hinge[0] : r.d}${t.hint.sep}${r.aa ? `<b>${r.aa}</b>` : t.noLetter}${t.hint.sep}${where}`;
  const cells = [];
  for (let i = S.pos - 24; i <= S.pos + 24; i++) {
    const x = res[i];
    cells.push(`<span class="${i === S.pos ? "cur" : ""}" data-kind="${x ? kinds(x)[0] ?? "" : ""}">${x ? x.aa ?? "•" : ""}</span>`);
  }
  $("#letters").innerHTML = cells.join("");
  renderHints();
}

const domainOf = (eu) => (eu <= 215 ? "CH1" : eu <= 340 ? "CH2" : "CH3");
function renderAlign() {
  const t = T(), names = [...SUBS, t.rowNames.allo];
  $("#align").innerHTML = S.state === "loading" ? `<div class="view"><div class="skeleton"></div></div>`
    : S.state === "error" ? `<div class="msg">${t.dataError}<button type="button" class="btn" data-retry>${t.retry}</button></div>`
    : `<div class="align">${["CH1", "CH2", "CH3"].map((d) => `<div><div class="grp-name">${d}</div><div class="grp">
        <div class="labels"><span></span>${names.map((n) => `<span>${n}</span>`).join("")}</div>
        ${diff.filter((s) => domainOf(s.eu) === d).map((s) => `<button type="button" class="site" data-eu="${s.eu}" data-key="eu-${s.eu}" aria-pressed="${S.sel === `eu${s.eu}`}" aria-label="EU ${s.eu}"><span class="eu">${s.eu}</span>${s.aa.map((a) => `<span class="${a === s.aa[0] ? "same" : "var"}">${a === "-" ? "−" : a}</span>`).join("")}</button>`).join("")}
      </div></div>`).join("")}</div>`;
}

function renderTable() {
  const t = T(), cur = (s) => (s === S.sub ? ' class="is-col"' : "");
  $("#table").innerHTML = `<table><thead><tr><th scope="col">${t.property}</th>${SUBS.map((s) => `<th scope="col"${cur(s)}>${s}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r, i) => `<tr><th scope="row">${r}</th>${TABLE[i].map((v, j) => `<td${cur(SUBS[j])}>${S.lang === "zh" ? v.replace(" to ", " 到 ") : v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

// zoom on the domain the cursor is in; true when the camera had to move
const follow = () => (S.follow && viewer?.focus(S.chain, residues()[S.pos].d)) || false;

function renderView() {
  const t = T(), over = $("#over");
  const state = viewerFailed ? "error" : !viewer && S.state === "full" ? "loading" : S.state;
  over.hidden = state !== "loading" && state !== "error";
  over.innerHTML = state === "loading" ? `<div class="skeleton"></div>`
    : state === "error" ? `<div class="msg">${t.viewError}<button type="button" class="btn" data-retry>${t.retry}</button></div>` : "";
  $("#canvas").setAttribute("aria-label", t.viewNote);
  viewer?.show({ chain: S.chain, pos: S.pos, domain: selectedDomain(), rep: S.rep });
  if (viewer?.focused()) follow(); // once zoomed in, stay with the cursor until reset or the end
}

function renderCard() {
  const t = T(), el = $("#card");
  if (S.state === "empty") { el.innerHTML = `<p>${t.emptyCard}</p>`; return; }
  if (S.state === "loading") { el.innerHTML = `<div class="view"><div class="skeleton"></div></div>`; return; }
  if (S.sel.startsWith("eu")) {
    const site = diff.find((s) => `eu${s.eu}` === S.sel);
    const names = [...SUBS, t.rowNames.allo];
    el.innerHTML = `<h2>EU ${site.eu}, ${domainOf(site.eu)}</h2><p>${t.differs}</p><p class="seqline">${names.map((n, i) => `${n}: ${site.aa[i] === "-" ? "−" : site.aa[i]}`).join("<br>")}</p><p>${t.source}: <a href="https://www.uniprot.org/uniprotkb/P01857">UniProt P01857, P01859, P01860, P01861</a></p>`;
    return;
  }
  const id = t.cards[S.sel] ? S.sel : S.sub;
  const [name, body, more, src] = t.cards[id];
  const title = SUBS.includes(id) ? name : `${S.sub} ${name}`;
  const seq = id === "hinge" ? hinge[S.sub] : id === "CL" ? `κ ${cl.kappa}<br>λ ${cl.lambda}` : "";
  const seqline = seq ? `<p class="seqline">${seq}</p>` : "";
  el.innerHTML = `<h2>${title}</h2><p>${body}</p>${seqline}<details><summary data-key="bg">${t.background}</summary><p>${more}</p></details><p>${t.source}: <a href="${src[1]}">${src[0]}</a></p>`;
}

function render() {
  const key = document.activeElement?.dataset?.key;
  const t = T();
  document.documentElement.lang = S.lang === "zh" ? "zh-CN" : "en";
  document.documentElement.dataset.mode = S.mode;
  document.title = t.title;
  document.querySelectorAll("[data-t]").forEach((e) => (e.textContent = t[e.dataset.t]));
  $("#mode").textContent = S.mode === "dark" ? t.light : t.dark;
  document.querySelectorAll(".bar .seg, .proto .seg, .tools [data-ctl]").forEach((g) => g.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === S[g.dataset.ctl])));
  $("#follow").setAttribute("aria-pressed", S.follow);
  renderFour(); renderAlign(); renderTable(); renderLanes(); renderWalk(); renderView(); renderCard();
  if (key) document.querySelector(`[data-key="${key}"]`)?.focus();
  const q = new URLSearchParams();
  for (const k of ["sub", "sel", "chain", "pos", "rep", "iso", "arms", "state"]) q.set(k, S[k]);
  history.replaceState(null, "", `?${q}`);
}

let timer = null;
function stop() { clearTimeout(timer); S.playing = false; }
// linger where there is something to read
const dwell = (r) => (r.bond || r.sites ? 900 : r.cdr ? 160 : 50);
function step() {
  S.pos += 1;
  if (S.pos >= residues().length - 1) { stop(); viewer?.focus(S.chain, null); render(); return; }
  const moved = follow();
  renderWalk(); renderView();
  // on entering a domain, let the camera arrive before walking on
  timer = setTimeout(step, Math.max(moved ? 800 : 0, dwell(residues()[S.pos])));
}
function play() {
  if (S.playing) return stop();
  if (S.pos >= residues().length - 1) S.pos = 0;
  S.playing = true;
  S.sel = S.sub; // show the whole chain while walking it
  timer = setTimeout(step, follow() ? 800 : dwell(residues()[S.pos]));
}
const indexOfEu = (eu) => residues().findIndex((r) => r.eu === eu);
// jump the cursor to the end of a domain, so the chain is drawn up to and including it
function goDomain(domain) {
  const chain = Object.keys(DOMAINS).find((c) => DOMAINS[c].includes(domain));
  if (!chain) return;
  S.chain = chain;
  S.pos = residues().findLastIndex((r) => r.d === domain);
}

function act(target) {
  const el = target.closest("[data-v], [data-part], [data-name], [data-eu], [data-retry], [data-domain], [data-zoom], [data-reset], #mode, #play, #follow");
  if (!el) return;
  if (el.dataset.zoom) return viewer.zoom(Number(el.dataset.zoom));
  if ("reset" in el.dataset) return viewer.reset();
  if (el.id === "follow") { // does not interrupt playback
    S.follow = !S.follow;
    store("follow", S.follow ? "on" : "off");
    if (!S.follow) viewer?.focus(S.chain, null);
    return render();
  }
  if (el.id !== "play" && el.id !== "mode") stop();
  if (el.id === "play") play();
  else if (el.id === "mode") { S.mode = S.mode === "dark" ? "light" : "dark"; store("mode", S.mode); }
  else if (el.dataset.v) {
    const k = el.closest("[data-ctl]").dataset.ctl;
    S[k] = el.dataset.v;
    if (k === "lang") store("lang", S.lang);
    if (k === "iso") { S.sub = "IgG2"; S.sel = S.iso === "A" ? "IgG2" : "ssB"; }
    if (k === "arms") { S.sub = "IgG4"; S.sel = "IgG4"; }
    if (k === "chain") { S.pos = residues().length - 1; S.sel = S.sub; }
  } else if (el.dataset.part) { S.sub = el.dataset.sub; S.sel = el.dataset.part; S.state = "full"; goDomain(S.sel); }
  else if (el.dataset.domain) { S.sel = el.dataset.domain; S.state = "full"; goDomain(S.sel); }
  else if (el.dataset.name) { S.sub = S.sel = el.dataset.name; S.state = "full"; }
  else if (el.dataset.eu) { S.sel = `eu${el.dataset.eu}`; S.chain = "H"; const i = indexOfEu(Number(el.dataset.eu)); if (i >= 0) S.pos = i; }
  else S.state = "full";
  render();
}
document.addEventListener("click", (e) => act(e.target));
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.part) { e.preventDefault(); act(e.target); }
});
$("#pos").addEventListener("input", (e) => { stop(); S.pos = Number(e.target.value); renderWalk(); renderView(); });
$("#pos").addEventListener("change", render);
render();
