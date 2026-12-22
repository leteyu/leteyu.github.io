/* ==========================================================================
   LETEYU — Blog Essays Data
   Prepend a new object to window.BLOG_POSTS to publish a new essay.
   ========================================================================== */
window.BLOG_POSTS = [
  {
    slug: "same-kernel-webview-9010",
    title: "Same-Kernel WebView Sync: Ending Repeated 9010 Blocks",
    summary: "Why switching between native HTTP clients and WebView breaks WAF sessions after human verification, and how sharing a single Chromium/ArkWeb kernel fixed it on Android and HarmonyOS NEXT.",
    date: "2026-12-23",
    category: "Engineering",
    tags: ["Android", "HarmonyOS", "WebView", "Networking"],
    featured: true,
    readMin: 5,
    body: [
      { type: "p", text: "Building a read-only Chaoxing coursework reminder surfaced a stubborn failure mode: even right after completing a slider challenge inside the in-app WebView, the very next background sync request triggered another 9010 block." },
      { type: "h2", text: "1. Root Cause: Split Fingerprints & Cookie Jars" },
      { type: "p", text: "Inspecting request traces isolated three compounding causes:" },
      { type: "ul", items: [
        "TLS & User-Agent mismatch: Verification ran inside Chromium / ArkWeb, while sync requests fell back to Java HttpURLConnection or HarmonyOS @ohos.net.http—immediately flagging a cross-client session shift.",
        "Incomplete WAF cookie handoff: Post-challenge tokens often include HttpOnly and host-scoped cookies. Manual header assembly drops attributes, and clearing cookies around verification wiped valid tickets.",
        "Request storms: Firing parallel fetches for courses, homework, exams, chapters, and detail pages right after login tripped rate limits within seconds."
      ]},
      { type: "h2", text: "2. One Kernel from Verification Through Sync" },
      { type: "p", text: "The fix was architectural: stop switching HTTP stacks. Route post-login read-only sync through the exact same WebView engine and cookie store used by the verification page." },
      { type: "code", lang: "java", text: "// Android: MainActivity.java / NativeBridge.java\n// Route sync calls through webViewFetchAsync on the same cxWebView\n// Preserve CookieManager state across verification\ncxWebView.evaluateJavascript(\n  \"fetch(url, { credentials: 'include' }).then(r => r.text())\",\n  callback\n);" },
      { type: "p", text: "On HarmonyOS NEXT, a persistent 1×1 hidden ArkWeb instance (bgWebController) is injected into ChaoxingService.ets via setWebTransport(), sharing WebCookieManager with the interactive login/verify sheet while removing clearAllCookiesSync() around verification." },
      { type: "h2", text: "3. Pacing & Instant Circuit-Breaking" },
      { type: "ul", items: [
        "Aggregate endpoints first: Smart sync avoids bulk per-item detail lookups by default.",
        "Jittered serial pacing: 1250ms + 0..650ms between requests and 2200ms + 0..900ms between courses.",
        "Immediate 9010 circuit-breaker: On any verification response, halt the queue and open the official verification page for the user—never attempt to bypass."
      ]},
      { type: "callout", text: "Takeaway: Against modern WAFs, keeping one kernel, one cookie container, and human-paced serial requests beats every clever header workaround." }
    ]
  },
  {
    slug: "zero-flicker-card-morph",
    title: "Frame-by-Frame: Eliminating 90° Card Expansion Flicker",
    summary: "Diagnosing frame-0 jumps, double-brightening flashes, and GPU blur drops during a 90° card-to-detail morph across Android WebView and HarmonyOS ArkUI.",
    date: "2026-12-22",
    category: "Craft",
    tags: ["Animation", "CSS", "ArkUI", "Performance"],
    featured: false,
    readMin: 4,
    body: [
      { type: "p", text: "Tapping a vertical task card rotates it 90° into a full detail sheet. Scrubbing 60fps screen recordings frame by frame revealed three distinct artifacts: a frame-0 teleport from the origin, a white flash around 70% progress, and mid-flight frame drops on HarmonyOS." },
      { type: "h2", text: "1. Never Defer Frame-0 Transforms to the Next rAF" },
      { type: "p", text: "Inserting the morphing hero layer into the DOM and waiting for the next requestAnimationFrame to apply its starting translate3d paints frame 0 at (0, 0), creating a visible jump." },
      { type: "code", lang: "js", text: "// Apply Frame-0 geometry synchronously before the first paint\napplyDetailMorphFrame(heroCard, startRect, 0);\ncontrolsEl.style.opacity = '0';\nbottomBarEl.style.opacity = '0';\nrequestAnimationFrame(tick);" },
      { type: "h2", text: "2. Kill Live Backdrop Blur During Flight" },
      { type: "p", text: "When a translucent flying card overlaps a translucent landing card with combined alpha > 1, luminance spikes in the overlap zone. Recomputing backdrop-filter or backdropBlur(24) on every transformed frame also saturates mobile GPU bandwidth." },
      { type: "ul", items: [
        "Complementary cross-dissolve: Enforce heroOpacity + landingOpacity === 1 throughout the handoff.",
        "Settled-only blur: Strip live backdrop-filter from the flying hero card on Android; gate ArkUI blur to morphPhase === 'open' ? 24 : 0."
      ]},
      { type: "callout", text: "Rule of thumb: Record at 60fps and scrub frame by frame. Frame 0 and the handoff frame hide 90% of perceived jank." }
    ]
  },
  {
    slug: "why-174kb-android-apk",
    title: "Shipping a Complete Android App in 174 KB",
    summary: "Balancing a thin native Java shell with zero-CDN offline assets to ship alarms, linear haptics, and Chaoxing sync in a 174 KB signed APK.",
    date: "2026-12-20",
    category: "Mobile",
    tags: ["Android", "Java", "Size", "Native"],
    featured: false,
    readMin: 4,
    body: [
      { type: "p", text: "Simple utility apps routinely bloat to 50+ MB from cross-platform runtimes, UI kits, and analytics SDKs. For a deadline reminder opened ten times a day, cold-start speed and small footprint matter." },
      { type: "h2", text: "1. Keep the Native Layer Focused on OS Primitives" },
      { type: "p", text: "The Android shell is plain Java wired directly to system services without heavy wrapper frameworks:" },
      { type: "ul", items: [
        "AlarmManager & JobScheduler for reliable daily digests and exact pre-deadline reminders.",
        "VibrationEffect.Composition for 5-level linear motor haptic feedback.",
        "NativeBridge & CookieManager for local storage, JSON backups, and same-kernel sync."
      ]},
      { type: "h2", text: "2. Offline Local Assets, Zero External CDNs" },
      { type: "p", text: "The UI ships as vanilla HTML, CSS, and ES6 bundled directly inside assets—no remote fonts, no icon CDNs, no JS frameworks. Cold start is immediate even in airplane mode, and the v2/v3 signed APK stays at 174 KB." }
    ]
  },
  {
    slug: "canvas-screenshot-studio",
    title: "Local-Only App Store Screenshots with HTML5 Canvas",
    summary: "Why I built a zero-upload static Canvas tool to crop and export compliant store screenshots directly in the browser.",
    date: "2026-12-19",
    category: "Engineering",
    tags: ["Canvas", "JavaScript", "Static"],
    featured: false,
    readMin: 3,
    body: [
      { type: "p", text: "Submitting apps to Huawei AppGallery and Android stores requires strict pixel dimensions and aspect ratios, yet uploading unredacted test screenshots to online editors is an unnecessary privacy trade-off." },
      { type: "h2", text: "Browser-Native Canvas Pipeline" },
      { type: "p", text: "In appgallery-screenshot-studio-v2, image decoding, aspect-ratio framing, rounded masking, and lossless export all execute locally via Canvas 2D—zero backend, works offline on GitHub Pages." },
      { type: "code", lang: "js", text: "// Allocate backing buffer at exact target resolution for crisp export\ncanvas.width = targetWidth;\ncanvas.height = targetHeight;\nctx.imageSmoothingEnabled = true;\nctx.imageSmoothingQuality = 'high';" }
    ]
  },
  {
    slug: "local-first-no-backend",
    title: "Local-First by Default: Why My Tools Have No Backend",
    summary: "Maintenance cost, privacy boundaries, and offline durability—why personal utilities are better off living entirely on the user's device.",
    date: "2026-12-15",
    category: "Notes",
    tags: ["Local-First", "Privacy", "Architecture"],
    featured: false,
    readMin: 3,
    body: [
      { type: "p", text: "Spinning up a backend for a small utility introduces three permanent liabilities: server bills and uptime maintenance, custody of user credentials, and broken offline experiences." },
      { type: "h2", text: "Let the Device Own the State" },
      { type: "ul", items: [
        "Zero credential custody: Tasks and sessions stay in app sandboxes or OS secure vaults like HarmonyOS AssetStoreKit.",
        "Zero server decay: Even years later, installed apps continue working offline without relying on hosted endpoints.",
        "Portable backups: Plain JSON import/export solves device migration without vendor lock-in."
      ]},
      { type: "p", text: "Keeping architecture minimal leaves more time for interaction polish, frame-accurate animations, and reliable OS integration." }
    ]
  }
];
