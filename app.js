// ---- Data ---------------------------------------------------------------
// ---- Wording used in more than one place: change it here --------------------
const WORDS = {
  notWritten: "Not written yet.",
  fixNote: "Notice any errors? Submit them to improve the archive.",
  fixButton: "Submit a correction",
  afterEgo: "After E.G.O.",
  toddLetters: "Todd in the letters",
  aboutArchive: "About this archive",
};
const SRC = { kayfabe: "Cartoonist Kayfabe · YouTube", archive: "Internet Archive", wikipedia: "Wikipedia" };
const WIKI_WIZARD = { src: SRC.wikipedia, title: "Wizard (magazine)", url: "https://en.wikipedia.org/wiki/Wizard_(magazine)" };
const notWritten = (cls = "") => `<p class="pending${cls ? " " + cls : ""}">${WORDS.notWritten}</p>`;
const sideFix = (no = "") => `<section class="side-fix"><p>${WORDS.fixNote}</p><button class="btn" data-correct="${no}">${WORDS.fixButton}</button></section>`;
const SITE_TITLE = document.title;   // from <title> in index.html
function setTitle(page) {            // "Page · site title", or just the site title on the cover grid
  document.title = page ? `${page} · ${SITE_TITLE}` : SITE_TITLE;
}
function toTop(scrollTop = true) {   // after drawing a page: start at the top
  if (scrollTop) window.scrollTo(0, 0);
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const NOTES = {
  27: "First E.G.O. column. Gatefold cover by Jim Lee (WildC.A.T.S.).",
  28: "Bartman cover.",
  29: "Also: Wizard Profile on Stan Lee.",
  43: "Cover art by Scott Clark & Sal Regla.",
  50: "Spider-Man cover.",
  52: "Final E.G.O. column.",
};
// Cartoonist Kayfabe (Ed Piskor and Jim Rugg) video on each issue: [YouTube id, video title]
const KAYFABE = {
  27: [["W9N5_8uL1D8", "Wizard Magazine 27, November 1993"]],
  28: [["mOwqahxJf4U", "Wizard Magazine issue 28! A live episode!"], ["vqjTvQ0y534", "Wizard Magazine 28 part 2"]],
  29: [["M7L2vwJ-_mQ", "Wizard 29, January 1994"]],
  30: [["zh-4-1heUIc", "Wizard Magazine 30 February 1994"]],
  31: [["r2uKorAVuzM", "Wizard Magazine issue 31, March 1994"]],
  32: [["EsQOaNL_vzE", "WIZARD 32 April 1994"]],
  33: [["t_5T-SVmL6M", "Wizard Magazine 33, May 1994"]],
  34: [["Pq25uxpfVNk", "Wizard 34 June 1994"]],
  35: [["1t5wb4avCl4", "Wizard Magazine 35, July 1994"]],
  36: [["JLjryKq4ZLk", "Wizard 36 August 1994"]],
  37: [["ny8pOhMg2ww", "Wizard Magazine 37, September 1994"]],
  38: [["IMewq5ibFbs", "Wizard 38 October 1994"]],
  39: [["fFGzQnZoQDY", "Wizard 39 November 1994, Today's the 2nd Anniversary of Cartoonist Kayfabe!"]],
  40: [["om2n6W9MsHE", "Wizard Magazine, Issue 40, December 1994"]],
  41: [["tRd0OVTG89Q", "Wizard 41 January 1995"]],
  42: [["-QuJPxfscmY", "Wizard Magazine 42, February 1995"]],
  43: [["H_0BTx9YpjU", "Wizard 43 March 1995"]],
  44: [["75aJiYmHOv0", "Wizard 44 · April 1995: Ed Talks about his time at the Joe Kubert School, Gen13, Scud, Birthquake"]],
  45: [["Dl1UWYc_VMU", "Wizard Magazine 45, The April Fools Issue, 1995"]],
  46: [["Ij9SiqGVi5E", "Wizard Magazine issue 46. May 1995! The Comic Boom Officially Goes BUST!"]],
  47: [["5cY0klhoQwk", "The Sandman movie cast! John Byrne's Wonder Woman! Dredd! Ryan Ottley's Maxx! Wizard 47, June 1995"]],
  48: [["32e3Na1yvpY", "Wizard Magazine 48, August 1995"]],
  49: [["E_wi-WRlApk", "Wizard 49 · Sep 1995: X-Men, Joe Madureira, Deodato, Vertigo writers, and artist portfolios"]],
  50: [["TzwpuH7lwfQ", "Wizard Magazine issue 50, October 1995. Victory Lap or Flop? Cartoonist Kayfabe 4th Anniversary!"]],
  51: [["yru74c-cnyc", "Comic Books Are Dying in November 1995 -- Wizard 51"]],
  52: [["vIfKMTBRUe4", "Wizard 52, December 1995, X-Files, Pitt, Alan Moore, Batman"]]
};
const kayfabe = n => (KAYFABE[n] || []).map(([id, title]) =>
  ({ kind: "video", src: SRC.kayfabe, title, id, url: `https://www.youtube.com/watch?v=${id}` }));
// Other links, per issue: { src, title, url, note? }. Kayfabe videos are added from KAYFABE above.
// Letters about a column printed after the run ended (shown on that column's page).
// text: the letter, then from and reply as printed.
const LATER = {
  49: [{ no: 54, date: "February 1996", img: "img/wizard-054-response.webp", heading: "You Said It",
    text: ["Dear Wizard,", "In his “E.G.O.” column in issue #49, Todd McFarlane said he’s “a little bit terrified of dying.” Why? Dying isn’t bad. Unless you were a total ass in life, you’re happy for eternity."],
    from: "Philip Rodrigues, Antioch, CA", reply: "No comment." }]
};
const CBR = (n, slug) => `https://www.cbr.com/the-guide-to-the-guide-to-comics-wizard-${n}-${slug}/`;
const CBR_SRC = "CBR · The Guide to the Guide to Comics, by Gene Kendall";
const LINKS = {
  27: [{ src: CBR_SRC, title: "Wizard #27 (November 1993)", url: CBR(27, "november-1993"),
         note: "Covers McFarlane's debut column, where he calls speculators the “pigs of the industry” and has no sympathy for retailers stuck with unsold Image books." }],
  28: [{ src: "Chris Pearce (blog)", title: "Thrift store finds: Wizard: The Guide to Comics #28", url: "https://chrispearce.wordpress.com/2012/03/24/thrift-store-finds-wizard-the-guide-to-comics-28/" }],
  29: [{ src: CBR_SRC, title: "Wizard #29 (January 1994)", url: CBR(29, "january-1994"),
         note: "McFarlane looks back on the good news of 1993: Dark Horse's Legend imprint, Topps publishing Jack Kirby, and Marvel keeping its Spider-Man and X-Men lines relevant." }],
  30: [{ src: CBR_SRC, title: "Wizard #30 (February 1994)", url: CBR(30, "february-1994"),
         note: "Mentions McFarlane's shoe-store analogy, which John Byrne later revised, and his reply to Peter David's “But I Digress” using Spawn's sales chart positions." }],
  33: [{ src: CBR_SRC, title: "Wizard #33 (May 1994)", url: CBR(33, "may-1994") }],
  34: [{ src: CBR_SRC, title: "Wizard #34 (June 1994)", url: CBR(34, "june-1994") }],
  36: [{ src: CBR_SRC, title: "Wizard #36 (August 1994)", url: CBR(36, "august-1994"),
         note: "McFarlane asks readers how to improve his convention autograph system of one ticket, one signature." }],
  37: [{ src: CBR_SRC, title: "Wizard #37 (September 1994)", url: CBR(37, "september-1994"),
         note: "McFarlane responds to the claim that female action figures don't sell, and points to his upcoming Angela figure." }],
  38: [{ src: CBR_SRC, title: "Wizard #38 (October 1994)", url: CBR(38, "october-1994"),
         note: "McFarlane draws a cartoon mocking a Ralph Macchio editorial that praised fans for avoiding Marvel's competitors “like the plague.”" }],
  40: [{ src: CBR_SRC, title: "Wizard #40 (December 1994)", url: CBR(40, "december-1994") }],
  41: [{ src: "Palmer's Picks", title: "Wizard #41: The Best of 1994", url: "https://www.palmerspicks.com/wizard-41-best-of-1994/" }],
  42: [{ src: CBR_SRC, title: "Wizard #42 (February 1995)", url: CBR(42, "february-1995") }],
  43: [{ src: CBR_SRC, title: "Wizard #43 (March 1995)", url: CBR(43, "march-1995"),
         note: "In the letters page, Joe Quesada teases McFarlane for turning E.G.O. into a monthly ad for McFarlane products, while plugging his own book, Ash." }],
  46: [{ src: CBR_SRC, title: "Wizard #46 (June 1995)", url: CBR(46, "june-1995") }],
  47: [{ src: CBR_SRC, title: "Wizard #47 (July 1995)", url: CBR(47, "july-1995"),
         note: "McFarlane offers Spawn merchandise for the best reader letter praising their favorite comic shop." }],
  48: [{ src: CBR_SRC, title: "Wizard #48 (August 1995)", url: CBR(48, "august-1995"),
         note: "With distribution splitting between Marvel/Heroes World and DC/Diamond, McFarlane invites worried independent creators to join Jeff Smith at Image." }],
  50: [{ src: CBR_SRC, title: "Wizard #50 (October 1995)", url: CBR(50, "october-1995") }],
  51: [{ src: CBR_SRC, title: "Wizard #51 (November 1995)", url: CBR(51, "november-1995") }]
};
// ---- Corrections --------------------------------------------------------
// The form builds an email to the editor; nothing is stored on the site.
const EMAIL = "davidtkeogh@gmail.com";
// ---- Issues and where their files live ---------------------------------
// Images:  img/wizard-027-cover.webp (+ -cover-sm.webp for the grid, -cover-spread.webp for gatefolds),
//          img/wizard-027-ego-1.webp, img/wizard-030-letters-1.webp ... (made from the PNG archive in images/)
// Text:    content/wizard-027-ego.md (the column) and content/wizard-027-letters.md, one file per
//          issue, in Markdown: "# Title", an optional "*by Todd McFarlane*" line, then the text.
//          (text/ holds the raw OCR for history; the site doesn't read it.)
// pages.json lists each issue's page images and text files: after adding or removing one, run make_manifest.py.
const IMG_DIR = "img/", CONTENT_DIR = "content/", MAX_PAGES = 8;
const SPREADS = new Set([31, 38, 39, 40, 42, 43, 45]);   // gatefold covers: -cover-spread.webp exists
const ISSUES = [];
for (let n = 27; n <= 52; n++) {
  const m = (10 + (n - 27)) % 12;           // #27 = November 1993
  const y = 1993 + Math.floor((10 + (n - 27)) / 12);
  const pad = String(n).padStart(3, "0");
  ISSUES.push({
    no: n, month: MONTHS[m], year: y, pad,
    note: NOTES[n] || "",
    cover: `${IMG_DIR}wizard-${pad}-cover.webp`,
    coverSm: `${IMG_DIR}wizard-${pad}-cover-sm.webp`,
    coverFull: `${IMG_DIR}wizard-${pad}-cover${SPREADS.has(n) ? "-spread" : ""}.webp`,
    links: [...(LINKS[n] || []), ...kayfabe(n)],
    source: `https://archive.org/download/wizard-magazine/Wizard%20Magazine%20${pad}.cbz`,
    loaded: false,
    egoPages: [], letterPages: [],      // filled by loadIssue(): page images, { k, img }
    title: "", byline: "", egoHTML: "", lettersHTML: "",   // and the text, from content/*.md
    hasText: false, egoSearch: "", lettersSearch: ""
  });
}

// ---- Loading images and text --------------------------------------------
const imgOK = src => new Promise(res => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = src; });
async function getText(src) {
  try {
    const r = await fetch(src, { cache: "no-cache" });   // check with the server, so a push shows at once
    if (!r.ok) return null;
    const t = await r.text();
    return /^\s*<(!doctype|html)/i.test(t) ? null : t;   // a server's "not found" page, not a text file
  } catch (e) { return null; }
}
// An issue's Markdown: "# Title", then an optional "by ..." line (plain or *in italics*), then the text.
function parseArticle(md) {
  if (md === null) return { title: "", byline: "", html: "", plain: "" };
  let body = md.replace(/\r/g, "").trim(), title = "", byline = "", m;
  if ((m = body.match(/^#[ \t]+(.+)\n*/))) { title = plainOf(marked.parseInline(m[1])); body = body.slice(m[0].length); }
  if ((m = body.match(/^([*_]?)(by\s+[^\n*_]{1,60})\1[ \t]*(\n\s*\n|$)/i))) { byline = m[2].trim(); body = body.slice(m[0].length); }
  const html = body ? marked.parse(body) : "";
  return { title, byline, html, plain: plainOf(html) };
}
function plainOf(html) {   // the words, one block per line, for search
  const t = document.createElement("template"); t.innerHTML = html;
  return [...t.content.childNodes].map(n => n.textContent.trim()).filter(Boolean).join("\n");
}
// pages.json (made by make_manifest.py) lists each issue's page images and which of its two
// Markdown files exist, so the site doesn't have to ask for each. Without it, it probes.
const MANIFEST = fetch("pages.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null);
async function discover(i, kind) {   // page images: [{ k, img }]
  const manifest = await MANIFEST;
  if (manifest) return ((manifest[i.no] || {})[kind] || []).map(k => ({ k, img: `${IMG_DIR}wizard-${i.pad}-${kind}-${k}.webp` }));
  const out = [];
  for (let k = 1; k <= MAX_PAGES; k++) {
    const img = `${IMG_DIR}wizard-${i.pad}-${kind}-${k}.webp`;
    if (!(await imgOK(img))) break;
    out.push({ k, img });
  }
  return out;
}
async function article(i, kind) {
  const manifest = await MANIFEST;
  if (manifest && !((manifest[i.no] || {}).text || []).includes(kind)) return parseArticle(null);
  return parseArticle(await getText(`${CONTENT_DIR}wizard-${i.pad}-${kind}.md`));
}
function loadIssue(i) {
  if (!i.promise) i.promise = Promise.all([discover(i, "ego"), discover(i, "letters"), article(i, "ego"), article(i, "letters")]).then(([ego, letters, col, let_]) => {
    i.egoPages = ego; i.letterPages = letters;
    i.title = col.title; i.byline = col.byline; i.egoHTML = col.html; i.lettersHTML = let_.html;
    i.egoSearch = [col.byline, col.plain].filter(Boolean).join("\n");
    i.lettersSearch = let_.plain;
    i.hasText = !!(i.egoSearch || i.lettersSearch);
    i.loaded = true;
  });
  return i.promise;
}
const state = { q: "", allLoaded: false };
async function loadAll(limit = 4) {
  const queue = ISSUES.slice();
  await Promise.all(Array.from({ length: limit }, async () => { while (queue.length) await loadIssue(queue.shift()); }));
  state.allLoaded = true;
  renderFacts();
  if (!location.hash || location.hash === "#") renderBody();
  else if (location.hash === "#todd") renderTodd(false);   // fill in the column titles
}
// ---- Helpers ------------------------------------------------------------
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const byNo = n => ISSUES.find(i => i.no === n);
try { localStorage.removeItem("ego-filter"); } catch (e) {}   // left over from the old filter buttons

function slot(i) {
  return `<div class="slot"><span class="w">WIZARD</span><span class="n">#${i.no}</span><span class="s">${i.month.slice(0,3)} ${i.year} · cover scan pending</span></div>`;
}
function coverHTML(i) {
  return `<div class="cover">${slot(i)}<img src="${i.coverSm}" srcset="${i.coverSm} 400w, ${i.cover} 800w" sizes="(max-width: 760px) 45vw, 360px" alt="Wizard #${i.no} cover, ${i.month} ${i.year}" loading="lazy" onerror="this.remove()"></div>`;
}
function badge(i) {
  if (i.no === 27) return `<span class="tag first">First</span>`;
  if (i.no === 52) return `<span class="tag final">Final</span>`;
  return "";
}
function status(i) {
  if (!i.loaded) return `<span class="status"><i></i>…</span>`;
  return `<span class="status"><i class="${i.hasText ? "on" : ""}"></i>${i.hasText ? "Transcribed" : "Text pending"}</span>`;
}

// ---- Views --------------------------------------------------------------
function renderFacts() {
  const cols = ISSUES.length;
  const done = ISSUES.filter(i => i.egoSearch).length;
  $("#facts").innerHTML =
    `<span><b>${cols}</b> columns</span><span><b>#27–#52</b> Nov 1993 – Dec 1995</span>` +
    `<span><b>${state.allLoaded ? done : "…"}/${cols}</b> transcribed</span>`;
}

function renderIndex() {
  setTitle();
  const app = $("#app");
  app.innerHTML = `
    <div class="bar">
      <div class="search"><input id="q" type="search" placeholder="Search the columns and letters (e.g. Spawn, Image, John Byrne, Peter David, Rob Liefeld)" aria-label="Search the archive" value="${esc(state.q)}"><button type="button" class="search-x" id="q-x" aria-label="Clear the search and go back"${state.q ? "" : " hidden"}>✕</button></div>
      <div class="count" id="count"></div>
    </div>
    <div id="body"></div>`;
  const q = $("#q");
  const x = $("#q-x");
  let before = null;   // where the grid was scrolled to before the search started
  q.addEventListener("input", () => {
    if (!state.q && q.value) before = window.scrollY;
    state.q = q.value; x.hidden = !state.q; renderBody();
  });
  const clear = () => {
    q.value = state.q = ""; x.hidden = true; renderBody();
    q.focus({ preventScroll: true });
    if (before !== null) { window.scrollTo(0, before); before = null; }
  };
  x.addEventListener("click", clear);
  q.addEventListener("keydown", e => { if (e.key === "Escape" && state.q) { e.preventDefault(); clear(); } });
  renderBody();
}

function renderBody() {
  const body = $("#body"), list = ISSUES, q = state.q.trim();
  if (q) {
    if (!state.allLoaded) { $("#count").textContent = "Loading the archive text…"; body.innerHTML = ""; return; }
    return renderSearch(body, list, q);
  }
  $("#count").textContent = `${list.length} issue${list.length === 1 ? "" : "s"}`;
  const years = [...new Set(list.map(i => i.year))];
  body.innerHTML = years.map(y => {
    const items = list.filter(i => i.year === y);
    return `<section class="year"><h2>${y}<span>${items.length} ISSUE${items.length === 1 ? "" : "S"}</span></h2><div class="grid">${
      items.map(i => `<button class="issue" data-no="${i.no}" aria-label="Open Wizard #${i.no}, ${i.month} ${i.year}">
        ${coverHTML(i)}
        <div class="meta"><b>#${i.no}</b><span>${i.month.slice(0,3)} ${i.year}</span></div>
        <div class="meta">${status(i)}${badge(i)}</div>
      </button>`).join("")}</div></section>`;
  }).join("");
  body.insertAdjacentHTML("beforeend", `<section class="year"><h2>${WORDS.afterEgo}<span>1996–2002</span></h2><div class="grid">
      <button class="issue" data-go="todd-letters" aria-label="Open ${WORDS.toddLetters}">
        <div class="cover"><img src="img/wizard-077-p019-sm.webp" alt="Wizard #77 letters page with Todd McFarlane's letter" loading="lazy"></div>
        <div class="meta"><b>${WORDS.toddLetters}</b></div>
        <div class="meta"><span>${TODD_LETTERS.length} pages · #${TODD_LETTERS[0].no}–#${TODD_LETTERS.at(-1).no}</span></div>
      </button></div></section>`);
  body.querySelectorAll(".issue").forEach(b => b.addEventListener("click", () => { location.hash = b.dataset.go || "issue-" + b.dataset.no; }));
}

function renderSearch(body, list, q) {
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  const hits = [];
  list.forEach(i => {
    [["Column", i.title + "\n" + i.egoSearch], ["Letters", i.lettersSearch], ["Notes", i.note],
     ["Further reading", i.links.map(l => l.title + ". " + (l.note || "")).join(" ")]].forEach(([where, t]) => {
      if (!t) return;
      re.lastIndex = 0;
      const m = re.exec(t);
      if (m) {
        const a = Math.max(0, m.index - 90), b = Math.min(t.length, m.index + q.length + 90);
        const snip = (a ? "…" : "") + t.slice(a, b) + (b < t.length ? "…" : "");
        hits.push({ i, where, html: esc(snip).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), s => `<mark>${s}</mark>`) });
      }
    });
  });
  $("#count").textContent = `${hits.length} match${hits.length === 1 ? "" : "es"} for “${q}”`;
  body.innerHTML = hits.length
    ? `<div class="results">${hits.map(h => `<button class="hit" data-no="${h.i.no}"><span class="no">#${h.i.no}</span><span><span class="meta"><span>${h.where} · ${h.i.month} ${h.i.year}</span></span><p>${h.html}</p></span></button>`).join("")}</div>`
    : `<p class="empty">Nothing matches “${esc(q)}” yet. Only transcribed issues are searchable; ${ISSUES.filter(i => !i.egoSearch).length} columns are still waiting for text.</p>`;
  body.querySelectorAll(".hit").forEach(b => b.addEventListener("click", () => { location.hash = "issue-" + b.dataset.no; }));
}

// Highlight the current search (state.q) in text that is already escaped.
function hl(html) {
  const q = state.q.trim();
  if (!q) return html;
  const re = new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  // leave escape codes such as &amp; alone, so a search for "amp" can't break them
  if (esc(q) !== q) return html.replace(re, m => `<mark>${m}</mark>`);   // the search itself has & ' " < >
  return html.split(/(&[#\w]+;)/).map((part, k) => k % 2 ? part : part.replace(re, m => `<mark>${m}</mark>`)).join("");
}
// Highlight the current search in rendered HTML: only in the words, never inside tags.
function hlHTML(html) {
  const q = state.q.trim();
  if (!q) return html;
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  const t = document.createElement("template"); t.innerHTML = html;
  const walk = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const parts = n.data.split(new RegExp(`(${re.source})`, "gi"));
    if (parts.length < 2) continue;
    n.replaceWith(...parts.map((p, k) => { if (k % 2 === 0) return p; const m = document.createElement("mark"); m.textContent = p; return m; }));
  }
  return t.innerHTML;
}
function pageFig(p, label) {
  if (!p.img) return "";
  return `<figure><a href="${p.img}" target="_blank" rel="noopener" data-zoom="${esc(label)} · Wizard #${p.no}" aria-label="Open the ${esc(label)} scan full size"><div class="pagebox"><img src="${p.img}" alt="${esc(label)} scan" loading="lazy"></div></a><figcaption>${esc(label)}</figcaption></figure>`;
}

function linkItem(l) {
  if (l.kind === "video" && l.id) return `<li><span class="src">${esc(l.src)}</span>
    <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(l.id)}" title="${esc(l.title)}" loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>
    <a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)} ↗</a></li>`;
  return `<li><span class="src">${esc(l.src)}</span><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)} ↗</a>${l.note ? `<p>${esc(l.note)}</p>` : ""}</li>`;
}
function linksHTML(i) {
  return i.links.length ? `<section class="links"><h3>Links</h3><ul>${i.links.map(linkItem).join("")}</ul></section>` : "";
}


// ---- Correction form ----------------------------------------------------
function openForm(no) {
  const dlg = $("#fix");
  $("#fix-issue").value = no ? String(no) : "";
  $("#fix-where").value = "Column";
  $("#fix-quote").value = ""; $("#fix-text").value = ""; $("#fix-name").value = "";
  $("#fix-status").textContent = "";
  $("#fix-fallback").hidden = true; $("#fix-form").hidden = false;
  $("#fix-note").textContent = "The next step gives you an email to send to the editor.";
  dlg.showModal();
  $(no ? "#fix-text" : "#fix-issue").focus();
}
function draftText(c) {
  return `E.G.O. archive correction\nIssue: ${c.issue ? "Wizard #" + c.issue : "General"}\nWhere: ${c.where}\n` +
    (c.quote ? `Text on the site: ${c.quote}\n` : "") + `Correction: ${c.text}\n` + (c.name ? `From: ${c.name}\n` : "");
}
function showFallback(c) {
  $("#fix-form").hidden = true; $("#fix-fallback").hidden = false;
  $("#fix-draft").value = draftText(c);
  $("#fix-mail").href = `mailto:${EMAIL}?subject=${encodeURIComponent("E.G.O. archive correction" + (c.issue ? ": Wizard #" + c.issue : ""))}&body=${encodeURIComponent(draftText(c))}`;
}
function submitForm(ev) {
  ev.preventDefault();
  const c = {
    issue: $("#fix-issue").value ? Number($("#fix-issue").value) : null,
    where: $("#fix-where").value,
    quote: $("#fix-quote").value.trim().slice(0, 2000),
    text: $("#fix-text").value.trim().slice(0, 4000),
    name: $("#fix-name").value.trim().slice(0, 120)
  };
  if (!c.text) { $("#fix-status").textContent = "Describe the correction before sending."; $("#fix-text").focus(); return; }
  showFallback(c);
}

// The bar under an issue's header: how many search matches, step through them, or clear.
function showMatches(first) {
  const bar = $("#hl-bar"), marks = [...document.querySelectorAll(".reader h2 mark, .text mark")], q = state.q.trim();
  if (!bar || !q || !marks.length) return;
  let at = 0;
  const go = k => {
    marks.forEach(m => m.classList.remove("current"));
    at = (k + marks.length) % marks.length;
    marks[at].classList.add("current");
    marks[at].scrollIntoView({ block: "center", behavior: first ? "auto" : "smooth" });
    first = false;
    $("#hl-pos").textContent = `${at + 1} of ${marks.length}`;
  };
  bar.innerHTML = `<span>Highlighting “${esc(q)}” · <span id="hl-pos"></span></span>
    <button type="button" class="link-btn" id="hl-next">Next match ↓</button>
    <button type="button" class="link-btn" id="hl-clear">Clear</button>`;
  bar.hidden = false;
  $("#hl-next").onclick = () => go(at + 1);
  $("#hl-clear").onclick = () => {
    state.q = "";
    marks.forEach(m => m.replaceWith(document.createTextNode(m.textContent)));
    bar.hidden = true;
  };
  if (first) go(0); else $("#hl-pos").textContent = `${marks.length} match${marks.length === 1 ? "" : "es"}`;
}

function renderIssue(n, toLetters = false) {   // toLetters: #issue-N-letters, scroll to the letters
  const i = byNo(n);
  if (!i) { location.hash = ""; return; }
  setTitle(`Wizard #${i.no}`);
  const next = byNo(n + 1);
  let scrolledToLetters = false;
  const draw = first => {
    const answers = next && next.loaded && next.lettersHTML ? next : null;
    const loading = `<p class="pending">Loading…</p>`;
    const column = (!i.loaded ? loading : i.egoHTML
      ? `<div class="column">${i.byline ? `<p class="byline">${hl(esc(i.byline))}</p>` : ""}${hlHTML(i.egoHTML)}</div>`
      : `<p class="pending">The column text for this issue hasn't been transcribed yet.${i.egoPages.some(p => p.img) ? " The page scans are on the left." : ""}</p>`);
    let letters = "";
    if (i.loaded && i.letterPages.length) {
      letters = `<div class="letters" id="letters"><h3>Letters in this issue</h3>` +
        (i.lettersHTML ? `<div class="column">${hlHTML(i.lettersHTML)}</div>` : `<p class="pending">None of the letters in this issue mention Todd or E.G.O., so they aren't transcribed. The Magic Words pages are with the scans.</p>`) + `</div>`;
    }
    $("#app").innerHTML = `
    <article class="reader">
      <header>
        <div class="kicker">E.G.O. column</div>
        <h2>Wizard #${i.no}${i.title ? ": " + hl(esc(i.title)) : ""}</h2>
        <div class="sub"><span>${i.month} ${i.year}</span>${i.note ? `<span>${esc(i.note)}</span>` : ""}</div>
        <div class="hl-bar" id="hl-bar" hidden></div>
      </header>
      <div class="layout issue-layout">
        <div class="scans">
          <figure class="cover-fig"><a href="${i.coverFull}" target="_blank" rel="noopener" data-zoom="Cover · Wizard #${i.no}${SPREADS.has(i.no) ? " (gatefold)" : ""}" aria-label="Open the Wizard #${i.no} cover full size">${coverHTML(i)}</a><figcaption>Cover · Wizard #${i.no}${SPREADS.has(i.no) ? " · gatefold, open for the full spread" : ""}</figcaption></figure>
          ${i.egoPages.map(p => pageFig({ ...p, no: i.no }, `E.G.O. page ${p.k}`)).join("")}
          ${i.letterPages.map(p => pageFig({ ...p, no: i.no }, `Letters page ${p.k}`)).join("")}
          ${(LATER[i.no] || []).map(r => `<figure><a href="${r.img}" target="_blank" rel="noopener" data-zoom="Letters page · Wizard #${r.no}, ${r.date}" aria-label="Open the Wizard #${r.no} letters page full size"><div class="pagebox"><img src="${r.img}" alt="Wizard #${r.no} letters page scan" loading="lazy"></div></a><figcaption>Letters page · Wizard #${r.no}</figcaption></figure>`).join("")}
          <span class="source"><a href="${i.source}" target="_blank" rel="noopener">Source scan (Internet Archive)</a></span>
          ${linksHTML(i)}
          ${sideFix(i.no)}
        </div>
        <div class="text">
          ${column}
          ${letters}
          ${answers ? `<div class="letters"><h3>Responses printed in #${next.no}</h3><p><a href="#issue-${next.no}-letters">Read the letters in Wizard #${next.no} →</a></p></div>` : ""}
          ${(LATER[i.no] || []).length ? `<div class="letters later"><h3>Later responses</h3>${LATER[i.no].map(r => `<p class="later-src">Wizard #${r.no}, ${r.date} · “${esc(r.heading)}”</p><div class="column">${r.text.map(t => `<p>${hl(esc(t))}</p>`).join("")}<p class="from">${esc(r.from)}</p><p class="reply">${esc(r.reply)}</p></div>`).join("")}</div>` : ""}
        </div>
      </div>
    </article>`;
    if (first && !toLetters) window.scrollTo(0, 0);
    showMatches(first && !toLetters);
    if (toLetters && !scrolledToLetters && $("#letters")) {
      // wait for the web fonts: until they load, the column text above is a different height
      scrolledToLetters = true;
      document.fonts.ready.then(() => requestAnimationFrame(() => { const l = $("#letters"); if (l) l.scrollIntoView({ block: "start" }); }));
    }
  };
  draw(true);
  const pending = [loadIssue(i)];
  if (next) pending.push(loadIssue(next));   // so the "responses printed in #N+1" link can appear
  if (!i.loaded || (next && !next.loaded)) Promise.all(pending).then(() => { if (location.hash === `#issue-${n}` || location.hash === `#issue-${n}-letters`) draw(false); });
}

// ---- Profile: Todd McFarlane (#todd) ------------------------------------
const TODD_LINKS = [
  { src: "Official site", title: "Todd McFarlane", url: "https://mcfarlane.com/" },
  { src: "Official site", title: "Spawn", url: "https://www.spawn.com/" },
  { src: "Publisher", title: "Image Comics", url: "https://imagecomics.com/" },
  { src: "Wikipedia", title: "Todd McFarlane", url: "https://en.wikipedia.org/wiki/Todd_McFarlane" }
];
// ---- Written text: content/*.md -------------------------------------------
// All the site's own writing is in Markdown files in content/, turned into HTML by
// Marked (js/marked.min.js). Links: [Todd McFarlane](#todd), [Wizard #49](#issue-49),
// [Image](https://imagecomics.com/). Italics: *Spawn*. Bold: **Rights.**
//   home.md, footer.md, todd-letters.md, notes.md   the text as it is (## headings allowed)
//   todd.md, wizard.md, sources.md        sections, each starting with a "## Heading" line.
//       A section with nothing under its heading shows "Not written yet".
const content = {};
const mdHTML = md => marked.parse(md || "");
function sections(md) {   // "## Heading" sections -> [{ heading, body }]
  return (md || "").split(/^##\s+/m).slice(1).map(part => {
    const [first, ...rest] = part.split("\n");
    return { heading: first.trim(), body: rest.join("\n").trim() };
  });
}
const CONTENT = Promise.all(["home", "footer", "todd-letters", "todd", "wizard", "sources", "notes"].map(name =>
  getText(`${CONTENT_DIR}${name}.md`).then(t => { content[name] = t || ""; })
)).then(() => {
  $("#home-intro").innerHTML = mdHTML(content.home);
  $("#foot-text").innerHTML = mdHTML(content.footer);
});
function proseHTML(md) {
  return sections(md).map(({ heading, body }) => `<h3>${esc(heading)}</h3>` + (body
    ? `<div class="column">${mdHTML(body)}</div>`
    : notWritten())).join("");
}
// ---- Todd in the letters after E.G.O. -------------------------------------------
// Letters and editor's notes about Todd in Wizard's "Magic Words" after the column ended,
// typed from the scans. page: the scan in img/. Each item: from (writer, as printed),
// text (paragraphs), reply (Wizard's answer). An item with no from is an editor's note.
const letterLabel = e => `Wizard #${e.no}, ${e.date}`;
const TODD_LETTERS = [
  { no: 61, date: "September 1996", page: "wizard-061-p013", items: [
    { text: ["So there you have it. The real story. I’d like to hear what Mr. McFarlane thinks now that I’ve uncovered the secret of his best-selling comic book!"],
      from: "Greg DeSantis, Cranston, RI", reply: ["Todd McFarlane could not be reached for comment. I think he was too busy sweatin’ to the oldies."],
      note: "The end of a letter claiming that fitness guru Richard Simmons is Spawn’s twin brother." }] },
  { no: 63, date: "November 1996", page: "wizard-063-p009", items: [
    { text: ["Another thing I’m seeing a lot of lately is a call to oust Todd McFarlane himself from our “Top 10 Hottest Artists” list due to the fact that he has no regular art assignment these days. However, our statistically determined survey tells us that he’s still king o’ the heap, regardless. Any thoughts? Lemme know."] }] },
  { no: 64, date: "December 1996", page: "wizard-064-p011", items: [
    { text: ["Do guys who draw and stuff like Todd McFarlane, Jim Lee, Chris Bachalo and Greg Capullo get invited to big rich parties at mansions or something?"],
      from: "Joseph Jeffers, Lodi, CA", reply: ["It looks like the comic set is not exactly the jet set. Says Jim Lee: “No. The only guy I know with a mansion is John Byrne, and he never invites me over.” …", "Todd McFarlane could not be reached for comment. I think he was at a big rich party at a mansion or something."] },
    { text: ["Is it just me, or does Todd McFarlane bear an uncanny resemblance to geeky, super-lame comedian Bob Saget from “America’s Funniest Home Videos”?"],
      from: "Caleb Porter, Yucaipa, CA", reply: ["Yeah, there is a bit of a resemblance there. You ever notice that “America’s Funniest Home Videos” is very highly rated, even though it’s really nothing more than a half-hour of cup shots? Maybe that’s what Spawn needs—more cup shots."] }] },
  { no: 67, date: "March 1997", page: "wizard-067-p012", items: [
    { text: ["How come Todd McFarlane can never be reached for comment?"],
      from: "Frank Koshel, Sanford, FL", reply: ["I tried to reach Todd McFarlane for comment, but he could not be reached for comment on why he can never be reached for comment. Seriously."] }] },
  { no: 68, date: "April 1997", page: "wizard-068-p015", items: [
    { text: ["Well, according to Lady Death creator Brian Pulido: “I’m fairly reluctant to do crossovers, but I must admit that there’s a little piece of me that would probably consider Lady Death and Spawn. But I would only do it under the condition that I arm-wrestle Todd McFarlane, with the winner of the match choosing which character would win the battle. My money’s on the Lady.”",
            "But Spawn creator Todd McFarlane, who could finally be reached for comment, said, “No. Because the next Spawn crossover will be huge. Huge. And people will just have to figure out what that means.”"],
      note: "Wizard’s answer to a reader asking about a Lady Death/Spawn crossover." }] },
  { no: 68, date: "April 1997", page: "wizard-068-p165", items: [
    { text: ["Really wanna talk to the pros? Come online with Wizard World on America Online. Plus, Online E.G.O. heats up in March with Peter Bagge (Hate) and in April with Colleen Doran (A Distant Soil). They write the editorial—you tell them what you think!"],
      note: "From a Wizard World advertisement, not the letters page." }] },
  { no: 77, date: "January 1998", page: "wizard-077-p019", items: [
    { text: ["Jim,", "I’d bet that 75 percent of us who read comics and read Wizard have been into comics for a long time. We’re the believers. We’re the hard-cores. But we don’t last forever. We’ve got to get new people continually coming in to grow. I’m at a bit of a loss as to how to cultivate new comic fans. Where do new comic readers come from? That’s what I want to know.",
            "Whoever has the answer to this question are the people who have become comic readers in the last year or two. I want to hear from you. I want to know what got you in so we can do more of it. Maybe if this industry gets enough response, we can put two and two together and figure out how to get more people reading and enjoying comics.",
            "I know there are a few new readers out there. I’d like to make that into an army of new readers. So write in and let me know how."],
      from: "Todd McFarlane, President, Todd McFarlane Productions",
      reply: ["Sounds interesting. So to all you newbies out there who are new to the comic scene: Write to “Magic Words” and let us know what drew you into comics. As per usual, I’ll read all your letters. And I’ll pass along any letters addressing this topic to Mr. McFarlane so he can get your thoughts also. Todd’s lookin’ forward to them and even promises “a really neat autographed Spawny thing” to 10 randomly selected readers whose letters he pulls. So grab a drawin’ stick and let us know today."],
      note: "Todd’s own letter, in “Hey, I Know That Guy!”, a year-end letters page written by comics professionals." }] },
  { no: 80, date: "April 1998", page: "wizard-080-p012", items: [
    { text: ["… center stage was grabbed by a simple letter written by Spawn creator Todd McFarlane. In this letter, the Toddler asked why people read comics, and how we can get more people reading. As per my promise, I’ve been forwarding those letters to McFarlane so we can all hopefully learn a thing or two. …", "Ya’d better watch out, or we just might change our tag to Wizard: The Todd Magazine."],
      note: "From the introduction to “Blood, Sweat…and Todd?”" }] },
  { no: 80, date: "April 1998", page: "wizard-080-p013", items: [
    { text: ["If Spawn creator Todd McFarlane was asked to return to Spider-Man in a “Heroes Reborn” kind of deal where he could make all the creative decisions and make lots of money, would he do it?"],
      from: "Sean Moore, Inverness, FL", reply: ["Hmmm. Good question. We asked Mr. McFarlane himself, who says, “No. Marvel on the whole is something in my past. I think of Spider-Man like I think of high school. I went there and I had a good time, but I’ve moved beyond it. I don’t go to high school reunions, either.”"] }] },
  { no: 87, date: "November 1998", page: "wizard-087-p022", items: [
    { text: ["How can an ordinary guy like me get a hold of Todd McFarlane?"],
      from: "Kyle Saubert, Lake Zurich, IL", reply: ["There are many ways. A sleeper hold is always good. Hammer locks also work nicely when you’re looking to get a hold of someone. But I’d recommend the step-over toe hold. It’s easy to apply to someone, and if they give ya any lip, you can break their ankle from this position. Give it a try and let me know how it went."] }] },
  { no: 117, date: "June 2001", page: "wizard-117-p018", items: [
    { text: ["Praise to the almighty Joe Quesada for calling Todd McFarlane out [“Magic Words,” Wizard #115]. McFarlane should be drawing or writing comics, not buying baseballs."],
      from: "Toney Tapia" }] },
  { no: 125, date: "February 2002", page: "wizard-125-p014", items: [
    { text: ["Just saw Barry Bonds hit home run No. 73.", "I bet Todd McFarlane could use that $1,100 I offered him now!"],
      from: "Joe Quesada, Editor-in-Chief, Marvel Comics",
      reply: ["Nah. Todd McFarlane—who spent $3 million on Mark McGwire’s 70th home run ball—needs more money like Mariah Carey needs “Glitter 2.”"] }] }
];
function toddLettersHTML() {
  return TODD_LETTERS.map(e => `<div class="tl-entry">
      <p class="later-src">${letterLabel(e)} · <a href="img/${e.page}.webp" target="_blank" rel="noopener" data-zoom="${letterLabel(e)}">See the page</a></p>
      ${e.items.map(it => `<div class="column">${it.note ? `<p class="tl-note">${esc(it.note)}</p>` : ""}${it.text.map(t => `<p>${esc(t)}</p>`).join("")}${it.from ? `<p class="from">${esc(it.from)}</p>` : ""}${(it.reply || []).map(t => `<p class="reply">${esc(t)}</p>`).join("")}</div>`).join("")}
    </div>`).join("");
}
function renderToddLetters() {
  setTitle(WORDS.toddLetters);
  $("#app").innerHTML = `
    <article class="reader profile tl-page">
      <header>
        <div class="kicker">${WORDS.afterEgo}</div>
        <h2>${WORDS.toddLetters}</h2>
        <div class="sub"><span>Wizard #${TODD_LETTERS[0].no}–#${TODD_LETTERS.at(-1).no}</span><span>${TODD_LETTERS[0].date} – ${TODD_LETTERS.at(-1).date}</span></div>
      </header>
      <div class="layout">
      <div class="scans">
        ${TODD_LETTERS.map(e => `<figure><a href="img/${e.page}.webp" target="_blank" rel="noopener" data-zoom="${letterLabel(e)}" aria-label="Open the Wizard #${e.no} page full size"><div class="pagebox"><img src="img/${e.page}.webp" alt="Wizard #${e.no} letters page scan" loading="lazy"></div></a><figcaption>Wizard #${e.no} · ${e.date}</figcaption></figure>`).join("")}
      </div>
      <div class="text">
        ${content["todd-letters"] ? `<div class="column tl-intro">${mdHTML(content["todd-letters"])}</div>` : notWritten("tl-intro")}
        <div class="letters later tl">${toddLettersHTML()}</div>
      </div>
      </div>
    </article>`;
  toTop();
}
function renderTodd(scrollTop = true) {
  setTitle("Todd McFarlane");
  const cols = ISSUES;
  $("#app").innerHTML = `
    <article class="reader profile">
      <header>
        <div class="kicker">Profile</div>
        <h2>Todd McFarlane</h2>
        <div class="sub"><span>Artist · Writer · Publisher</span><span>Co-founder of Image Comics · Creator of Spawn</span></div>
      </header>
      <div class="layout">
        <div class="scans">
          <figure class="photo"><a href="img/todd-mcfarlane-spawn.webp" target="_blank" rel="noopener" data-zoom="Todd McFarlane at Fan Expo Canada, 2019. Photo: GabboT, CC BY-SA 2.0" aria-label="Open the photo of Todd McFarlane full size"><img src="img/todd-mcfarlane-spawn-sm.webp" srcset="img/todd-mcfarlane-spawn-sm.webp 400w, img/todd-mcfarlane-spawn.webp 800w" sizes="360px" alt="Todd McFarlane at his signing table at Fan Expo Canada, holding up a Spawn comic, with a Spawn banner behind him"></a>
            <figcaption>Todd McFarlane at Fan Expo Canada, 2019. Photo: <a href="https://commons.wikimedia.org/wiki/File:Todd_McFarlane_01_(48685903808).jpg" target="_blank" rel="noopener">GabboT</a>, <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener">CC BY-SA 2.0</a>, via Wikimedia Commons</figcaption></figure>
          <section class="links"><h3>Links</h3><ul>${TODD_LINKS.map(linkItem).join("")}</ul></section>
          ${sideFix()}
        </div>
        <div class="text">
          ${proseHTML(content.todd)}
          <h3>His E.G.O. columns</h3>
          <ul class="col-list">${cols.map(i => `<li><a href="#issue-${i.no}">Wizard #${i.no}${i.title ? ": " + esc(i.title) : ""}</a><br><span>${i.month} ${i.year}</span></li>`).join("")}</ul>
          <h3>${WORDS.toddLetters} after E.G.O.</h3>
          <p><a href="#todd-letters">Letters and notes about Todd from Wizard #61–#125 →</a></p>
        </div>
      </div>
    </article>`;
  toTop(scrollTop);
}

// ---- Profile: Wizard magazine (#wizard) ---------------------------------
const WIZARD_LINKS = [
  { src: SRC.kayfabe, title: "Ed Piskor and Jim Rugg's Wizard rereads", url: "https://www.youtube.com/@CartoonistKayfabe/search?query=wizard%20magazine" },
  WIKI_WIZARD,
  { src: SRC.archive, title: "Wizard magazine scans", url: "https://archive.org/search?query=wizard+guide+to+comics" }
];
// From the staff boxes printed in Wizard #32-#52 (1994-1995). [role, names, note?]
const WIZARD_CREDITS = [
  ["Founder, President & Publisher", "Gareb S. Shamus"],
  ["Editor-in-Chief", "Patrick McCallum"],
  ["Editor", "Brian Cunningham", "assistant editor in 1994"],
  ["Managing Editors", "Hank Bordowitz, Joe Yanarella, Scott Gramling", "in turn, 1994-1995"],
  ["Contributing Editors", "Patrick Daniel O'Neill, Marc Wilkofsky, Rob Samsel"],
  ["Copy Editors", "Matthew E. Millik, Andrew Kardon"],
  ["Price Guide", "Stephen Shamus (director), Jon Warren (senior editor), Bob Marshall, Phil Colligan"],
  ["Research", "Dan Reilly, William A. Christensen, Phil Colligan, Mike Fasolo, Mark Seifert"],
  ["Art & Design", "Matt Tierney (art director, later creative director), Brad Fountain, Arlene So, Steve Blackwell"],
  ["Production", "Douglas Goldstein"],
  ["Administration", "Mercedes Cabo"],
  ["Contributing Writers", "Sean Aune, Steve Blackwell, Jack Curtin, Dave Galvan, Jeffrey Jacobson, John B. Lacey, Greg McElhatton, Todd McFarlane, Jim McLauchlin, Ruth Morrison, Tom Palmer Jr., Buddy Scalera, John Seals, Michael Searle, Stephen Shamus, Marc Shapiro, Craig Shutt", "from Wizard #43, March 1995"]
];
function renderWizard() {
  setTitle("Wizard magazine");
  $("#app").innerHTML = `
    <article class="reader profile">
      <header>
        <div class="kicker">Profile</div>
        <h2>Wizard Magazine</h2>
        <div class="sub"><span>The Guide to Comics</span><span>Wizard Press · Congers, New York</span></div>
      </header>
      <div class="layout">
        <div class="scans">
          <figure><a href="img/wizard-001-cover.webp" target="_blank" rel="noopener" data-zoom="Wizard #1, September 1991. Cover by Todd McFarlane." aria-label="Open the Wizard #1 cover full size"><div class="cover"><img src="img/wizard-001-cover-sm.webp" srcset="img/wizard-001-cover-sm.webp 400w, img/wizard-001-cover.webp 800w" sizes="360px" alt="Wizard #1 cover, September 1991: Spider-Man in a wizard's robe, drawn by Todd McFarlane"></div></a><figcaption>Wizard #1, September 1991. Cover by Todd McFarlane.</figcaption></figure>
          <section class="links"><h3>Links</h3><ul>${WIZARD_LINKS.map(linkItem).join("")}</ul></section>
          ${sideFix()}
        </div>
        <div class="text">
          ${proseHTML(content.wizard)}
          <h3>Credits</h3>
          <dl class="credits">${WIZARD_CREDITS.map(([role, names, note]) => `<dt>${esc(role)}</dt><dd>${esc(names)}${note ? ` <span>(${esc(note)})</span>` : ""}</dd>`).join("")}</dl>
          <p class="note">From the staff boxes printed in Wizard #32 to #52, the issues that carried E.G.O. Staff changed from month to month, so not everyone listed worked on every issue. Missing someone? Use Submit a correction on the left.</p>
        </div>
      </div>
    </article>`;
  toTop();
}

// ---- Sources -----------------------------------------------------------------
const SOURCES = [
  { src: SRC.archive, title: "Wizard Magazine collection (the scans of #27–#52)", url: "https://archive.org/details/wizard-magazine" },
  { src: SRC.kayfabe, title: "Ed Piskor and Jim Rugg's Wizard videos", url: "https://www.youtube.com/@CartoonistKayfabe" },
  { src: CBR_SRC, title: "Starting with Wizard #27 (November 1993)", url: CBR(27, "november-1993") },
  WIKI_WIZARD,
  { src: "Tesseract OCR", title: "Used to transcribe the pages", url: "https://github.com/tesseract-ocr/tesseract" }
];
function renderSources() {
  setTitle("Sources");
  $("#app").innerHTML = `
    <article class="reader profile sources">
      <header>
        <div class="kicker">${WORDS.aboutArchive}</div>
        <h2>Sources</h2>
      </header>
      <div class="text">
        ${proseHTML(content.sources)}
        <section class="links"><h3>Sources used</h3><ul>${SOURCES.map(linkItem).join("")}</ul></section>
      </div>
    </article>`;
  toTop();
}

// ---- Notes (#notes): content/notes.md -----------------------------------------
function renderNotes() {
  setTitle("Notes");
  $("#app").innerHTML = `
    <article class="reader profile sources">
      <header>
        <div class="kicker">${WORDS.aboutArchive}</div>
        <h2>Notes</h2>
      </header>
      <div class="text">${content.notes.trim() ? `<div class="column notes">${mdHTML(content.notes)}</div>` : notWritten()}</div>
    </article>`;
  toTop();
}

function route() { CONTENT.then(routeNow); }
function routeNow() {
  const m = location.hash.match(/^#issue-(\d+)(-letters)?$/), todd = location.hash === "#todd", wiz = location.hash === "#wizard", src = location.hash === "#sources", tl = location.hash === "#todd-letters", notes = location.hash === "#notes";
  $("#mast").hidden = !!m || todd || wiz || src || tl || notes;
  if (m) renderIssue(+m[1], !!m[2]); else if (todd) renderTodd(); else if (wiz) renderWizard(); else if (src) renderSources(); else if (tl) renderToddLetters(); else if (notes) renderNotes(); else renderIndex();
}
renderFacts();
document.addEventListener("click", e => {
  const b = e.target.closest("[data-correct]");
  if (!b) return;
  // no issue on the button: use the issue being viewed, if any
  const viewing = location.hash.match(/^#issue-(\d+)/);
  openForm(b.dataset.correct ? Number(b.dataset.correct) : viewing ? Number(viewing[1]) : null);
});
$("#fix-issue").innerHTML = `<option value="">General / not about one issue</option>` +
  ISSUES.map(i => `<option value="${i.no}">Wizard #${i.no} (${i.month.slice(0,3)} ${i.year})</option>`).join("");
$("#fix-form").addEventListener("submit", submitForm);
$("#fix-cancel").onclick = () => $("#fix").close();
$("#fix-x").onclick = () => $("#fix").close();
$("#fix-done").onclick = () => $("#fix").close();
$("#fix-copy").onclick = async () => {
  const t = $("#fix-draft");
  try { await navigator.clipboard.writeText(t.value); $("#fix-copy").textContent = "Copied"; }
  catch (e) { t.focus(); t.select(); $("#fix-copy").textContent = "Selected, press Ctrl+C"; }
};
$("#fix-addr").textContent = EMAIL;
$("#fix-title").textContent = WORDS.fixButton;
// ---- Image viewer ---------------------------------------------------------
// Scans and covers open in a full-window viewer instead of a new tab. Links marked
// data-zoom take part; Ctrl/Cmd/Shift-click or middle-click still open a new tab.
const viewer = { list: [], at: 0 };
function showImage(k) {
  const n = viewer.list.length;
  viewer.at = (k + n) % n;
  const a = viewer.list[viewer.at];
  $("#v-stage").classList.remove("zoomed");
  $("#v-zoom").textContent = "Zoom";
  $("#v-img").src = a.href;
  $("#v-img").alt = a.dataset.zoom;
  $("#v-cap").textContent = a.dataset.zoom + (n > 1 ? ` (${viewer.at + 1} of ${n})` : "");
  $("#v-open").href = a.href;
  $("#v-prev").hidden = $("#v-next").hidden = n < 2;
  $("#v-stage").scrollTo(0, 0);
}
function toggleZoom() {
  const z = $("#v-stage").classList.toggle("zoomed");
  $("#v-zoom").textContent = z ? "Fit" : "Zoom";
}
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-zoom]");
  if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const all = a.closest("#app") ? [...document.querySelectorAll("#app a[data-zoom]")] : [a];   // the masthead cover opens on its own
  viewer.list = all.filter((x, k) => all.findIndex(y => y.getAttribute("href") === x.getAttribute("href")) === k);   // each image once
  showImage(viewer.list.findIndex(x => x.getAttribute("href") === a.getAttribute("href")));
  $("#viewer").showModal();
});
$("#v-prev").onclick = () => showImage(viewer.at - 1);
$("#v-next").onclick = () => showImage(viewer.at + 1);
$("#v-zoom").onclick = toggleZoom;
$("#v-close").onclick = () => $("#viewer").close();
$("#v-img").onclick = toggleZoom;
$("#v-stage").onclick = e => { if (e.target.id === "v-stage") $("#viewer").close(); };   // click outside the image
$("#viewer").addEventListener("keydown", e => {
  if (e.key === "ArrowLeft" && viewer.list.length > 1) showImage(viewer.at - 1);
  if (e.key === "ArrowRight" && viewer.list.length > 1) showImage(viewer.at + 1);
});
$("#viewer").addEventListener("close", () => { $("#v-img").removeAttribute("src"); });

window.addEventListener("hashchange", route);
route();
loadAll();

// Masthead cover: as tall as the text beside it (the caption sits underneath)
{
  const mast = $("#mast"), text = $(".mast-text"), cap = $(".mast-art span");
  const fit = () => mast.style.setProperty("--art-h", Math.max(240, text.offsetHeight - cap.offsetHeight - 10) + "px");
  new ResizeObserver(fit).observe(text);
}

// Floating buttons, bottom right: "← #N" and "#N →" on issue pages,
// "⌂ Home" on every page but the cover grid, "↑ Top" once scrolled past the first screen.
function updateToTop() {
  const m = location.hash.match(/^#issue-(\d+)/);
  const prev = m && byNo(+m[1] - 1), next = m && byNo(+m[1] + 1);
  $("#to-prev").hidden = !prev;
  $("#to-next").hidden = !next;
  if (prev) { $("#to-prev").textContent = `← #${prev.no}`; $("#to-prev").dataset.no = prev.no; $("#to-prev").setAttribute("aria-label", `Previous issue, Wizard #${prev.no}`); }
  if (next) { $("#to-next").textContent = `#${next.no} →`; $("#to-next").dataset.no = next.no; $("#to-next").setAttribute("aria-label", `Next issue, Wizard #${next.no}`); }
  $("#to-home").hidden = !location.hash || location.hash === "#";
  $("#to-top").hidden = !(window.scrollY > window.innerHeight * 0.8);
}
$("#to-top").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
$("#to-home").addEventListener("click", () => { location.hash = ""; });
for (const id of ["#to-prev", "#to-next"]) $(id).addEventListener("click", e => { location.hash = "issue-" + e.currentTarget.dataset.no; });
updateToTop();
window.addEventListener("scroll", updateToTop, { passive: true });
window.addEventListener("hashchange", updateToTop);
