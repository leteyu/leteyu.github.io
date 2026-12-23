/* ==========================================================================
   leteyu — Studio Dashboard Blog Runtime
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
    if (theme === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    const meta = document.getElementById("themeColorMeta");
    if (meta) meta.setAttribute("content", theme === "dark" ? "#121417" : "#F4F5F8");
    if (persist) {
      try { localStorage.setItem("leteyu-studio-theme", theme); } catch (_) {}
    }
  }

  const themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      setTheme(getTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* 2. Live Clock */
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

  /* 3. Topic Filter Pills & Sparkline Essay Cards */
  const catTabs = document.getElementById("catTabs");
  const postFeed = document.getElementById("postFeed");
  let activeCat = "All";

  const SPARK_PATHS = [
    "M2 18 C14 17, 24 8, 36 12 C48 16, 56 5, 66 4",
    "M2 16 C16 12, 24 18, 38 9 C50 2, 58 10, 66 5",
    "M2 19 C14 14, 28 14, 40 7 C52 2, 58 8, 66 3",
    "M2 15 C14 18, 26 6, 40 10 C50 13, 58 4, 66 6",
    "M2 18 C18 10, 30 16, 44 8 C54 3, 60 6, 66 4"
  ];

  function renderCategories() {
    if (!catTabs) return;
    const cats = ["All"];
    posts.forEach(function (p) {
      if (cats.indexOf(p.category) === -1) cats.push(p.category);
    });
    catTabs.innerHTML = cats.map(function (c) {
      const on = c === activeCat;
      return '<button class="cat-pill' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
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
      const stroke = i % 2 === 0 ? "#FF7162" : "#EAB308";
      const path = SPARK_PATHS[i % SPARK_PATHS.length];
      return (
        '<button class="essay-mini-card" type="button" data-open-post="' + esc(p.slug) + '">' +
          '<div class="emc-top">' +
            '<span class="emc-cat">' + esc(p.category) + '</span>' +
            '<span>' + fmtDate(p.date) + '</span>' +
          '</div>' +
          '<h3 class="emc-title">' + esc(p.title) + '</h3>' +
          '<p class="emc-summary">' + esc(p.summary) + '</p>' +
          '<div class="emc-foot">' +
            '<svg class="emc-spark" viewBox="0 0 68 22" fill="none"><path d="' + path + '" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round"/></svg>' +
            '<span class="emc-read">' + p.readMin + ' min →</span>' +
          '</div>' +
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

  /* 4. Pill Nav Scroll / View Jumps */
  document.querySelectorAll(".pnav-item[data-view-jump]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const target = btn.getAttribute("data-view-jump");
      document.querySelectorAll(".pnav-item[data-view-jump]").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      if (readerView && !readerView.hidden) showHome(true);
      if (target === "overview") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const el = document.getElementById(target);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  const resetFilterBtn = document.getElementById("resetFilterBtn");
  if (resetFilterBtn) {
    resetFilterBtn.addEventListener("click", function () {
      activeCat = "All";
      renderCategories();
      renderFeed();
      showToast("Filter reset");
    });
  }

  const featuredQuickBtn = document.getElementById("featuredQuickBtn");
  if (featuredQuickBtn) {
    featuredQuickBtn.addEventListener("click", function () {
      if (posts.length) openPost(posts[0].slug, true);
    });
  }

  /* 5. Editorial Essay Reader + Hash Router + Auto TOC */
  const homeView = document.getElementById("homeView");
  const readerView = document.getElementById("readerView");
  const readProgress = document.getElementById("readProgress");
  const backCircleBtn = document.getElementById("backCircleBtn");
  const pageHeading = document.getElementById("pageHeading");
  const pageSub = document.getElementById("pageSub");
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
    if (backCircleBtn) backCircleBtn.hidden = false;
    if (pageHeading) pageHeading.textContent = post.category + " Essay";
    if (pageSub) pageSub.textContent = fmtDate(post.date) + " · " + post.readMin + " min read";
    if (readProgress) readProgress.classList.add("is-visible");

    if (readerMetaTop) readerMetaTop.textContent = fmtDate(post.date) + " · " + post.readMin + " MIN";
    if (readerMeta) readerMeta.textContent = "ESSAY " + String(idx + 1).padStart(2, "0") + " · " + post.category.toUpperCase();
    if (readerTitle) readerTitle.textContent = post.title;
    if (readerSummary) readerSummary.textContent = post.summary;
    if (readerTags) readerTags.innerHTML = post.tags.map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join("");

    const tocLinks = [];
    let hCount = 0;
    const html = (post.body || []).map(function (b) {
      if (b.type === "h2") {
        hCount += 1;
        const id = "sec-" + hCount;
        tocLinks.push('<a href="#' + id + '" data-sec="' + id + '">' + esc(b.text) + '</a>');
        return '<h2 id="' + id + '">' + esc(b.text) + '</h2>';
      }
      if (b.type === "p") return "<p>" + esc(b.text) + "</p>";
      if (b.type === "ul") return "<ul>" + b.items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
      if (b.type === "code") return "<pre><code>" + esc(b.text) + "</code></pre>";
      if (b.type === "callout") return '<div class="reader-callout">' + esc(b.text) + '</div>';
      return "";
    }).join("");

    if (readerBody) readerBody.innerHTML = html;
    if (readerToc) {
      readerToc.innerHTML = tocLinks.join("") || '<span class="card-sub">Overview</span>';
      readerToc.querySelectorAll("a[data-sec]").forEach(function (link) {
        link.addEventListener("click", function (ev) {
          ev.preventDefault();
          const secId = link.getAttribute("data-sec");
          const target = secId ? document.getElementById(secId) : null;
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    }

    if (readerPager) {
      const prev = posts[idx - 1];
      const next = posts[idx + 1];
      readerPager.innerHTML =
        (prev ? '<button class="pager-btn" type="button" data-open-post="' + esc(prev.slug) + '"><span>← PREV</span><strong>' + esc(prev.title) + '</strong></button>' : '<div></div>') +
        (next ? '<button class="pager-btn is-next" type="button" data-open-post="' + esc(next.slug) + '"><span>NEXT →</span><strong>' + esc(next.title) + '</strong></button>' : '<div></div>');
    }

    document.title = post.title + " · leteyu";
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
    if (backCircleBtn) backCircleBtn.hidden = true;
    if (pageHeading) pageHeading.textContent = "Engineering Overview";
    if (pageSub) pageSub.textContent = "Local LLM Serving · FastAPI SSE Gateways · Decoupled Skill Runners · Full-Stack Observability";
    if (readProgress) {
      readProgress.classList.remove("is-visible");
      readProgress.style.transform = "scaleX(0)";
    }
    document.title = "leteyu — AI Systems & Engineering Blog";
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
  if (backCircleBtn) backCircleBtn.addEventListener("click", function () { showHome(true); });

  const navBrandLink = document.getElementById("navBrandLink");
  if (navBrandLink) {
    navBrandLink.addEventListener("click", function (e) {
      e.preventDefault();
      showHome(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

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

  function syncRoute() {
    const h = window.location.hash || "";
    if (h.indexOf("#/post/") === 0) openPost(decodeURIComponent(h.slice(7)), false);
    else if (readerView && !readerView.hidden) showHome(false);
  }
  window.addEventListener("hashchange", syncRoute);

  /* 6. Instant ⌘K Command Palette */
  const cmdOverlay = document.getElementById("cmdOverlay");
  const cmdInput = document.getElementById("cmdInput");
  const cmdResults = document.getElementById("cmdResults");
  const cmdOpenBtn = document.getElementById("cmdOpenBtn");
  const dockSearchBtn = document.getElementById("dockSearchBtn");

  const STATIC_CMDS = [
    { label: "MiniCPM Agent Stack (Python)", meta: "WORK", href: "https://github.com/leteyu/minicpm-agent-stack" },
    { label: "Chadianwangle — Official Website (v5.0.5 / v3.4.5)", meta: "WORK", href: "https://leteyu.github.io/cha-dian-wang-le/" },
    { label: "Chadianwangle — GitHub Releases & Source", meta: "WORK", href: "https://github.com/leteyu/cha-dian-wang-le-app" },
    { label: "AppGallery Screenshot Studio v2", meta: "WORK", href: "https://leteyu.github.io/appgallery-screenshot-studio-v2/" },
    { label: "GitHub Profile (@leteyu)", meta: "LINK", href: "https://github.com/leteyu" },
    { label: "Toggle Light / Dark Theme", meta: "THEME", action: "toggleTheme" }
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
  if (dockSearchBtn) dockSearchBtn.addEventListener("click", openCmd);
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

  renderCategories();
  renderFeed();
  syncRoute();
})();
