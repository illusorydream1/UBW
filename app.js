const QUALITY = { tee:"#1eff00", hoodie:"#a335ee", pants:"#0070dd", hat:"#ff8000", acc:"#e6cc80" };
const SHAPES = {
  tee:"M20 8 8 16l6 12 6-3v31h24V25l6 3 6-12-12-8c-4 7-20 7-24 0Z",
  hoodie:"M22 14c0-14 20-14 20 0l12 7 5 33h-9l-4-22v26H18V32l-4 22H5l5-33Zm4 0c2 8 10 8 12 0-3-7-9-7-12 0Z",
  pants:"M18 6h28l5 52H37l-5-32-5 32H13Z",
  cap:"M10 40c0-30 40-30 40 0h12v7H10Z",
  beanie:"M12 40c0-38 40-38 40 0v12H12Z",
  bucket:"M20 16h24l5 24 10 10H5l10-10Z",
  glasses:"M4 26h56v5l-4 12H38l-4-11h-4l-4 11H8L4 31Z",
  chain:"M12 8c0 30 10 38 20 38S52 38 52 8h-7c0 26-7 31-13 31S19 34 19 8Zm14 40h12v12H26Z",
  bag:"M12 24h8c0-20 24-20 24 0h8l5 34H7Zm14 0h12c0-11-12-11-12 0Z"
};
// название и описание вещи на выбранном языке
const title = p => (LANG === "en" && p.nameEn) || p.name;
const about = p => (LANG === "en" ? p.descEn : p.desc) || t().flavor[p.cat];
// рисованная иконка: объём, блик и складки
const FOLDS = { tee:"M24 24q4 14-1 27M40 22q-5 16 2 30", hoodie:"M24 30q3 12-1 22M40 30q-4 12 2 20M23 44h18",
  pants:"M22 16q6 12-1 36M42 16q-7 14 2 34M20 13h24", cap:"M32 11q-10 10-9 29M32 11q10 10 9 29",
  beanie:"M12 40h40M22 15q-4 10-3 24M42 15q4 10 3 24", bucket:"M17 40h30", glasses:"M10 30l8 10M42 30l8 10",
  chain:"M15 14q4 24 14 29M49 14q-4 24-14 29", bag:"M10 36q22 12 44 0M32 38v12" };
