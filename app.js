/* ==========================================================================
   欲 · leteyu.github.io — Modern Blog Runtime
   Zero Dependencies · Hash Router · Instant ⌘K · Pointer Spotlight
   ========================================================================== */
(function () {
  "use strict";

  const posts = Array.isArray(window.BLOG_POSTS) ? window.BLOG_POSTS : [];
  const root = document.documentElement;

  /* ------------------------------------------------------------------------
     1. Theme Toggle + Dynamic Mobile Status Bar
     ------------------------------------------------------------------------ */
  function getTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function setTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    const meta = document.getElementById("themeColorMeta");
    if (meta) meta.setAttribute("content", theme === "light" ? "#F8F7F4" : "#07080A");
    if (persist) {
      try { localStorage.setItem("leteyu-blog-theme", theme); } catch (_) {}
    }
  }

  const themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      setTheme(getTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* ------------------------------------------------------------------------
     2. Live Clock & Telemetry
     ------------------------------------------------------------------------ */
  const postCountStat = document.getElementById("postCountStat");
  if (postCountStat) postCountStat.textContent = posts.length + " 篇文章";

  const liveClock = document.getElementById("liveClock");
  function updateClock() {
    if (!liveClock) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    liveClock.textContent = "UTC+8 " + hh + ":" + mm;
  }
  updateClock();
  setInterval(updateClock, 30000);

  /* ------------------------------------------------------------------------
     3. Cursor-Tracking Spotlight Sheen (Desktop Fine Pointer Only)
     ------------------------------------------------------------------------ */
  const finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function bindSpotlights(scope) {
    if (!finePointer) return;
    (scope || document).querySelectorAll(".spotlight-card").forEach(function (card) {
      if (card.dataset.spotBound) return;
      card.dataset.spotBound = "1";
      card.addEventListener("pointermove", function (e) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - rect.left) + "px");
        card.style.setProperty("--my", (e.clientY - rect.top) + "px");
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Render Featured Essay + Category Filter + Post Feed
     ------------------------------------------------------------------------ */
  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const featuredMount = document.getElementById("featuredMount");
  const catTabs = document.getElementById("catTabs");
  const postFeed = document.getElementById("postFeed");
  let activeCategory = "全部";

  function renderFeatured() {
    if (!featuredMount || !posts.length) return;
    const f = posts.find(function (p) { return p.featured; }) || posts[0];
    featuredMount.innerHTML =
      '<button class="featured-card spotlight-card" type="button" data-open-post="' + esc(f.slug) + '">' +
        '<div class="fc-top">' +
          '<span class="pill-green">● ' + esc(f.category) + '</span>' +
          '<span class="mono-dim">' + esc(f.date) + ' · ' + f.readMin + ' 分钟阅读</span>' +
        '</div>' +
        '<h2 class="fc-title">' + esc(f.title) + '</h2>' +
        '<p class="fc-summary">' + esc(f.summary) + '</p>' +
        '<div class="fc-foot">' +
          '<div class="tag-list">' + f.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join("") + '</div>' +
          '<span class="fc-cta">阅读全文 →</span>' +
        '</div>' +
      '</button>';
    bindSpotlights(featuredMount);
  }

  function renderCategories() {
    if (!catTabs) return;
    const cats = ["全部"];
    posts.forEach(function (p) {
      if (cats.indexOf(p.category) === -1) cats.push(p.category);
    });
    catTabs.innerHTML = cats.map(function (c) {
      const on = c === activeCategory;
      return '<button class="cat-btn' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join("");

    catTabs.querySelectorAll("[data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCategory = btn.getAttribute("data-cat") || "全部";
        renderCategories();
        renderFeed();
      });
    });
  }

  function renderFeed() {
    if (!postFeed) return;
    const list = posts.filter(function (p) {
      return activeCategory === "全部" || p.category === activeCategory;
    });
    postFeed.innerHTML = list.map(function (p) {
      return (
        '<button class="post-row" type="button" data-open-post="' + esc(p.slug) + '">' +
          '<span class="post-date">' + esc(p.date) + '</span>' +
          '<span class="post-content">' +
            '<span class="post-row-title">' + esc(p.title) + '</span>' +
            '<span class="post-row-summary">' + esc(p.summary) + '</span>' +
          '</span>' +
          '<span class="post-row-meta">' + esc(p.category) + ' · ' + p.readMin + 'm</span>' +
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

  /* ------------------------------------------------------------------------
     5. Editorial Article Reader + Hash Router + Reading Progress
     ------------------------------------------------------------------------ */
  const homeView = document.getElementById("homeView");
  const readerView = document.getElementById("readerView");
  const readProgress = document.getElementById("readProgress");
  const readerMeta = document.getElementById("readerMeta");
  const readerTitle = document.getElementById("readerTitle");
  const readerSummary = document.getElementById("readerSummary");
  const readerTags = document.getElementById("readerTags");
  const readerBody = document.getElementById("readerBody");
  const readerPager = document.getElementById("readerPager");
  const readerBackBtn = document.getElementById("readerBackBtn");
  const readerCopyBtn = document.getElementById("readerCopyBtn");
  const toastPill = document.getElementById("toastPill");

  let savedHomeScroll = 0;
  let toastTimer = null;

  function showToast(msg) {
    if (!toastPill) return;
    toastPill.textContent = msg;
    toastPill.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastPill.hidden = true; }, 2200);
  }

  function renderBlocks(blocks) {
    return blocks.map(function (b) {
      if (b.type === "h2") return "<h2>" + esc(b.text) + "</h2>";
      if (b.type === "p") return "<p>" + esc(b.text) + "</p>";
      if (b.type === "ul") return "<ul>" + b.items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
      if (b.type === "code") return '<pre><code>' + esc(b.text) + '</code></pre>';
      if (b.type === "callout") return '<div class="reader-callout">' + esc(b.text) + '</div>';
      return "";
    }).join("");
  }

  function openPost(slug, pushHash) {
    const idx = posts.findIndex(function (p) { return p.slug === slug; });
    if (idx === -1 || !homeView || !readerView) return;
    const post = posts[idx];

    if (!homeView.hidden) savedHomeScroll = window.scrollY;
    homeView.hidden = true;
    readerView.hidden = false;
    if (readProgress) readProgress.classList.add("is-visible");

    if (readerMeta) readerMeta.textContent = post.date + " · " + post.category + " · " + post.readMin + " 分钟阅读";
    if (readerTitle) readerTitle.textContent = post.title;
    if (readerSummary) readerSummary.textContent = post.summary;
    if (readerTags) readerTags.innerHTML = '<div class="tag-list">' + post.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join("") + '</div>';
    if (readerBody) readerBody.innerHTML = renderBlocks(post.body || []);

    if (readerPager) {
      const prev = posts[idx - 1];
      const next = posts[idx + 1];
      readerPager.innerHTML =
        (prev ? '<button class="pager-btn" type="button" data-open-post="' + esc(prev.slug) + '"><span>← 上一篇</span><strong>' + esc(prev.title) + '</strong></button>' : '<div></div>') +
        (next ? '<button class="pager-btn is-next" type="button" data-open-post="' + esc(next.slug) + '"><span>下一篇 →</span><strong>' + esc(next.title) + '</strong></button>' : '<div></div>');
    }

    document.title = post.title + " · 欲";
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
    document.title = "欲 · leteyu — 个人博客与工程笔记";
    if (pushHash && window.location.hash.indexOf("#/post/") === 0) {
      history.replaceState(null, "", "#/");
    }
    window.scrollTo({ top: savedHomeScroll, behavior: "instant" });
  }

  function updateReadProgress() {
    if (!readProgress || !readerView || readerView.hidden) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(1, Math.max(0, window.scrollY / max));
    readProgress.style.transform = "scaleX(" + pct.toFixed(4) + ")";
  }
  window.addEventListener("scroll", updateReadProgress, { passive: true });

  if (readerBackBtn) readerBackBtn.addEventListener("click", function () { showHome(true); });
  if (readerCopyBtn) {
    readerCopyBtn.addEventListener("click", function () {
      const url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { showToast("已复制文章链接"); });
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
      const targetId = link.getAttribute("data-nav-anchor");
      if (readerView && !readerView.hidden) {
        e.preventDefault();
        showHome(true);
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  function syncRouteFromHash() {
    const h = window.location.hash || "";
    if (h.indexOf("#/post/") === 0) {
      const slug = decodeURIComponent(h.slice(7));
      openPost(slug, false);
    } else if (readerView && !readerView.hidden) {
      showHome(false);
    }
  }
  window.addEventListener("hashchange", syncRouteFromHash);

  /* ------------------------------------------------------------------------
     6. Instant ⌘K Search & Command Palette
     ------------------------------------------------------------------------ */
  const cmdOverlay = document.getElementById("cmdOverlay");
  const cmdInput = document.getElementById("cmdInput");
  const cmdResults = document.getElementById("cmdResults");
  const cmdOpenBtn = document.getElementById("cmdOpenBtn");

  const STATIC_CMDS = [
    { label: "差点忘了 · 官方网站", meta: "作品", href: "https://leteyu.github.io/cha-dian-wang-le/", external: true },
    { label: "差点忘了 · Android v5.0.3 加速下载", meta: "APK 174K", href: "https://gh-proxy.com/https://github.com/leteyu/cha-dian-wang-le-app/releases/download/v5.0.3/chadianwangle-v5.0.3-signed.apk", external: true },
    { label: "应用截图工坊 v2", meta: "作品", href: "https://leteyu.github.io/appgallery-screenshot-studio/", external: true },
    { label: "GitHub 主页 (@leteyu)", meta: "链接", href: "https://github.com/leteyu", external: true },
    { label: "Bilibili 主页", meta: "链接", href: "https://space.bilibili.com/674804368", external: true },
    { label: "切换浅色 / 深色主题", meta: "操作", action: "toggleTheme" }
  ];

  function allCmds() {
    return posts.map(function (p) {
      return { label: p.title, meta: p.category, slug: p.slug, hay: (p.title + " " + p.summary + " " + p.tags.join(" ")).toLowerCase() };
    }).concat(STATIC_CMDS.map(function (c) {
      return Object.assign({ hay: (c.label + " " + c.meta).toLowerCase() }, c);
    }));
  }

  let cmdFiltered = [];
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
    if (!cmdFiltered.length) {
      cmdResults.innerHTML = '<div class="cmd-empty">没有匹配的文章或命令</div>';
      return;
    }
    cmdResults.innerHTML = cmdFiltered.map(function (item, i) {
      return '<button class="cmd-row' + (i === cmdIdx ? ' is-active' : '') + '" type="button" data-ci="' + i + '"><strong>' + esc(item.label) + '</strong><span>' + esc(item.meta) + '</span></button>';
    }).join("");
    cmdResults.querySelectorAll("[data-ci]").forEach(function (btn) {
      btn.addEventListener("click", function () { runCmd(cmdFiltered[Number(btn.getAttribute("data-ci"))]); });
    });
  }

  function openCmd() {
    if (!cmdOverlay || !cmdInput) return;
    cmdOverlay.hidden = false;
    cmdInput.value = "";
    cmdFiltered = allCmds();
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
      cmdFiltered = allCmds().filter(function (item) { return !q || item.hay.indexOf(q) !== -1; });
      cmdIdx = 0;
      renderCmds();
    });
    cmdInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (cmdFiltered.length) { cmdIdx = (cmdIdx + 1) % cmdFiltered.length; renderCmds(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (cmdFiltered.length) { cmdIdx = (cmdIdx - 1 + cmdFiltered.length) % cmdFiltered.length; renderCmds(); } }
      else if (e.key === "Enter") { e.preventDefault(); runCmd(cmdFiltered[cmdIdx]); }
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

  /* Boot */
  renderFeatured();
  renderCategories();
  renderFeed();
  bindSpotlights(document);
  syncRouteFromHash();
})();
