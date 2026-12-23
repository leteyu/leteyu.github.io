/* ==========================================================================
   leteyu — Technical Essays Data
   ========================================================================== */
window.BLOG_POSTS = [
  {
    slug: "local-llm-gateway-llama-cpp",
    title: "Serving Qwen3.5-4B (GGUF) with llama.cpp (CUDA) & a FastAPI SSE Gateway",
    summary: "How I containerized a local CUDA-accelerated llama.cpp inference server (:8010) and built a FastAPI gateway exposing unified auth, routing, /metrics, and OpenAI-compatible SSE streaming.",
    date: "2026-12-23",
    category: "LLM Serving",
    tags: ["llama.cpp", "CUDA", "GGUF", "FastAPI", "SSE"],
    featured: true,
    readMin: 6,
    body: [
      { type: "p", text: "To serve teachers, students, and administrators across Web, API, and mobile clients without relying on external cloud APIs, I built a self-hosted AI application platform around a quantized Qwen3.5-4B (GGUF) model running on local NVIDIA GPUs." },
      { type: "h2", text: "1. Containerized Inference Layer (:8010)" },
      { type: "p", text: "The inference engine runs llama.cpp with CUDA acceleration inside a dedicated Docker container. Key parameters were tuned against actual GPU VRAM ceilings under multi-user concurrency:" },
      { type: "ul", items: [
        "Context window & KV-cache sizing: Balanced context length against batch/slot concurrency so parallel requests stay within VRAM without OOM kills.",
        "Sampling & OpenAI compatibility: Exposed standard /v1/chat/completions endpoints alongside Prometheus-ready /metrics for token throughput and slot utilization.",
        "Network isolation: Bound inference (:8010) to an internal Docker network so external clients only ever touch the FastAPI gateway."
      ]},
      { type: "h2", text: "2. Unified FastAPI Streaming Gateway" },
      { type: "p", text: "Rather than letting Web and mobile clients call the model server directly, FastAPI sits in front as a lightweight API gateway handling authentication, request routing, and async Server-Sent Events (SSE) proxying." },
      { type: "code", lang: "python", text: "@app.post(\"/v1/chat/completions\")\nasync def proxy_chat(req: Request, user=Depends(verify_token)):\n    payload = await req.json()\n    if payload.get(\"stream\"):\n        return StreamingResponse(\n            stream_from_llama(payload), media_type=\"text/event-stream\"\n        )\n    return await forward_json(LLAMA_URL, payload)" },
      { type: "h2", text: "3. Why Decouple the Gateway Early" },
      { type: "p", text: "Keeping auth, rate control, and OpenAI-format normalization inside FastAPI allows swapping underlying GGUF weights or scaling inference containers without changing a single line in Web or mobile clients." },
      { type: "callout", text: "Key takeaway: Treat llama.cpp strictly as a stateless compute backend on an internal Docker network, and let FastAPI own auth, SSE streaming, and business routing." }
    ]
  },
  {
    slug: "decoupled-skill-runner",
    title: "Decoupling LLM Inference from Business Logic with a Skill Runner Container",
    summary: "Separating Skill Runner (:8020) from llama.cpp (:8010) to ship academic data analysis and automated Word/HTML report generation without bloating the inference container.",
    date: "2026-12-21",
    category: "AI Systems",
    tags: ["FastAPI", "Agent", "Skill Runner", "Docker"],
    featured: false,
    readMin: 5,
    body: [
      { type: "p", text: "Packing document generation, data analysis libraries, and prompt pipelines into the same container as CUDA inference creates fragile deployments and slow rebuilds. Splitting business execution into a standalone Skill Runner (:8020) solved both." },
      { type: "h2", text: "1. Service Boundary (:8010 vs :8020)" },
      { type: "ul", items: [
        "Inference Container (:8010): Only runs llama.cpp (CUDA) and GGUF weights. Rarely restarts; GPU memory remains predictable.",
        "Skill Runner Container (:8020): Hosts Python business skills—chat assistant workflows, academic data analysis skills, and automated Word / HTML report generators.",
        "Gateway Coordination: FastAPI routes pure chat completions to :8010 and dispatches structured tool/report tasks to :8020, which calls :8010 over the internal bridge when reasoning is needed."
      ]},
      { type: "h2", text: "2. Production Scenarios Delivered" },
      { type: "p", text: "This separation enabled rapid iteration on domain skills—including student performance analytics and automated Word/HTML report export—while keeping GPU inference uptime untouched during business deployments." },
      { type: "callout", text: "Architecture principle: GPU inference containers should be boring and immutable; fast-changing Agent/Skill business code belongs in its own lightweight container." }
    ]
  },
  {
    slug: "four-layer-llm-observability",
    title: "Four-Layer Observability for Local LLM Services: Prometheus, Grafana & Exporters",
    summary: "Orchestrating Node, cAdvisor, NVIDIA GPU, and Blackbox Exporters with Docker Compose, declarative Grafana Provisioning, SMTP alerts, and one-click diagnostics (diagnose.sh).",
    date: "2026-12-19",
    category: "Observability",
    tags: ["Prometheus", "Grafana", "Docker Compose", "NVIDIA GPU"],
    featured: false,
    readMin: 5,
    body: [
      { type: "p", text: "When a local LLM slows down under concurrent load, guessing whether the bottleneck is host CPU, container memory limits, GPU VRAM saturation, or an unreachable gateway wastes time. I built a four-layer telemetry stack orchestrated entirely via Docker Compose." },
      { type: "h2", text: "1. Four-Layer Metric Collection" },
      { type: "ul", items: [
        "Host Layer (Node Exporter): Linux CPU load, memory pressure, disk I/O, and network saturation.",
        "Container Layer (cAdvisor): Per-container CPU, RAM, and restart counts across FastAPI, llama.cpp (:8010), and Skill Runner (:8020).",
        "Accelerator Layer (NVIDIA GPU Exporter): GPU utilization, VRAM consumption, temperature, and power draw during GGUF inference.",
        "Probe Layer (Blackbox Exporter + /metrics): Endpoint availability, HTTP latency, and llama.cpp inference throughput."
      ]},
      { type: "h2", text: "2. Declarative Provisioning & Operational Loop" },
      { type: "p", text: "Dashboards and datasources are generated and imported via scripts using Grafana Provisioning—eliminating manual UI setup on fresh hosts. Prometheus alert rules trigger SMTP email notifications on VRAM spikes or service probes failing, backed by a one-click shell inspection script (diagnose.sh)." },
      { type: "code", lang: "bash", text: "# diagnose.sh — quick health snapshot across containers, GPU & endpoints\ndocker compose ps\nnvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total --format=csv\ncurl -sf http://localhost:8010/health && curl -sf http://localhost:8020/health" },
      { type: "callout", text: "Ops takeaway: Observability only pays off when dashboards are reproducible via Provisioning and alerts pair directly with fast diagnostic scripts." }
    ]
  },
  {
    slug: "same-kernel-webview-9010",
    title: "Same-Kernel WebView Sync: Ending Repeated 9010 Blocks on Android & HarmonyOS",
    summary: "Why switching between native HTTP clients and WebView invalidates WAF sessions after verification, and how routing sync through a single Chromium/ArkWeb kernel fixed it.",
    date: "2026-12-23",
    category: "Mobile",
    tags: ["Android", "HarmonyOS", "WebView", "Networking"],
    featured: false,
    readMin: 5,
    body: [
      { type: "p", text: "While building Chadianwangle (Android v5.0.5 Java + offline WebView, 174 KB; HarmonyOS NEXT v3.4.5 ArkTS), sync requests initially hit WAF 9010 blocks right after manual verification and later failed on non-WebView login paths." },
      { type: "h2", text: "1. Root Cause & Same-Kernel Fix" },
      { type: "p", text: "Verification ran inside Chromium/ArkWeb while sync switched back to native HTTP clients, changing the TLS fingerprint and dropping HttpOnly WAF cookies. Routing post-login sync through webViewFetchAsync on Android and a persistent 1×1 hidden ArkWeb on HarmonyOS unified both the TLS stack and cookie container." },
      { type: "h2", text: "2. Production Hardening (v5.0.5 / v3.4.5)" },
      { type: "ul", items: [
        "Bridge contract parity: Standardized both body and bodyText fields in MainActivity.completeBgFetch so WebView responses never silently deserialize as empty strings.",
        "Non-destructive cookie seeding: QR, password, and SMS logins sync auth cookies into WebView CookieManager without wiping live WAF cookies (acw_tc / acw_sc__v2), and HarmonyOS isolates host-scoped cookies (JSESSIONID / route) per subdomain.",
        "Main-frame error gating: HarmonyOS onHttpErrorReceive checks isMainFrame() so missing subresources (404 favicons/images) never poison the main API status, while POST_PREP guards against cross-origin redirects."
      ]},
      { type: "h2", text: "3. Anti-Storm Pacing" },
      { type: "p", text: "Pairing the same-kernel transport with aggregate-first queries, jittered serial delays (1.25–2.2s), and an immediate 9010 circuit-breaker eliminated repeated verification loops without bypassing any security check." }
    ]
  },
  {
    slug: "zero-flicker-card-morph",
    title: "Frame-by-Frame: Eliminating 90° Card Expansion Flicker",
    summary: "Fixing frame-0 jumps, translucent double-brightening, and GPU blur drops during a 90° card-to-detail transition across Android WebView and HarmonyOS ArkUI.",
    date: "2026-12-14",
    category: "Craft",
    tags: ["Animation", "Performance", "ArkUI", "CSS"],
    featured: false,
    readMin: 4,
    body: [
      { type: "p", text: "Scrubbing 60fps recordings of a 90° card expansion revealed three visual defects: a frame-0 jump from origin, a white luminance spike during handoff, and mid-flight frame drops caused by live backdrop blur." },
      { type: "h2", text: "Key Fixes" },
      { type: "ul", items: [
        "Synchronous Frame-0 positioning before first paint instead of deferring to the next requestAnimationFrame.",
        "Complementary cross-dissolve enforcing heroOpacity + landingOpacity === 1 across the transition.",
        "Removing live backdrop-filter / backdropBlur(24) during 3D flight and enabling blur only in the settled open state."
      ]}
    ]
  }
];