let uid = 0;
const icon = p => { const k = p.type||p.cat, d = SHAPES[k], g = "g"+(++uid);
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs>
  <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></linearGradient></defs>
  <g fill-rule="evenodd"><path d="${d}" transform="translate(3 3)" fill="#000" opacity=".6"/><path d="${d}" fill="${p.color}"/><path d="${d}" fill="url(#${g})" stroke="#d9b978" stroke-width="1.2" stroke-linejoin="round"/></g>
  <path d="${FOLDS[k]}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>
  <path d="${FOLDS[k]}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1" transform="translate(1.5 0)" stroke-linecap="round"/></svg>`; };
const $ = id => document.getElementById(id);
const equipped = {};
let timer = null, shown = null;


// на гоблине футболка и худи занимают одно место
const CLASH = { tee:"hoodie", hoodie:"tee" };
function dress(cat, p) {
  const other = CLASH[cat];
  if (other) Goblin.wear(other, p ? null : equipped[other]);
  Goblin.wear(cat, p || equipped[cat]);
}

// сумки и панель внизу
const bagIcon = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 8q10 8 20 0l-5 13q21 12 19 27-3 12-24 12T8 48q-2-15 19-27Z" fill="#8a5a2b" stroke="#2a1606" stroke-width="3"/><path d="M24 22q8 5 16 0" stroke="#e0b060" stroke-width="4" fill="none"/><path d="M17 36q-6 10 0 17" stroke="#d9a866" stroke-width="3" fill="none" opacity=".6"/></svg>`;
const grids = {}, bagEls = {}, tabs = {};
Object.keys(QUALITY).forEach(cat => {
  const bag = document.createElement("div"); bag.className = "bag";
  bag.innerHTML = `<header><span class="medal">${bagIcon}</span><h2></h2><button class="x">✕</button></header><div class="grid"></div>`;
  $("bags").appendChild(bag);
  grids[cat] = bag.querySelector(".grid"); bagEls[cat] = bag;
  const tab = document.createElement("button"); tab.className = "tab open"; tab.innerHTML = bagIcon;
  $("bar").appendChild(tab); tabs[cat] = tab;
  const toggle = () => { bag.hidden = !bag.hidden; tab.classList.toggle("open", !bag.hidden); };
  tab.onclick = toggle; bag.querySelector(".x").onclick = toggle;
});

PRODUCTS.forEach(p => {
  const b = document.createElement("button");
  b.className = "slot"; b.style.setProperty("--q", QUALITY[p.cat]);
  b.innerHTML = p.icon ? `<img src="${p.icon}" alt="">` : icon(p);
  const preview = () => { dress(p.cat, p); show(p); };
  const restore = () => dress(p.cat);
  b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") preview(); });
  b.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") restore(); });
  b.addEventListener("focus", preview);
  b.addEventListener("blur", restore);
  b.addEventListener("click", () => {
    if (equipped[p.cat] === p) delete equipped[p.cat];
    else {
      equipped[p.cat] = p;
      const other = CLASH[p.cat];
      if (other) { delete equipped[other]; Goblin.wear(other, null); }
    }
    restore(); show(p); update();
    if (equipped[p.cat] === p) Goblin.react(p.cat); else Goblin.stop();
  });
  p.el = b;
  grids[p.cat].appendChild(b);
});

// пустые ячейки добивают ряд из четырёх
Object.values(grids).forEach(g => { while (g.children.length % 4) g.insertAdjacentHTML("beforeend", `<span class="slot empty"></span>`); });

function show(p) {
  if (shown === p) return;
  shown = p; clearInterval(timer);
  $("pName").textContent = title(p); $("pName").style.color = QUALITY[p.cat];
  $("pInfo").innerHTML = `<div class="line"><span>${t().cat[p.cat]}</span><span>${t().sizes}: ${p.sizes}</span></div>
    <p class="use">${t().equip}</p><p class="flavor">«${about(p)}»</p>
    <div class="price">${t().price} <b>${p.price} ${SHOP.currency}</b><i></i></div>`;
  const v = $("viewer"); v.innerHTML = "";
  if (p.video) {
    const vid = document.createElement("video");
    Object.assign(vid, { src:p.video, autoplay:true, loop:true, muted:true, playsInline:true });
    v.appendChild(vid);
  } else if (p.frames > 1) {
    const srcs = Array.from({ length:p.frames }, (_, i) => `images/${p.id}/${String(i+1).padStart(2,"0")}.jpg`);
    srcs.forEach(s => { new Image().src = s; });
    const img = document.createElement("img"); img.draggable = false; img.alt = title(p);
    let n = 0, drag = null;
    const go = i => { n = (i + p.frames) % p.frames; img.src = srcs[n]; };
    const play = () => { clearInterval(timer); timer = setInterval(() => go(n+1), 4000/p.frames); };
    img.onpointerdown = e => { drag = e.clientX; clearInterval(timer); img.setPointerCapture(e.pointerId); };
    img.onpointermove = e => { if (drag !== null && Math.abs(e.clientX-drag) > 8) { go(n + Math.sign(e.clientX-drag)); drag = e.clientX; } };
    img.onpointerup = img.onpointercancel = () => { drag = null; play(); };
    v.appendChild(img); go(0); play();
  } else {
    v.innerHTML = `<div class="demo">${icon(p)}</div><div class="note">${t().soon}</div>`;
  }
}

function update() {
  PRODUCTS.forEach(p => p.el.classList.toggle("on", equipped[p.cat] === p));
  $("outfit").innerHTML = Object.keys(QUALITY).map(c =>
    `<li><span>${t().cat[c]}:</span><span>${equipped[c] ? title(equipped[c]) : t().empty}</span></li>`).join("");
  $("total").textContent = `${Object.values(equipped).reduce((s,p) => s+p.price, 0)} ${SHOP.currency}`;
}

// смена языка: переписываем все надписи, надетое не трогаем
function applyLang() {
  document.documentElement.lang = LANG;
  document.title = $("title").textContent = t().shop;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t()[el.dataset.i18n]; });
  $("bar").setAttribute("aria-label", t().bags);
  Object.keys(QUALITY).forEach(c => {
    bagEls[c].querySelector("h2").textContent = t().bag[c];
    bagEls[c].querySelector(".x").setAttribute("aria-label", `${t().close}: ${t().bag[c]}`);
    tabs[c].title = t().bag[c]; tabs[c].setAttribute("aria-label", `${t().toggle}: ${t().bag[c]}`);
  });
  PRODUCTS.forEach(p => { p.el.title = title(p); p.el.setAttribute("aria-label", title(p)); });
  const p = shown;
  if (p) { shown = null; show(p); } else $("pName").textContent = t().hover;
  document.querySelectorAll("#langs button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === LANG));
  update(); Goblin.retext();
}
document.querySelectorAll("#langs button").forEach(b => b.onclick = () => {
  LANG = b.dataset.lang;
  try { localStorage.setItem("lang", LANG); } catch (e) {}
  applyLang();
});
applyLang();

$("clear").onclick = () => {
  Object.keys(equipped).forEach(c => { delete equipped[c]; Goblin.wear(c, null); });
  Goblin.stop(); update();
};
$("order").onclick = () => {
  const items = Object.values(equipped);
  if (!items.length) return alert(t().needItem);
  if (!SHOP.telegram) return alert(t().noOrder);
  const text = `${t().want} ${items.map(title).join(", ")}. ${t().sum} ${$("total").textContent}`;
  window.open(`https://t.me/${SHOP.telegram}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
};
