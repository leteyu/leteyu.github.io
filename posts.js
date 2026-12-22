/* ==========================================================================
   欲 · leteyu.github.io — Blog Posts Data
   新增文章只需在 BLOG_POSTS 数组顶部添加一条记录即可，支持轻量 Markdown 子集渲染。
   ========================================================================== */
window.BLOG_POSTS = [
  {
    slug: "same-kernel-webview-9010",
    title: "单 WebView 同内核同步：如何解决学习通验证后反复弹 9010",
    summary: "拆解原生 HTTP 客户端与 WebView 之间 TLS 指纹和 Cookie 隔离导致的反复拦截问题，以及 Android 与 HarmonyOS NEXT 双端复用同一内核的具体实现。",
    date: "2026-12-23",
    category: "工程实践",
    tags: ["Android", "HarmonyOS", "WebView", "Cookie"],
    featured: true,
    readMin: 5,
    body: [
      { type: "p", text: "在做学习通只读提醒工具「差点忘了」时，最棘手的问题不是解析作业接口，而是风控 9010：明明刚刚在应用内 WebView 里手动划完了滑块验证码，退回后台继续同步，下一个请求立刻又被拦。" },
      { type: "h2", text: "一、为什么验证完还是被拦？" },
      { type: "p", text: "抓包和对照日志后，根因集中在三点：" },
      { type: "ul", items: [
        "TLS 指纹（JA3 / ALPN）与 User-Agent 切换：验证页跑在 Chromium / ArkWeb 内核里，同步请求却切回 Java HttpURLConnection 或 HarmonyOS @ohos.net.http，服务端 WAF 立刻识别为跨客户端会话。",
        "WAF 票据未完整带回：人机验证通过后写进 WebView CookieJar 的往往包含 HttpOnly 与子域/父域隔离 Cookie，手动拼接字符串很容易漏字段，甚至在验证前后误清了旧 Cookie。",
        "并发风暴触发限流：登录后一口气并发拉取课程列表、每门课的作业/考试/章节与详情页，几秒内几十个请求直接把刚过验证的会话再次打进风控。"
      ]},
      { type: "h2", text: "二、双端同内核传输方案" },
      { type: "p", text: "解决思路很直接：不要再切客户端。验证页用哪个内核，登录后的只读同步就全程复用同一个内核和 Cookie 管理器。" },
      { type: "code", lang: "java", text: "// Android: MainActivity.java / NativeBridge.java\n// 新增 webViewFetchAsync，把同步请求路由到与 9010 验证页相同的 cxWebView\n// 共用系统 CookieManager，验证前后不再清空 Cookie\ncxWebView.evaluateJavascript(\n  \"fetch(url, { credentials: 'include' }).then(r => r.text())\",\n  callback\n);" },
      { type: "p", text: "在 HarmonyOS NEXT 端，我们在主页面常驻一个 1×1 的隐藏 ArkWeb（bgWebController），通过 setWebTransport() 注入到 ChaoxingService.ets 中，与验证页共享同一份 WebCookieManager，同时移除验证前后的 clearAllCookiesSync()。" },
      { type: "h2", text: "三、配合限速与即时熔断" },
      { type: "ul", items: [
        "聚合接口优先：先查汇总接口，智能同步默认不做批量详情页补查。",
        "随机串行间隔：单请求间隔 1250ms + 0~650ms，课程间 2200ms + 0~900ms。",
        "遇 9010 即时熔断：一旦响应出现验证特征，立刻停止后续队列并打开官方验证页由本人完成，绝不尝试绕过。"
      ]},
      { type: "callout", text: "工程结论：在面对现代 WAF 时，保持「同一内核 + 同一 Cookie 容器 + 人类节奏的串行访问」，比堆砌复杂的自定义 Header 有效得多。" }
    ]
  },
  {
    slug: "zero-flicker-card-morph",
    title: "逐帧消除 90° 卡片展开闪烁：Android 与 HarmonyOS NEXT 渲染排错",
    summary: "点击竖向任务卡片旋转 90° 展开详情页时，为什么会出现首帧瞬移、中途叠亮闪白和掉帧？记录从逐帧录屏分析到双端零闪烁的完整修复过程。",
    date: "2026-12-22",
    category: "交互与设计",
    tags: ["动画性能", "CSS", "ArkUI", "逐帧分析"],
    featured: false,
    readMin: 4,
    body: [
      { type: "p", text: "在双端卡包界面中，点击居中竖卡会平滑旋转 90° 展开为任务详情页。初版在 60fps 录屏逐帧回放时暴露了三个肉眼可见的瑕疵：首帧卡片先闪回原点再跳走、展开 70% 时整块区域突然叠亮发白、鸿蒙端飞行中途轻微掉帧。" },
      { type: "h2", text: "一、首帧瞬移：不要等下一帧 rAF 才设初始变换" },
      { type: "p", text: "如果先把 Hero 浮层插入 DOM 显示出来，再等下一个 requestAnimationFrame 去写入初始 translate3d，浏览器就会在第 0 帧把元素画在 (0, 0)，第 1 帧再瞬移到卡片实际坐标。" },
      { type: "code", lang: "js", text: "// 正确做法：插入浮层前同步计算并写入 Frame-0 的位置与初始透明度\napplyDetailMorphFrame(heroCard, startRect, 0);\ncontrolsEl.style.opacity = '0';\nbottomBarEl.style.opacity = '0';\nrequestAnimationFrame(tick);" },
      { type: "h2", text: "二、叠亮闪白与掉帧：飞行态禁止实时背景模糊" },
      { type: "p", text: "半透明卡片叠加在详情页底层时，如果两者的透明度之和大于 1（例如 0.7 + 0.7），交叠区间就会出现明显的亮度跃升；更糟的是，在 3D 旋转缩放的同时每帧重算 backdrop-filter 或 ArkUI 的 backdropBlur(24)，会让移动 GPU 带宽瞬间吃满。" },
      { type: "ul", items: [
        "互补交叉溶变：严格保证 heroOpacity + landingOpacity === 1，避免交叠区叠亮。",
        "飞行态零模糊：Android 移除 .hero-morph-card 飞行中的 backdrop-filter；HarmonyOS 将落地卡片的 backdropBlur 条件改为 morphPhase === 'open' ? 24 : 0。"
      ]},
      { type: "callout", text: "动效优化最有效的方法不是猜，而是 60fps 录屏后一帧一帧拖进度条——第 0 帧和交接帧往往藏着 90% 的视觉瑕疵。" }
    ]
  },
  {
    slug: "why-174kb-android-apk",
    title: "为什么我把 Android 客户端压到了 174 KB：原生外壳与离线 WebView 权衡",
    summary: "在动辄几十 MB 的移动应用时代，如何用原生 Java 外壳配合零 CDN 离线静态资源，把一个包含提醒、同步、统计与线性马达震动的完整应用控制在 174 KB。",
    date: "2026-12-20",
    category: "移动开发",
    tags: ["Android", "Java", "轻量化", "性能"],
    featured: false,
    readMin: 4,
    body: [
      { type: "p", text: "很多工具类 App 功能并不复杂，打包出来却动辄 40~80 MB，核心原因往往是引入了庞大的跨端引擎、第三方 UI 库和统计 SDK。对一个每天打开十几次看作业截止时间的小工具来说，启动速度和包体轻盈同样重要。" },
      { type: "h2", text: "一、原生外壳只做系统必须做的事" },
      { type: "p", text: "在 Android 端，我用纯原生 Java 编写了极简外壳，不引入 AndroidX 之外的冗余依赖，只直接对接系统能力：" },
      { type: "ul", items: [
        "AlarmManager + JobScheduler：保证后台定时汇总与截止前精确闹钟。",
        "VibrationEffect.Composition：直接调用原生线性马达，提供 5 级触感反馈。",
        "NativeBridge + CookieManager：打通本地存储、文件选择器备份与同内核同步。"
      ]},
      { type: "h2", text: "二、离线本地资产，零外部 CDN" },
      { type: "p", text: "界面层全部采用原生 HTML / CSS / ES6 打包进 assets，不加载任何外部字体、图标库或 JS 框架。即使手机完全断网，冷启动到首屏可交互也只需要一瞬间，最终 v2/v3 签名后的 APK 体积稳定在 174 KB。" }
    ]
  },
  {
    slug: "canvas-screenshot-studio",
    title: "纯前端 Canvas 做应用商店截图工具：零上传、全尺寸本地裁剪",
    summary: "上架应用商店时各平台对截图分辨率、比例和格式要求琐碎。记录用纯静态 HTML5 Canvas 实现本地批量排版与裁剪导出的思路。",
    date: "2026-12-19",
    category: "工程实践",
    tags: ["Canvas", "JavaScript", "纯静态"],
    featured: false,
    readMin: 3,
    body: [
      { type: "p", text: "准备应用商店素材时，经常需要把真机截图转换成严格的 9:16、16:9 或指定像素尺寸，同时不希望把包含个人信息的测试截图上传到在线设计网站。" },
      { type: "h2", text: "本地 Canvas 管线" },
      { type: "p", text: "在 appgallery-screenshot-studio-v2 中，所有图片读取、等比缩放、安全区留白、圆角裁切与 PNG/JPEG 导出全部在浏览器本地 OffscreenCanvas / Canvas 2D 完成，不依赖后端服务，打开 GitHub Pages 就能直接使用，断网也能正常导出。" },
      { type: "code", lang: "js", text: "// 高清导出核心：按目标像素尺寸直接建画布，避免 CSS 缩放导致发虚\ncanvas.width = targetWidth;\ncanvas.height = targetHeight;\nctx.imageSmoothingEnabled = true;\nctx.imageSmoothingQuality = 'high';" }
    ]
  },
  {
    slug: "local-first-no-backend",
    title: "关于「本地优先」：为什么我的工具都不建服务端",
    summary: "从维护成本、隐私边界和离线可用性三个角度，聊聊为什么个人独立工具优先选择纯本机架构加 JSON 导入导出。",
    date: "2026-12-15",
    category: "随笔",
    tags: ["本地优先", "隐私", "独立开发"],
    featured: false,
    readMin: 3,
    body: [
      { type: "p", text: "写个人工具时，很多人第一反应是先买一台云主机、搭套账号注册和数据库同步。但一旦引入服务端，就会同时背上三份隐性债务：服务器续费与运维、用户敏感凭证的托管风险、以及网络波动时的白屏等待。" },
      { type: "h2", text: "把数据还给用户设备" },
      { type: "ul", items: [
        "零隐私托管风险：任务和会话只留在设备沙箱或系统安全资产库（AssetStoreKit）里，开发者自己也看不到。",
        "零运维永不宕机：哪怕几年后不再维护，已经安装在手机上的应用依然能完整离线运行。",
        "可迁移的开放格式：用标准 JSON 导入导出解决换机需求，不把用户锁死在私有云端。"
      ]},
      { type: "p", text: "克制架构复杂度，把精力花在核心交互、动画流畅度和系统级集成上，反而能让个人作品活得更久。" }
    ]
  }
];
