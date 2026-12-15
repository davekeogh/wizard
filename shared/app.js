// The code every site in this repository shares. A site is a folder (ego/) with:
//   index.html   the page: its <title>, icons, masthead (#mast, with #home-intro and #facts in it),
//                <main id="app"> and footer (#foot-text). It loads ../shared/style.css,
//                ../shared/marked.min.js, its own site.js, then this file, which adds the
//                correction form, the image viewer and the floating buttons.
//   site.js      the site's settings and data: const SITE = { ... } (ego/site.js explains each one)
//   pages.json   each issue's cover, page images and text files: scripts/make_manifest.py writes it,
//                and the pre-commit hook runs that
//   content/     the text, in Markdown: home.md (under the masthead), footer.md, one file for each
//                of SITE.pages and SITE.extras, and for each issue ("ego" is SITE.column):
//                  wizard-027-ego.md       the column: "# Title", an optional "*by ...*" line, then the text
//                  wizard-027-letters.md   the letters in that issue
//                  wizard-049-later.md     letters about the issue printed later (see letterSections)
//   img/         wizard-027-cover.webp (-cover-sm.webp for the grid, -cover-spread.webp for a gatefold),
//                wizard-027-ego-1.webp, wizard-027-letters-1.webp ...: the page scans, and pictures
//                cut from the column's: wizard-030-ego-fig-1.webp. The text can show a picture (see
//                marked.use below); any it doesn't are shown under the scans.

// ---- Helpers ---------------------------------------------------------------------------------
const W = SITE.words;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");   // text to find, as a regular expression
const SITE_TITLE = document.title;
const setTitle = page => { document.title = page ? `${page} · ${SITE_TITLE}` : SITE_TITLE; };   // no page: the cover grid

// ---- Issues ----------------------------------------------------------------------------------
const ISSUES = [];
for (let no = SITE.issues.first; no <= SITE.issues.last; no++) {
  const m = SITE.issues.from[1] - 1 + no - SITE.issues.first;   // months since January of the first year
  ISSUES.push({
    no, pad: String(no).padStart(3, "0"), month: MONTHS[m % 12], year: SITE.issues.from[0] + Math.floor(m / 12),
    links: SITE.links[no] || [],
    cover: false, spread: false, columnPages: [], pictures: [], letterPages: [], text: [],   // from pages.json
    loaded: false, title: "", byline: "", columnHTML: "", lettersHTML: "", later: [],   // from the text, by loadIssue()
    columnSearch: "", lettersSearch: ""
  });
}
const byNo = n => ISSUES.find(i => i.no === n);
const img = (i, name) => `img/wizard-${i.pad}-${name}.webp`;
const date = i => `${i.month} ${i.year}`;
const shortDate = i => `${i.month.slice(0, 3)} ${i.year}`;

// ---- Loading ---------------------------------------------------------------------------------
async function getText(src) {
  try {
    const r = await fetch(src, { cache: "no-cache" });   // check with the server, so a push shows at once
    if (!r.ok) return null;
    const t = await r.text();
    return /^\s*<(!doctype|html)/i.test(t) ? null : t;   // a server's "not found" page, not a text file
  } catch (e) { return null; }
}
// pages.json says which files each issue has, so the site asks only for those.
const MANIFEST = fetch("pages.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(manifest => {
  for (const i of ISSUES) {
    const m = manifest[i.no] || {}, pages = kind => (m[kind] || []).map(k => ({ k, img: img(i, `${kind}-${k}`) }));
    Object.assign(i, { cover: !!m.cover, spread: !!m.spread, columnPages: pages(SITE.column), pictures: pages(`${SITE.column}-fig`), letterPages: pages("letters"),
      text: m.text || [] });
  }
});
const issueText = (i, kind) => i.text.includes(kind) ? getText(`content/wizard-${i.pad}-${kind}.md`) : null;
function loadIssue(i) {
  return i.promise ||= Promise.all([issueText(i, SITE.column), issueText(i, "letters"), issueText(i, "later")]).then(([c, l, later]) => {
    const column = parseArticle(c), letters = parseArticle(l);
    i.later = letterSections(later).sections;
    Object.assign(i, {
      title: column.title, byline: column.byline, columnHTML: column.html, lettersHTML: letters.html,
      columnSearch: [column.byline, column.plain].filter(Boolean).join("\n"),
      lettersSearch: [letters.plain, ...i.later.map(s => s.heading + "\n" + s.plain)].filter(Boolean).join("\n"),
      loaded: true
    });
  });
}
const state = { q: "", allLoaded: false };
async function loadAll(limit = 4) {   // every issue's text, for the search and the counts
  await READY;
  const queue = ISSUES.slice();
  await Promise.all(Array.from({ length: limit }, async () => { while (queue.length) await loadIssue(queue.shift()); }));
  state.allLoaded = true;
  renderFacts();
  if ($("#body")) renderBody();
}

