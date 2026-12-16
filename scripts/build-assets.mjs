#!/usr/bin/env node
/**
 * Builds the hand-tuned SVG artwork for the profile README.
 *   assets/banner-{light,dark}.svg    hero banner, animated agent graph
 *   assets/pipeline-{light,dark}.svg  AI customer-service pipeline strip
 * Both themes share one geometry spec so they can never drift apart.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SANS = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'PingFang SC', monospace";

const THEMES = {
  light: {
    bg: ["#ffffff", "#f4f8ff", "#e8f0ff"],
    grid: "#dce8fb", gridOpacity: 0.85,
    panel: "#ffffff", panelOpacity: 0.72, panelStroke: "#d7e5fa",
    ring: "#c9dcf7",
    edge: "#9dc2f0",
    node: "#ffffff", nodeStroke: "#b6d3f4",
    hub: "#2563eb", hubCore: "#ffffff",
    ink: "#0b2340", body: "#46536b", faint: "#7b8aa3",
    accent: "#2563eb", accentSoft: "#1d4ed8",
    pillBg: "#ffffff", pillStroke: "#d3e3fa", pillInk: "#1e40af",
    glowA: "#bfd8ff", glowB: "#dbeafe",
    spark: "#38bdf8",
  },
  dark: {
    bg: ["#0a0f1a", "#0d1424", "#111b2e"],
    grid: "#1b2740", gridOpacity: 0.9,
    panel: "#0f1a2c", panelOpacity: 0.7, panelStroke: "#243450",
    ring: "#1f3050",
    edge: "#3a5b8f",
    node: "#132038", nodeStroke: "#31527f",
    hub: "#60a5fa", hubCore: "#0b1220",
    ink: "#eaf2ff", body: "#9fb0c9", faint: "#6c7f9c",
    accent: "#7db3ff", accentSoft: "#a8c9ff",
    pillBg: "#101c30", pillStroke: "#26395a", pillInk: "#a8c9ff",
    glowA: "#1b3a6b", glowB: "#132a4d",
    spark: "#7dd3fc",
  },
};

/* ── hero banner ─────────────────────────────────────────────────────────── */
const NODES = [
  { label: "Vue 3", a: -90 },
  { label: "NestJS", a: -38 },
  { label: "RAG", a: 12 },
  { label: "LLM", a: 62 },
  { label: "MCP", a: 132 },
  { label: "SSE", a: 186 },
  { label: "Eval", a: 232 },
];

