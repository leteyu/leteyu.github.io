/* ==========================================================================
   LETEYU — Archival Swiss Editorial Blog Runtime
   Zero Dependencies · Hash Router · Auto TOC · Instant ⌘K Index
   ========================================================================== */
(function () {
  "use strict";

  const posts = Array.isArray(window.BLOG_POSTS) ? window.BLOG_POSTS : [];
  const root = document.documentElement;

  /* 1. Theme Toggle + Mobile Status Bar Sync */
  function getTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function setTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    const meta = document.getElementById("themeColorMeta");
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0B0B0C" : "#F5F3EE");
    if (persist) {
      try { localStorage.setItem("leteyu-folio-theme", theme); } catch (_) {}
    }
  }

  const themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      setTheme(getTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* 2. Telemetry & Clock */
  const postCountStat = document.getElementById("postCountStat");
  if (postCountStat) postCountStat.textContent = String(posts.length).padStart(2, "0");

  const liveClock = document.getElementById("liveClock");
  function updateClock() {
    if (!liveClock) return;
    const d = new Date();
    liveClock.textContent = "UTC+8 " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  updateClock();
  setInterval(updateClock, 30000);

  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmtDate(d) {
    return String(d).replace(/-/g, ".");
  }

  /* 3. Featured Spread + Bespoke Architectural Blueprint SVG */
  const featuredMount = document.getElementById("featuredMount");
  const featuredDateMeta = document.getElementById("featuredDateMeta");

  const BLUEPRINT_SVG =
    '<svg class="blueprint-svg" viewBox="0 0 420 210" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Same-kernel WebView sync architecture diagram">' +
      '<rect x="10" y="16" width="112" height="58" stroke="currentColor" stroke-opacity="0.35" stroke-width="1"/>' +
      '<text x="22" y="39" fill="currentColor" font-family="ui-monospace,monospace" font-size="10" opacity="0.6">01 · CLIENT</text>' +
      '<text x="22" y="58" fill="currentColor" font-size="12" font-weight="600">UI / Sync Queue</text>' +
      '<line x1="122" y1="45" x2="158" y2="45" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>' +
      '<rect x="158" y="16" width="128" height="114" stroke="var(--seal)" stroke-width="1.2"/>' +
      '<text x="170" y="39" fill="var(--seal)" font-family="ui-monospace,monospace" font-size="10">02 · SAME KERNEL</text>' +
      '<text x="170" y="58" fill="currentColor" font-size="12" font-weight="600">WebView / ArkWeb</text>' +
      '<line x1="170" y1="74" x2="274" y2="74" stroke="currentColor" stroke-opacity="0.18" stroke-dasharray="3 3"/>' +
      '<text x="170" y="94" fill="currentColor" font-family="ui-monospace,monospace" font-size="10" opacity="0.72">Shared CookieJar</text>' +
      '<text x="170" y="112" fill="currentColor" font-family="ui-monospace,monospace" font-size="10" opacity="0.72">Unified TLS / UA</text>' +
      '<line x1="286" y1="73" x2="318" y2="73" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>' +
      '<rect x="318" y="44" width="92" height="58" stroke="currentColor" stroke-opacity="0.35" stroke-width="1"/>' +
      '<text x="328" y="67" fill="currentColor" font-family="ui-monospace,monospace" font-size="10" opacity="0.6">03 · HTTPS</text>' +
      '<text x="328" y="86" fill="currentColor" font-size="12" font-weight="600">Official API</text>' +
      '<path d="M222 130 V168 H66 V74" stroke="currentColor" stroke-opacity="0.3" stroke-dasharray="3 3"/>' +
      '<circle cx="222" cy="168" r="3" fill="var(--seal)"/>' +
      '<text x="76" y="186" fill="currentColor" font-family="ui-monospace,monospace" font-size="10" opacity="0.68">9010 CIRCUIT BREAKER → OFFICIAL VERIFY PAGE</text>' +
    '</svg>';

  function renderFeatured() {
    if (!featuredMount || !posts.length) return;
    const f = posts.find(function (p) { return p.featured; }) || posts[0];
    if (featuredDateMeta) featuredDateMeta.textContent = fmtDate(f.date) + " · " + f.readMin + " MIN READ";

    featuredMount.innerHTML =
      '<div class="feat-copy">' +
        '<div class="feat-kicker">NO. 01 / ' + esc(f.category.toUpperCase()) + '</div>' +
        '<h2 class="feat-title" data-open-post="' + esc(f.slug) + '">' + esc(f.title) + '</h2>' +
        '<p class="feat-summary">' + esc(f.summary) + '</p>' +
        '<div class="feat-foot">' +
          '<div class="feat-tags">' + f.tags.map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join("") + '</div>' +
          '<button class="feat-read-btn" type="button" data-open-post="' + esc(f.slug) + '">Read Essay →</button>' +
        '</div>' +
      '</div>' +
      '<div class="blueprint-plate" data-open-post="' + esc(f.slug) + '">' +
        '<div class="bp-caption"><span>FIG. 01 — ARCHITECTURE SCHEMATIC</span><span>9010-SAFE</span></div>' +
        BLUEPRINT_SVG +
      '</div>';
  }

  /* 4. Article Catalog + Category Filter */
  const catTabs = document.getElementById("catTabs");
  const postFeed = document.getElementById("postFeed");
  let activeCat = "All";

  function renderCategories() {
    if (!catTabs) return;
    const cats = ["All"];
    posts.forEach(function (p) {
      if (cats.indexOf(p.category) === -1) cats.push(p.category);
    });
    catTabs.innerHTML = cats.map(function (c) {
      const on = c === activeCat;
      return '<button class="cat-btn' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join("");
    catTabs.querySelectorAll("[data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCat = btn.getAttribute("data-cat") || "All";
        renderCategories();
        renderFeed();
      });
    });
  }

  function renderFeed() {
    if (!postFeed) return;
    const list = posts.filter(function (p) {
      return activeCat === "All" || p.category === activeCat;
    });
    postFeed.innerHTML = list.map(function (p, i) {
      return (
        '<button class="catalog-row" type="button" data-open-post="' + esc(p.slug) + '">' +
          '<span class="cat-idx">' + String(i + 1).padStart(2, "0") + '</span>' +
          '<span class="cat-body">' +
            '<span class="cat-title">' + esc(p.title) + '<span class="cat-arrow">→</span></span>' +
            '<span class="cat-summary">' + esc(p.summary) + '</span>' +
          '</span>' +
          '<span class="cat-tag">' + esc(p.category) + '</span>' +
          '<span class="cat-date">' + fmtDate(p.date) + '</span>' +
        '</button>'
      );
    }).join("");
  }

  document.addEventListener("click", function (e) {
    const trigger = e.target.closest("[data-open-post]");
    if (trigger) {
      const slug = trigger.getAttribute("data-open-post");
      if (slug) openPost(slug, true);
    }
  });

  /* 5. Monograph Reader + Auto TOC + Hash Router */
  const homeView = document.getElementById("homeView");
  const readerView = document.getElementById("readerView");
  const readProgress = document.getElementById("readProgress");
  const readerMetaTop = document.getElementById("readerMetaTop");
  const readerMeta = document.getElementById("readerMeta");
  const readerTitle = document.getElementById("readerTitle");
  const readerSummary = document.getElementById("readerSummary");
  const readerTags = document.getElementById("readerTags");
  const readerBody = document.getElementById("readerBody");
  const readerToc = document.getElementById("readerToc");
  const readerPager = document.getElementById("readerPager");
  const readerBackBtn = document.getElementById("readerBackBtn");
  const readerCopyBtn = document.getElementById("readerCopyBtn");
  const toastPill = document.getElementById("toastPill");

  let savedScroll = 0;
  let toastTimer = null;

  function showToast(msg) {
    if (!toastPill) return;
    toastPill.textContent = msg;
    toastPill.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastPill.hidden = true; }, 2200);
  }

  function openPost(slug, pushHash) {
    const idx = posts.findIndex(function (p) { return p.slug === slug; });
    if (idx === -1 || !homeView || !readerView) return;
    const post = posts[idx];

    if (!homeView.hidden) savedScroll = window.scrollY;
    homeView.hidden = true;
    readerView.hidden = false;
    if (readProgress) readProgress.classList.add("is-visible");

    if (readerMetaTop) readerMetaTop.textContent = fmtDate(post.date) + " · " + post.readMin + " MIN";
    if (readerMeta) readerMeta.textContent = "NO. " + String(idx + 1).padStart(2, "0") + " / " + post.category.toUpperCase() + " / " + fmtDate(post.date);
    if (readerTitle) readerTitle.textContent = post.title;
    if (readerSummary) readerSummary.textContent = post.summary;
    if (readerTags) readerTags.innerHTML = post.tags.map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join("");

    const tocLinks = [];
    let hCount = 0;
    const html = (post.body || []).map(function (b) {
      if (b.type === "h2") {
        hCount += 1;
        const id = "sec-" + hCount;
        tocLinks.push('<a href="#' + id + '">' + esc(b.text) + '</a>');
        return '<h2 id="' + id + '">' + esc(b.text) + '</h2>';
      }
      if (b.type === "p") return "<p>" + esc(b.text) + "</p>";
      if (b.type === "ul") return "<ul>" + b.items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
      if (b.type === "code") return "<pre><code>" + esc(b.text) + "</code></pre>";
      if (b.type === "callout") return '<div class="reader-callout">' + esc(b.text) + '</div>';
      return "";
    }).join("");

    if (readerBody) readerBody.innerHTML = html;
    if (readerToc) readerToc.innerHTML = tocLinks.join("") || '<span class="sec-meta">Overview</span>';

    if (readerPager) {
      const prev = posts[idx - 1];
      const next = posts[idx + 1];
      readerPager.innerHTML =
        (prev ? '<button class="pager-btn" type="button" data-open-post="' + esc(prev.slug) + '"><span>← PREV</span><strong>' + esc(prev.title) + '</strong></button>' : '<div></div>') +
        (next ? '<button class="pager-btn is-next" type="button" data-open-post="' + esc(next.slug) + '"><span>NEXT →</span><strong>' + esc(next.title) + '</strong></button>' : '<div></div>');
    }

    document.title = post.title + " · LETEYU";
    if (pushHash && window.location.hash !== "#/post/" + slug) {
      window.location.hash = "#/post/" + slug;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    updateReadProgress();
  }

  function showHome(pushHash) {
    if (!homeView || !readerView) return;
    readerView.hidden = true;
    homeView.hidden = false;
    if (readProgress) {
      readProgress.classList.remove("is-visible");
      readProgress.style.transform = "scaleX(0)";
    }
    document.title = "LETEYU — Engineering Notes & Personal Journal";
    if (pushHash && window.location.hash.indexOf("#/post/") === 0) {
      history.replaceState(null, "", "#/");
    }
    window.scrollTo({ top: savedScroll, behavior: "instant" });
  }

  function updateReadProgress() {
    if (!readProgress || !readerView || readerView.hidden) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    readProgress.style.transform = "scaleX(" + Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4) + ")";
  }
  window.addEventListener("scroll", updateReadProgress, { passive: true });

  if (readerBackBtn) readerBackBtn.addEventListener("click", function () { showHome(true); });
  if (readerCopyBtn) {
    readerCopyBtn.addEventListener("click", function () {
      const url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { showToast("Link copied"); });
      } else {
        showToast(url);
      }
    });
  }

  const navBrandLink = document.getElementById("navBrandLink");
  if (navBrandLink) {
    navBrandLink.addEventListener("click", function (e) {
      e.preventDefault();
      showHome(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  document.querySelectorAll("[data-nav-anchor]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      const id = link.getAttribute("data-nav-anchor");
      if (readerView && !readerView.hidden) {
        e.preventDefault();
        showHome(true);
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  function syncRoute() {
    const h = window.location.hash || "";
    if (h.indexOf("#/post/") === 0) openPost(decodeURIComponent(h.slice(7)), false);
    else if (readerView && !readerView.hidden) showHome(false);
  }
  window.addEventListener("hashchange", syncRoute);

  /* 6. Instant ⌘K Index Palette */
  const cmdOverlay = document.getElementById("cmdOverlay");
  const cmdInput = document.getElementById("cmdInput");
  const cmdResults = document.getElementById("cmdResults");
  const cmdOpenBtn = document.getElementById("cmdOpenBtn");

  const STATIC_CMDS = [
    { label: "Chadianwangle — Official Website", meta: "WORK", href: "https://leteyu.github.io/cha-dian-wang-le/" },
    { label: "Chadianwangle — Android v5.0.3 APK Mirror", meta: "174 KB", href: "https://gh-proxy.com/https://github.com/leteyu/cha-dian-wang-le-app/releases/download/v5.0.3/chadianwangle-v5.0.3-signed.apk" },
    { label: "AppGallery Screenshot Studio v2", meta: "WORK", href: "https://leteyu.github.io/appgallery-screenshot-studio/" },
    { label: "GitHub Profile (@leteyu)", meta: "LINK", href: "https://github.com/leteyu" },
    { label: "Toggle Paper / Ink Theme", meta: "THEME", action: "toggleTheme" }
  ];

  function allCmds() {
    return posts.map(function (p) {
      return { label: p.title, meta: p.category.toUpperCase(), slug: p.slug, hay: (p.title + " " + p.summary + " " + p.tags.join(" ")).toLowerCase() };
    }).concat(STATIC_CMDS.map(function (c) {
      return Object.assign({ hay: (c.label + " " + c.meta).toLowerCase() }, c);
    }));
  }

  let cmdList = [];
  let cmdIdx = 0;

  function runCmd(item) {
    if (!item) return;
    closeCmd();
    if (item.slug) { openPost(item.slug, true); return; }
    if (item.action === "toggleTheme") { setTheme(getTheme() === "dark" ? "light" : "dark", true); return; }
    if (item.href) window.open(item.href, "_blank", "noopener,noreferrer");
  }

  function renderCmds() {
    if (!cmdResults) return;
    if (!cmdList.length) {
      cmdResults.innerHTML = '<div class="cmd-empty">No matching entries</div>';
      return;
    }
    cmdResults.innerHTML = cmdList.map(function (item, i) {
      return '<button class="cmd-row' + (i === cmdIdx ? ' is-active' : '') + '" type="button" data-ci="' + i + '"><strong>' + esc(item.label) + '</strong><span>' + esc(item.meta) + '</span></button>';
    }).join("");
    cmdResults.querySelectorAll("[data-ci]").forEach(function (btn) {
      btn.addEventListener("click", function () { runCmd(cmdList[Number(btn.getAttribute("data-ci"))]); });
    });
  }

  function openCmd() {
    if (!cmdOverlay || !cmdInput) return;
    cmdOverlay.hidden = false;
    cmdInput.value = "";
    cmdList = allCmds();
    cmdIdx = 0;
    renderCmds();
    cmdInput.focus();
  }

  function closeCmd() {
    if (cmdOverlay) cmdOverlay.hidden = true;
  }

  if (cmdOpenBtn) cmdOpenBtn.addEventListener("click", openCmd);
  if (cmdOverlay) cmdOverlay.addEventListener("click", function (e) { if (e.target === cmdOverlay) closeCmd(); });

  if (cmdInput) {
    cmdInput.addEventListener("input", function () {
      const q = cmdInput.value.trim().toLowerCase();
      cmdList = allCmds().filter(function (item) { return !q || item.hay.indexOf(q) !== -1; });
      cmdIdx = 0;
      renderCmds();
    });
    cmdInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (cmdList.length) { cmdIdx = (cmdIdx + 1) % cmdList.length; renderCmds(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (cmdList.length) { cmdIdx = (cmdIdx - 1 + cmdList.length) % cmdList.length; renderCmds(); } }
      else if (e.key === "Enter") { e.preventDefault(); runCmd(cmdList[cmdIdx]); }
    });
  }

  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdOverlay && cmdOverlay.hidden) openCmd();
      else closeCmd();
    } else if (e.key === "Escape") {
      if (cmdOverlay && !cmdOverlay.hidden) closeCmd();
      else if (readerView && !readerView.hidden) showHome(true);
    }
  });

  renderFeatured();
  renderCategories();
  renderFeed();
  syncRoute();
})();