// ---- Markdown: content/*.md ------------------------------------------------------------------
// Marked turns it into HTML. Links: [Wizard #49](#issue-49), [Image](https://imagecomics.com/)
// (links off the site open in a new tab). Italics: *Spawn*. Bold: **Rights.** Headings: ## Rights
marked.use({ hooks: { postprocess: html => html.replace(/<a href="(https?:)/g, '<a target="_blank" rel="noopener" href="$1') } });
// A picture: ![what it shows](img/wizard-030-ego-fig-2.webp). It opens in the image viewer, like the scans.
marked.use({ renderer: { image({ href, text }) {
  const alt = esc(plainOf(marked.parseInline(text)));   // marked leaves quotes in the alt text unescaped
  return `<a href="${esc(href)}" target="_blank" rel="noopener" data-zoom="${alt}"><img src="${esc(href)}" alt="${alt}"></a>`;
} } });
const mdHTML = md => marked.parse(md || "");
function plainOf(html) {   // the words, one block per line, for search
  const t = document.createElement("template"); t.innerHTML = html;
  return [...t.content.childNodes].map(n => n.textContent.trim()).filter(Boolean).join("\n");
}
// An issue's text: "# Title", then an optional "by ..." line (plain or *in italics*), then the text.
function parseArticle(md) {
  if (md === null) return { title: "", byline: "", html: "", plain: "" };
  let body = md.replace(/\r/g, "").trim(), title = "", byline = "", m;
  if ((m = body.match(/^#[ \t]+(.+)\n*/))) { title = plainOf(marked.parseInline(m[1])); body = body.slice(m[0].length); }
  if ((m = body.match(/^([*_]?)(by\s+[^\n*_]{1,60})\1[ \t]*(\n\s*\n|$)/i))) { byline = m[2].trim(); body = body.slice(m[0].length); }
  const html = body ? marked.parse(body) : "";
  return { title, byline, html, plain: plainOf(html) };
}
// Letters (the SITE.extras files and wizard-NNN-later.md): an optional intro, then one
// "## Wizard #54 · February 1996" section per scanned page. The first image in a section is the scan
// for the sidebar; then the letter, the writer in italics, and Wizard's reply as a "> " quote.
// "---" separates two letters on one page.
function letterSections(md) {
  const parts = (md || "").split(/^## +/m);
  return { intro: parts[0].trim(), sections: parts.slice(1).map(part => {
    const [head, ...rest] = part.split("\n");
    let img = "", alt = "";
    const body = rest.join("\n").replace(/!\[([^\]]*)\]\(([^)\s]+)\)\s*/, (m, a, src) => { alt = a; img = src; return ""; });
    const html = marked.parse(body.trim());
    return { heading: head.trim(), no: +((head.match(/#(\d+)/) || [])[1] || 0), date: head.split(" · ")[1] || "", img, alt, html, plain: plainOf(html) };
  }) };
}
const content = {};
const CONTENT = Promise.all(["home", "footer", ...SITE.pages.map(p => p.id), ...SITE.extras.map(x => x.id)].map(name =>
  getText(`content/${name}.md`).then(t => { content[name] = t || ""; })
)).then(() => {
  $("#home-intro").innerHTML = mdHTML(content.home);
  $("#foot-text").innerHTML = mdHTML(content.footer);
  for (const x of SITE.extras) Object.assign(x, letterSections(content[x.id]));   // x.intro, x.sections
});
const READY = Promise.all([MANIFEST, CONTENT]);

// ---- Pieces of pages -------------------------------------------------------------------------
const slot = i => `<div class="slot"><span class="w">WIZARD</span><span class="n">#${i.no}</span><span class="s">${shortDate(i)} · cover scan pending</span></div>`;
const coverHTML = i => `<div class="cover">${slot(i)}${i.cover ? `<img src="${img(i, "cover-sm")}" srcset="${img(i, "cover-sm")} 400w, ${img(i, "cover")} 800w" sizes="(max-width: 760px) 45vw, 360px" alt="Wizard #${i.no} cover, ${date(i)}" loading="lazy">` : ""}</div>`;
// A scan in the sidebar: it opens in the image viewer.
const scanFig = (src, caption, zoom, alt) => `<figure><a href="${esc(src)}" target="_blank" rel="noopener" data-zoom="${esc(zoom)}" aria-label="Open the ${esc(caption)} scan full size"><div class="pagebox"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"></div></a><figcaption>${esc(caption)}</figcaption></figure>`;
const letterFig = s => s.img ? scanFig(s.img, s.heading, s.heading, s.alt || s.heading) : "";
const letterHTML = (s, mark = h => h) => `<div class="letter">
      <p class="letter-head">${esc(s.heading)}${s.img ? ` · <a href="${esc(s.img)}" target="_blank" rel="noopener" data-zoom="${esc(s.heading)}">See the page</a>` : ""}</p>
      <div class="column">${mark(s.html)}</div>
    </div>`;
function linkItem(l) {   // a video (l.video: its YouTube id) plays in the sidebar
  return `<li><span class="src">${esc(l.src)}</span>${l.video ? `
    <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(l.video)}" title="${esc(l.title)}" loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>
    ` : ""}<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)} ↗</a></li>`;
}
const linksHTML = i => i.links.length ? `<section class="links"><h3>Links</h3><ul>${i.links.map(linkItem).join("")}</ul></section>` : "";
const sideFix = i => `<section class="side-fix"><p>Notice any errors? Submit them to improve the archive.</p><button class="btn" data-correct="${i.no}">Submit a correction</button></section>`;
// Mark the search (state.q) in HTML: only in the words, never inside tags.
function highlight(html) {
  const q = state.q.trim();
  if (!q) return html;
  const re = new RegExp(`(${escRe(q)})`, "gi");
  const t = document.createElement("template"); t.innerHTML = html;
  const walk = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const parts = n.data.split(re);
    if (parts.length < 2) continue;
    n.replaceWith(...parts.map((p, k) => { if (k % 2 === 0) return p; const m = document.createElement("mark"); m.textContent = p; return m; }));
  }
  return t.innerHTML;
}

// ---- The cover grid and search ---------------------------------------------------------------
function renderFacts() {
  const first = ISSUES[0], last = ISSUES.at(-1), done = ISSUES.filter(i => i.columnSearch).length;
  $("#facts").innerHTML = `<span><b>${ISSUES.length}</b> ${esc(W.columns)}</span>` +
    `<span><b>#${first.no}–#${last.no}</b> ${shortDate(first)} – ${shortDate(last)}</span>` +
    `<span><b>${state.allLoaded ? done : "…"}/${ISSUES.length}</b> transcribed</span>`;
}
function renderIndex() {
  setTitle();
  $("#app").innerHTML = `
    <div class="bar">
      <div class="search"><input id="q" type="search" placeholder="${esc(W.search)}" aria-label="Search the archive" value="${esc(state.q)}"><button type="button" class="search-x" id="q-x" aria-label="Clear the search and go back"${state.q ? "" : " hidden"}>✕</button></div>
      <div class="count" id="count"></div>
    </div>
    <div id="body"></div>`;
  const q = $("#q"), x = $("#q-x");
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
const band = (heading, note, tiles) => `<section class="year"><h2>${heading}<span>${note}</span></h2><div class="grid">${tiles}</div></section>`;
function badge(i) {
  if (i === ISSUES[0]) return `<span class="tag">First</span>`;
  if (i === ISSUES.at(-1)) return `<span class="tag">Final</span>`;
  return "";
}
function status(i) {
  if (!i.loaded) return `<span class="status"><i></i>…</span>`;
  const on = !!(i.columnSearch || i.lettersSearch);
  return `<span class="status"><i class="${on ? "on" : ""}"></i>${on ? "Transcribed" : "Text pending"}</span>`;
}
function renderBody() {
  const body = $("#body"), q = state.q.trim();
  if (q) {
    if (!state.allLoaded) { $("#count").textContent = "Loading the archive text…"; body.innerHTML = ""; return; }
    return renderSearch(body, q);
  }
  $("#count").textContent = `${ISSUES.length} issue${ISSUES.length === 1 ? "" : "s"}`;
  const years = [...new Set(ISSUES.map(i => i.year))];
  body.innerHTML = years.map(y => {
    const items = ISSUES.filter(i => i.year === y);
    return band(y, `${items.length} ISSUE${items.length === 1 ? "" : "S"}`, items.map(i => `<button class="issue" data-go="issue-${i.no}" aria-label="Open Wizard #${i.no}, ${date(i)}">
        ${coverHTML(i)}
        <div class="meta"><b>#${i.no}</b><span>${shortDate(i)}</span></div>
        <div class="meta">${status(i)}${badge(i)}</div>
      </button>`).join(""));
  }).join("") + SITE.extras.map(x => {   // then a band for each page of letters, headed with its years
    const s = x.sections, first = s[0], last = s.at(-1);
    return band(esc(x.heading), first ? [...new Set([first, last].map(l => l.date.slice(-4)))].join("–") : "", `<button class="issue" data-go="${esc(x.id)}" aria-label="Open ${esc(x.title)}">
        <div class="cover"><img src="${esc(x.img)}" alt="${esc(x.alt)}" loading="lazy"></div>
        <div class="meta"><b>${esc(x.title)}</b></div>
        <div class="meta"><span>${s.length} pages${first ? ` · #${first.no}–#${last.no}` : ""}</span></div>
      </button>`);
  }).join("");
}
function renderSearch(body, q) {
  const re = new RegExp(escRe(q), "i"), hits = [];
  for (const i of ISSUES) {
    for (const [where, t] of [[W.column, i.title + "\n" + i.columnSearch], ["Letters", i.lettersSearch], ["Further reading", i.links.map(l => l.title).join(". ")]]) {
      const m = t && re.exec(t);
      if (!m) continue;
      const a = Math.max(0, m.index - 90), b = Math.min(t.length, m.index + q.length + 90);
      hits.push({ i, where, html: highlight(esc((a ? "…" : "") + t.slice(a, b) + (b < t.length ? "…" : ""))) });
    }
  }
  $("#count").textContent = `${hits.length} match${hits.length === 1 ? "" : "es"} for “${q}”`;
  body.innerHTML = hits.length
    ? `<div class="results">${hits.map(h => `<button class="hit" data-go="issue-${h.i.no}"><span class="no">#${h.i.no}</span><span><span class="meta"><span>${esc(h.where)} · ${date(h.i)}</span></span><p>${h.html}</p></span></button>`).join("")}</div>`
    : `<p class="empty">Nothing matches “${esc(q)}” yet. Only transcribed issues are searchable; ${ISSUES.filter(i => !i.columnSearch).length} ${esc(W.columns)} are still waiting for text.</p>`;
}

// ---- An issue --------------------------------------------------------------------------------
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
  $("#hl-pos").textContent = `${marks.length} match${marks.length === 1 ? "" : "es"}`;
  if (first) textSettled().then(() => { if (at === 0 && marks[0].isConnected) go(0); });
}
// The text changes height as the web fonts and its pictures load: wait for them before scrolling
// to something in it.
function textSettled() {
  return Promise.all([document.fonts.ready, ...[...document.querySelectorAll("#app .text img")].map(im => im.decode().catch(() => {}))]);
}
function renderIssue(n, toLetters = false) {   // toLetters: #issue-N-letters, scroll to the letters
  const i = byNo(n);
  if (!i) { location.hash = ""; return; }
  setTitle(`Wizard #${i.no}`);
  const next = byNo(n + 1);
  let scrolledToLetters = false;
  const draw = first => {
    const column = !i.loaded ? `<p class="pending">Loading…</p>` : i.columnHTML
      ? `<div class="column">${i.byline ? `<p class="byline">${highlight(esc(i.byline))}</p>` : ""}${highlight(i.columnHTML)}</div>`
      : `<p class="pending">${esc(W.noColumn)}${i.columnPages.length ? " The page scans are on the left." : ""}</p>`;
    const letters = i.loaded && i.letterPages.length ? `<div class="letters" id="letters"><h3>Letters in this issue</h3>${i.lettersHTML
      ? `<div class="column">${highlight(i.lettersHTML)}</div>` : `<p class="pending">${esc(W.noLetters)}</p>`}</div>` : "";
    const cover = `Cover · Wizard #${i.no}`;
    // The scans wait for the text: on a phone they come after it, and drawn before it they would
    // all start loading at once instead of when scrolled to.
    const pageFigs = (pages, label) => pages.map(p => scanFig(p.img, `${label} ${p.k}`, `${label} ${p.k} · Wizard #${i.no}`, `${label} ${p.k} scan`)).join("");
    const pictures = i.pictures.filter(p => !i.columnHTML.includes(p.img));   // the ones the text doesn't show
    const scans = !i.loaded ? "" : pageFigs(i.columnPages, W.page) + pageFigs(pictures, W.picture) + pageFigs(i.letterPages, "Letters page") + i.later.map(letterFig).join("");
    $("#app").innerHTML = `
    <article class="reader">
      <header>
        <div class="kicker">Wizard #${i.no}</div>
        <h2>${i.title ? highlight(esc(i.title)) : esc(W.kicker)}</h2>
        <div class="sub"><span>${date(i)}</span></div>
        <div class="hl-bar" id="hl-bar" hidden></div>
      </header>
      <div class="layout issue-layout">
        <div class="scans">
          <figure class="cover-fig">${i.cover ? `<a href="${img(i, i.spread ? "cover-spread" : "cover")}" target="_blank" rel="noopener" data-zoom="${cover}${i.spread ? " (gatefold)" : ""}" aria-label="Open the Wizard #${i.no} cover full size">${coverHTML(i)}</a>` : coverHTML(i)}<figcaption>${cover}${i.spread ? " · gatefold, open for the full spread" : ""}</figcaption></figure>
          ${scans}
          <span class="source"><a href="https://archive.org/download/wizard-magazine/Wizard%20Magazine%20${i.pad}.cbz" target="_blank" rel="noopener">Source scan (Internet Archive)</a></span>
          ${linksHTML(i)}
          ${sideFix(i)}
        </div>
        <div class="text">
          ${column}
          ${letters}
          ${next && next.loaded && next.lettersHTML ? `<div class="letters"><h3>Responses printed in #${next.no}</h3><p><a href="#issue-${next.no}-letters">Read the letters in Wizard #${next.no} →</a></p></div>` : ""}
          ${i.later.length ? `<div class="letters"><h3>Later responses</h3>${i.later.map(s => letterHTML(s, highlight)).join("")}</div>` : ""}
        </div>
      </div>
    </article>`;
    if (first && !toLetters) window.scrollTo(0, 0);
    showMatches(first && !toLetters);
    if (toLetters && !scrolledToLetters && $("#letters")) {
      scrolledToLetters = true;
      textSettled().then(() => requestAnimationFrame(() => { const l = $("#letters"); if (l) l.scrollIntoView({ block: "start" }); }));
    }
  };
  draw(true);
  const pending = [loadIssue(i)];
  if (next) pending.push(loadIssue(next));   // so the "responses printed in #N+1" link can appear
  if (!i.loaded || (next && !next.loaded)) Promise.all(pending).then(() => { if (location.hash === `#issue-${n}` || location.hash === `#issue-${n}-letters`) draw(false); });
}

// ---- Pages of letters (SITE.extras) and pages of text (SITE.pages) ---------------------------
function renderExtra(x) {
  setTitle(x.title);
  const first = x.sections[0], last = x.sections.at(-1);
  $("#app").innerHTML = `
    <article class="reader">
      <header>
        <div class="kicker">${esc(x.heading)}</div>
        <h2>${esc(x.title)}</h2>
        ${first ? `<div class="sub"><span>Wizard #${first.no}–#${last.no}</span><span>${first.date} – ${last.date}</span></div>` : ""}
      </header>
      <div class="layout">
        <div class="scans">
          ${x.sections.map(letterFig).join("")}
        </div>
        <div class="text">
          ${x.intro ? `<div class="column extra-intro">${mdHTML(x.intro)}</div>` : ""}
          <div class="extra-letters">${x.sections.map(s => letterHTML(s)).join("")}</div>
        </div>
      </div>
    </article>`;
  window.scrollTo(0, 0);
}
function renderPage(p) {
  setTitle(p.title);
  $("#app").innerHTML = `
    <article class="reader page">
      <header>
        <div class="kicker">About this archive</div>
        <h2>${esc(p.title)}</h2>
      </header>
      <div class="text">
        <div class="column">${mdHTML(content[p.id])}</div>
      </div>
    </article>`;
  window.scrollTo(0, 0);
}

// ---- Correction form: it builds an email to SITE.email; nothing is stored on the site ---------
document.body.insertAdjacentHTML("beforeend", `
<dialog id="fix" aria-labelledby="fix-title">
  <button type="button" class="link-btn fix-x" id="fix-x" aria-label="Close">✕</button>
  <form id="fix-form" novalidate>
    <h2 id="fix-title">Submit a correction</h2>
    <p class="fix-note">The next step gives you an email to send to the editor.</p>
    <label for="fix-issue">Issue</label>
    <select id="fix-issue"><option value="">General / not about one issue</option>${ISSUES.map(i => `<option value="${i.no}">Wizard #${i.no} (${shortDate(i)})</option>`).join("")}</select>
    <label for="fix-where">Where</label>
    <select id="fix-where">${[W.column, "Letters", "Cover or page scan", "Links", "Other"].map(o => `<option>${esc(o)}</option>`).join("")}</select>
    <label for="fix-quote">Text as it appears on the site <span class="opt">(optional)</span></label>
    <textarea id="fix-quote" rows="2" maxlength="2000"></textarea>
    <label for="fix-text">What it should say, or what's wrong</label>
    <textarea id="fix-text" rows="4" maxlength="4000" required></textarea>
    <label for="fix-name">Your name <span class="opt">(optional, for credit)</span></label>
    <input id="fix-name" type="text" maxlength="120" autocomplete="name">
    <div class="fix-row"><button type="submit" class="btn">Next: email it</button><button type="button" class="link-btn" id="fix-cancel">Cancel</button><span id="fix-status" role="status"></span></div>
  </form>
  <div id="fix-fallback" hidden>
    <h2>Email your correction</h2>
    <p class="fix-note">Copy this and email it to <span class="email">${esc(SITE.email)}</span>, or open it in your email app.</p>
    <textarea id="fix-draft" rows="8" readonly></textarea>
    <div class="fix-row"><button type="button" class="btn" id="fix-copy">Copy text</button><a id="fix-mail" href="#">Open in your email app</a><button type="button" class="link-btn" id="fix-done">Close</button></div>
  </div>
</dialog>`);
function openForm(no) {
  $("#fix-issue").value = no ? String(no) : "";
  $("#fix-where").value = W.column;
  for (const id of ["#fix-quote", "#fix-text", "#fix-name"]) $(id).value = "";
  $("#fix-status").textContent = "";
  $("#fix-fallback").hidden = true; $("#fix-form").hidden = false;
  $("#fix").showModal();
  $(no ? "#fix-text" : "#fix-issue").focus();
}
const draftText = c => `${W.correction}\nIssue: ${c.issue ? "Wizard #" + c.issue : "General"}\nWhere: ${c.where}\n` +
  (c.quote ? `Text on the site: ${c.quote}\n` : "") + `Correction: ${c.text}\n` + (c.name ? `From: ${c.name}\n` : "");
$("#fix-form").addEventListener("submit", ev => {   // show the email to send
  ev.preventDefault();
  const c = {
    issue: $("#fix-issue").value ? Number($("#fix-issue").value) : null,
    where: $("#fix-where").value,
    quote: $("#fix-quote").value.trim().slice(0, 2000),
    text: $("#fix-text").value.trim().slice(0, 4000),
    name: $("#fix-name").value.trim().slice(0, 120)
  };
  if (!c.text) { $("#fix-status").textContent = "Describe the correction before sending."; $("#fix-text").focus(); return; }
  $("#fix-form").hidden = true; $("#fix-fallback").hidden = false;
  $("#fix-draft").value = draftText(c);
  $("#fix-copy").textContent = "Copy text";
  $("#fix-mail").href = `mailto:${SITE.email}?subject=${encodeURIComponent(W.correction + (c.issue ? ": Wizard #" + c.issue : ""))}&body=${encodeURIComponent(draftText(c))}`;
});
$("#fix-copy").onclick = async () => {
  const t = $("#fix-draft");
  try { await navigator.clipboard.writeText(t.value); $("#fix-copy").textContent = "Copied"; }
  catch (e) { t.focus(); t.select(); $("#fix-copy").textContent = "Selected, press Ctrl+C"; }
};
for (const id of ["#fix-cancel", "#fix-x", "#fix-done"]) $(id).onclick = () => $("#fix").close();
document.addEventListener("click", e => {
  const b = e.target.closest("[data-correct]");
  if (b) openForm(Number(b.dataset.correct) || null);
});

// ---- Image viewer ----------------------------------------------------------------------------
// Scans and covers open in a full-window viewer instead of a new tab. Links marked
// data-zoom take part; Ctrl/Cmd/Shift-click or middle-click still open a new tab.
document.body.insertAdjacentHTML("beforeend", `
<dialog id="viewer" aria-label="Image viewer">
  <div class="v-bar">
    <span id="v-cap"></span>
    <span class="v-actions">
      <button type="button" class="link-btn" id="v-prev">← Prev</button>
      <button type="button" class="link-btn" id="v-next">Next →</button>
      <button type="button" class="link-btn" id="v-zoom">Zoom</button>
      <a id="v-open" href="#" target="_blank" rel="noopener">Open in new tab ↗</a>
      <button type="button" class="link-btn" id="v-close">Close ✕</button>
    </span>
  </div>
  <div class="v-stage" id="v-stage"><img id="v-img" alt=""></div>
</dialog>`);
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
  const all = a.closest("#app") ? [...document.querySelectorAll("#app a[data-zoom]")] : [a];   // the masthead art opens on its own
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

// ---- Floating buttons, bottom right ----------------------------------------------------------
// "← #N" and "#N →" on issue pages, "⌂ Home" on every page but the cover grid,
// "↑ Top" once scrolled past the first screen.
document.body.insertAdjacentHTML("beforeend", `
<div class="float-nav"><button class="float-btn link-btn" id="to-prev" hidden></button><button class="float-btn link-btn" id="to-next" hidden></button><button class="float-btn link-btn" id="to-home" data-go="" hidden aria-label="Back to all issues">⌂ Home</button><button class="float-btn link-btn" id="to-top" hidden aria-label="Back to the top of the page">↑ Top</button></div>`);
function updateFloatNav() {
  const m = location.hash.match(/^#issue-(\d+)/);
  const step = (b, to, text, label) => {
    b.hidden = !to;
    if (to) { b.textContent = text; b.dataset.go = `issue-${to.no}`; b.setAttribute("aria-label", `${label} issue, Wizard #${to.no}`); }
  };
  const prev = m && byNo(+m[1] - 1), next = m && byNo(+m[1] + 1);
  step($("#to-prev"), prev, prev && `← #${prev.no}`, "Previous");
  step($("#to-next"), next, next && `#${next.no} →`, "Next");
  $("#to-home").hidden = !location.hash || location.hash === "#";
  $("#to-top").hidden = !(window.scrollY > window.innerHeight * 0.8);
}
$("#to-top").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
window.addEventListener("scroll", updateFloatNav, { passive: true });

// ---- Masthead art, if the site has some: as tall as the text beside it -----------------------
if ($(".mast-art")) {
  const text = $(".mast-text"), cap = $(".mast-art span");   // the caption sits under the art
  new ResizeObserver(() => $("#mast").style.setProperty("--art-h", Math.max(240, text.offsetHeight - (cap ? cap.offsetHeight : 0) - 10) + "px")).observe(text);
}

// ---- Start -----------------------------------------------------------------------------------
// Buttons with data-go go to that page: the cover grid's tiles, search results, the floating buttons.
document.addEventListener("click", e => {
  const b = e.target.closest("[data-go]");
  if (b) location.hash = b.dataset.go;
});
function routeNow() {
  const h = location.hash.slice(1), m = h.match(/^issue-(\d+)(-letters)?$/);
  const x = SITE.extras.find(x => x.id === h), p = SITE.pages.find(p => p.id === h);
  $("#mast").hidden = !!(m || x || p);
  if (m) renderIssue(+m[1], !!m[2]); else if (x) renderExtra(x); else if (p) renderPage(p); else renderIndex();
}
const route = () => READY.then(routeNow);
window.addEventListener("hashchange", route);
window.addEventListener("hashchange", updateFloatNav);
renderFacts();
updateFloatNav();
route();
loadAll();