function banner(t, name) {
  const W = 1180, H = 340;
  const cx = 890, cy = 172, r = 92;
  const pts = NODES.map((n) => ({
    ...n,
    x: +(cx + r * Math.cos((n.a * Math.PI) / 180)).toFixed(1),
    y: +(cy + r * Math.sin((n.a * Math.PI) / 180)).toFixed(1),
  }));

  const edges = pts
    .map(
      (p, i) =>
        `<path class="flow f${i % 3}" d="M${cx} ${cy} L${p.x} ${p.y}" stroke="${t.edge}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`
    )
    .join("\n      ");
  const ring = pts
    .map((p, i) => {
      const q = pts[(i + 1) % pts.length];
      return `<path d="M${p.x} ${p.y} Q${(p.x + q.x) / 2 + (cx - (p.x + q.x) / 2) * 0.12} ${(p.y + q.y) / 2 + (cy - (p.y + q.y) / 2) * 0.12} ${q.x} ${q.y}" stroke="${t.ring}" stroke-width="0.8" fill="none"/>`;
    })
    .join("\n      ");
  const dots = pts
    .map(
      (p, i) => `<g class="pop" style="animation-delay:${(1.1 + i * 0.08).toFixed(2)}s">
        <circle cx="${p.x}" cy="${p.y}" r="14" fill="${t.node}" stroke="${t.nodeStroke}" stroke-width="1"/>
        <circle cx="${p.x}" cy="${p.y}" r="3" fill="${t.accent}"/>
        <text x="${p.x}" y="${p.y + 26}" font-family="${MONO}" font-size="9.5" fill="${t.faint}" text-anchor="middle" letter-spacing="0.4">${p.label}</text>
      </g>`
    )
    .join("\n      ");

  const pills = ["Vue 3", "TypeScript", "NestJS", "LangChain", "Web Components"];
  const pillW = (s) => 26 + s.length * 7.4;
  let px = 56;
  const pillSvg = pills
    .map((p, i) => {
      const w = pillW(p);
      const el = `<g class="rise" style="animation-delay:${(1.25 + i * 0.09).toFixed(2)}s">
        <rect x="${px.toFixed(1)}" y="246" width="${w.toFixed(1)}" height="30" rx="15" fill="${t.pillBg}" stroke="${t.pillStroke}"/>
        <text x="${(px + w / 2).toFixed(1)}" y="265" font-family="${MONO}" font-size="11.5" fill="${t.pillInk}" text-anchor="middle" letter-spacing="0.3">${p}</text>
      </g>`;
      px += w + 9;
      return el;
    })
    .join("\n      ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="张梓豪 Wardell (@hzHAOzh) — Frontend Engineer, AI Agent Applications">
  <title>张梓豪 Wardell · Frontend Engineer / AI Agent Applications</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.bg[0]}"/><stop offset=".55" stop-color="${t.bg[1]}"/><stop offset="1" stop-color="${t.bg[2]}"/>
    </linearGradient>
    <linearGradient id="ink" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${t.ink}"/><stop offset=".62" stop-color="${t.accent}"/><stop offset="1" stop-color="${t.spark}"/>
    </linearGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${t.accent}" stop-opacity=".55"/><stop offset="1" stop-color="${t.spark}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="grid" width="34" height="34" patternUnits="userSpaceOnUse">
      <path d="M34 0H0V34" fill="none" stroke="${t.grid}" stroke-width=".7" opacity="${t.gridOpacity}"/>
    </pattern>
    <filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="52"/></filter>
    <filter id="glow" x="-70%" y="-70%" width="240%" height="240%">
      <feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <style>
    @keyframes rise { from { transform: translateY(12px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
    @keyframes pop  { from { transform: translateY(6px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
    @keyframes flow { from { stroke-dashoffset: 26 } to { stroke-dashoffset: 0 } }
    @keyframes breathe { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
    .rise,.pop { animation: rise .7s cubic-bezier(.22,1,.36,1) both }
    .pop { animation-name: pop }
    .flow { stroke-dasharray: 2 11; animation: flow 1.6s linear infinite }
    .flow.f1 { animation-duration: 2.1s } .flow.f2 { animation-duration: 1.3s }
    .hub { animation: breathe 4.5s ease-in-out infinite }
    @media (prefers-reduced-motion: reduce) { .rise,.pop,.flow,.hub { animation: none } }
  </style>

  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <ellipse cx="150" cy="120" rx="240" ry="150" fill="${t.glowA}" opacity=".55" filter="url(#soft)"/>
  <ellipse cx="980" cy="250" rx="220" ry="140" fill="${t.glowB}" opacity=".5" filter="url(#soft)"/>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${t.panelStroke}" stroke-opacity=".7"/>

  <g>
    <g class="rise" style="animation-delay:.05s">
      <rect x="56" y="46" width="7" height="7" rx="1.6" fill="${t.accent}"/>
      <text x="74" y="54" font-family="${MONO}" font-size="11" fill="${t.faint}" letter-spacing="2.6">FRONTEND ENGINEER · AI AGENT APPLICATIONS</text>
    </g>
    <g class="rise" style="animation-delay:.16s">
      <text x="54" y="140" font-family="${SANS}" font-size="66" font-weight="700" fill="url(#ink)" letter-spacing="-1">张梓豪</text>
      <text x="292" y="140" font-family="${MONO}" font-size="15" fill="${t.faint}" letter-spacing="1.4">WARDELL · @hzHAOzh</text>
    </g>
    <g class="rise" style="animation-delay:.34s">
      <text x="56" y="184" font-family="${SANS}" font-size="17" fill="${t.body}" letter-spacing=".2">用前端工程能力把 AI Agent 落到真实业务里 · 小鹅通 · 2 年经验</text>
    </g>
    <g class="rise" style="animation-delay:.48s">
      <text x="56" y="216" font-family="${MONO}" font-size="12.5" fill="${t.accentSoft}" letter-spacing=".6">RAG · 意图识别 · 多模型路由 · SSE 流式 · MCP 工具调用 · 人工接管</text>
    </g>
    ${pillSvg}
    <rect x="56" y="300" width="196" height="2" rx="1" fill="url(#fade)"/>
  </g>

  <g>
    <rect x="700" y="46" width="420" height="248" rx="22" fill="${t.panel}" fill-opacity="${t.panelOpacity}" stroke="${t.panelStroke}"/>
    <text x="724" y="74" font-family="${MONO}" font-size="9.5" fill="${t.faint}" letter-spacing="2">AGENT RUNTIME</text>
    <circle cx="1090" cy="70" r="3" fill="${t.accent}" class="hub"/>
    ${ring}
    ${edges}
    <circle cx="${cx}" cy="${cy}" r="26" fill="${t.hub}" fill-opacity=".12"/>
    <circle cx="${cx}" cy="${cy}" r="17" fill="${t.hub}" filter="url(#glow)" class="hub"/>
    <circle cx="${cx}" cy="${cy}" r="6" fill="${t.hubCore}"/>
    <text x="${cx}" y="${cy + 40}" font-family="${MONO}" font-size="9.5" fill="${t.accentSoft}" text-anchor="middle" letter-spacing="1">AGENT</text>
    ${dots}
    <text x="1024" y="284" font-family="${MONO}" font-size="9" fill="${t.faint}" letter-spacing="1.4">1 000+ SSE · 300ms</text>
  </g>
</svg>
`;
}

/* ── AI customer-service pipeline strip ──────────────────────────────────── */
const STEPS = [
  ["01", "接入", "企业微信 · 公众号\n小程序 · 视频号"],
  ["02", "理解", "意图识别 · 情绪检测\n敏感问题拦截"],
  ["03", "召回", "RAG 私有向量库\nFAQ / 政策 / PDF"],
  ["04", "生成", "多模型路由\nGLM · DeepSeek"],
  ["05", "流式", "SSE 实时推送\n1 000+ 并发"],
  ["06", "闭环", "转人工 · 满意度\n效果评估回流"],
];

function pipeline(t) {
  const W = 1180, H = 208;
  const gap = 16, padX = 44, top = 62;
  const cw = (W - padX * 2 - gap * (STEPS.length - 1)) / STEPS.length;
  const cards = STEPS.map(([n, title, desc], i) => {
    const x = padX + i * (cw + gap);
    const lines = desc.split("\n");
    const body = lines
      .map((l, j) => `<text x="${(x + 14).toFixed(1)}" y="${top + 62 + j * 14}" font-family="${MONO}" font-size="9.5" fill="${t.faint}">${l}</text>`)
      .join("");
    const arrow = i < STEPS.length - 1
      ? `<path d="M${(x + cw + 3).toFixed(1)} ${top + 34} L${(x + cw + gap - 3).toFixed(1)} ${top + 34}" stroke="${t.edge}" stroke-width="1.2" stroke-dasharray="3 3"/>`
      : "";
    return `<g class="rise" style="animation-delay:${(i * 0.09).toFixed(2)}s">
      <rect x="${(x + 0.5).toFixed(1)}" y="${top + 0.5}" width="${(cw - 1).toFixed(1)}" height="112" rx="14" fill="${t.panel}" fill-opacity="${t.panelOpacity}" stroke="${t.panelStroke}"/>
      <text x="${(x + 14).toFixed(1)}" y="${top + 26}" font-family="${MONO}" font-size="10" fill="${t.accent}" letter-spacing="1.2">${n}</text>
      <text x="${(x + 14).toFixed(1)}" y="${top + 48}" font-family="${SANS}" font-size="14" font-weight="600" fill="${t.ink}">${title}</text>
      ${body}
      <rect x="${(x + 14).toFixed(1)}" y="${top + 98}" width="${(cw - 28).toFixed(1)}" height="2" rx="1" fill="${t.accent}" opacity=".18"/>
    </g>${arrow}`;
  }).join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="AI 智能客服链路：接入 — 理解 — 召回 — 生成 — 流式 — 闭环">
  <title>AI 客服链路 · 从微信生态接入到效果评估的完整闭环</title>
  <defs>
    <linearGradient id="pbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.bg[0]}"/><stop offset="1" stop-color="${t.bg[2]}"/>
    </linearGradient>
    <pattern id="pgrid" width="26" height="26" patternUnits="userSpaceOnUse">
      <path d="M26 0H0V26" fill="none" stroke="${t.grid}" stroke-width=".6" opacity="${t.gridOpacity}"/>
    </pattern>
  </defs>
  <style>@keyframes rise { from { transform: translateY(8px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
  .rise { animation: rise .65s cubic-bezier(.22,1,.36,1) both }
  @media (prefers-reduced-motion: reduce) { .rise { animation: none } }</style>
  <rect width="${W}" height="${H}" rx="18" fill="url(#pbg)"/>
  <rect width="${W}" height="${H}" rx="18" fill="url(#pgrid)"/>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="${t.panelStroke}" stroke-opacity=".8"/>
  <text x="${padX}" y="38" font-family="${MONO}" font-size="10.5" fill="${t.faint}" letter-spacing="2.2">AI CUSTOMER SERVICE · END-TO-END PIPELINE</text>
  <g>${cards}</g>
  <text x="${padX}" y="${H - 18}" font-family="${MONO}" font-size="9.5" fill="${t.faint}" letter-spacing=".8">2 000+ merchants · 100 000+ conversations / day · sub-300ms streaming latency</text>
</svg>
`;
}

for (const [key, t] of Object.entries(THEMES)) {
  mkdirSync(resolve(ROOT, "assets"), { recursive: true });
  writeFileSync(resolve(ROOT, `assets/banner-${key}.svg`), banner(t, key));
  writeFileSync(resolve(ROOT, `assets/pipeline-${key}.svg`), pipeline(t, key));
  console.log(`wrote assets/banner-${key}.svg, assets/pipeline-${key}.svg`);
}
