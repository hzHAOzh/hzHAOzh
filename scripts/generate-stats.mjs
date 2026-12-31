#!/usr/bin/env node
/**
 * Renders a self-contained contribution card (no third-party image service).
 *
 *   node scripts/generate-stats.mjs                      # uses GITHUB_TOKEN
 *   node scripts/generate-stats.mjs --from-json data.json # offline / CI replay
 *
 * Outputs profile/stats-light.svg + profile/stats-dark.svg.
 * If the API call fails the script exits 1 without touching existing files,
 * so a broken run can never blank the README.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const arg = (k, d) => {
  const i = argv.indexOf(`--${k}`);
  return i === -1 ? d : argv[i + 1];
};
const LOGIN = arg("user", "hzHAOzh");
const FROM_JSON = arg("from-json", null);
const OUT_DIR = resolve(ROOT, arg("out", "profile"));

const SANS = "Inter, -apple-system, 'PingFang SC', 'Segoe UI', 'Microsoft YaHei', sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

async function load() {
  if (FROM_JSON) return JSON.parse(readFileSync(resolve(ROOT, FROM_JSON), "utf8"));
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is not set (or pass --from-json)");
  const now = new Date();
  const from = `${now.getUTCFullYear()}-01-01T00:00:00Z`;
  const to = now.toISOString();
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!){
    user(login:$login){
      repositories(privacy:PUBLIC){ totalCount }
      followers{ totalCount }
      contributionsCollection(from:$from,to:$to){
        contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount weekday } } }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-stats" },
    body: JSON.stringify({ query, variables: { login: LOGIN, from, to } }),
    signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API error: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  return json;
}

const THEMES = {
  light: {
    bg: "#ffffff", bg2: "#f5f9ff", border: "#dde8f8", grid: "#1d4ed8",
    ink: "#0b2340", body: "#4a5670", faint: "#8392a8", accent: "#2563eb",
    empty: "#e8eef8", panel: "#f7faff",
  },
  dark: {
    bg: "#0b1220", bg2: "#0d1729", border: "#22304c", grid: "#60a5fa",
    ink: "#e9f1ff", body: "#9fb0c9", faint: "#6d7f9c", accent: "#7db3ff",
    empty: "#17223a", panel: "#101a2c",
  },
};

function render(t, data) {
  const cal = data.data.user.contributionsCollection.contributionCalendar;
  const days = cal.weeks.flatMap((w) => w.contributionDays);
  // pad the first week so weekdays line up (weekday: 0=Sunday)
  const firstWeekday = days[0] ? Number(days[0].weekday) : 0;
  const cells = [...Array(firstWeekday).fill(null), ...days];

  const counts = days.map((d) => Number(d.contributionCount));
  const max = Math.max(1, ...counts);
  let longest = 0, run = 0;
  for (const c of counts) { run = c > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  const active = counts.filter((c) => c > 0).length;
  const total = Number(cal.totalContributions);
  const year = days[0] ? days[0].date.slice(0, 4) : String(new Date().getUTCFullYear());

  const W = 1180, gridX = 54, gridY = 150, gapX = 4, gapY = 4;
  const cols = Math.ceil(cells.length / 7);
  // 热力格随列数自适应；年初列数很少，需限制上限，避免格子和卡片被撑到巨大
  const cell = Math.min(22, Math.max(8, Math.floor((W - gridX * 2) / cols) - gapX));
  const level = (c) => (c === 0 ? 0 : c <= max * 0.15 ? 1 : c <= max * 0.35 ? 2 : c <= max * 0.68 ? 3 : 4);
  const op = [0, 0.28, 0.48, 0.72, 1];

  let rects = "";
  cells.forEach((d, i) => {
    const col = Math.floor(i / 7), row = i % 7;
    const x = gridX + col * (cell + gapX), y = gridY + row * (cell + gapY);
    if (!d) { rects += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="3" fill="${t.empty}" opacity=".55"/>`; return; }
    const lv = level(Number(d.contributionCount));
    rects += lv === 0
      ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="3" fill="${t.empty}"/>`
      : `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="3" fill="${t.grid}" opacity="${op[lv]}"><title>${d.date} · ${d.contributionCount} contribution(s)</title></rect>`;
  });

  const H = gridY + 7 * (cell + gapY) + 48;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let labels = "", seen = new Set();
  cal.weeks.forEach((w, i) => {
    const d = w.contributionDays[0];
    if (!d) return;
    const m = Number(d.date.slice(5, 7));
    if (!seen.has(m)) { seen.add(m); labels += `<text x="${(gridX + i * (cell + gapX)).toFixed(1)}" y="${gridY - 12}" font-family="${MONO}" font-size="9" fill="${t.faint}">${months[m - 1]}</text>`; }
  });
  const wd = [["Mon", 1], ["Wed", 3], ["Fri", 5]];
  const weekdayLabels = wd.map(([n, i]) => `<text x="${gridX - 12}" y="${gridY + i * (cell + gapY) + cell - 3}" font-family="${MONO}" font-size="9" fill="${t.faint}" text-anchor="end">${n}</text>`).join("");

  const metrics = [
    [String(total), "contributions", "本年贡献"],
    [String(active), "active days", "活跃天数"],
    [`${longest}d`, "longest streak", "最长连续"],
    [String(data.data.user.repositories.totalCount), "public repos", "公开仓库"],
  ].map(([v, en, zh], i) => {
    const x = 660 + i * 128;
    return `<g><text x="${x}" y="62" font-family="${SANS}" font-size="30" font-weight="700" fill="${t.ink}">${v}</text>
      <text x="${x}" y="82" font-family="${MONO}" font-size="9.5" fill="${t.accent}" letter-spacing=".4">${en}</text>
      <text x="${x}" y="98" font-family="${SANS}" font-size="10" fill="${t.faint}">${zh}</text></g>`;
  }).join("\n    ");

  const emptyNote = total === 0
    ? `<text x="${gridX}" y="${gridY + 96}" font-family="${MONO}" font-size="10.5" fill="${t.faint}">暂无公开贡献记录 · 大部分工作在私有仓库中，从今天开始记录。</text>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="@${LOGIN} ${year} contributions: ${total}">
  <title>@${LOGIN} · ${year} · ${total} contributions</title>
  <defs>
    <linearGradient id="sbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg}"/><stop offset="1" stop-color="${t.bg2}"/></linearGradient>
    <pattern id="sgrid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="${t.border}" stroke-width=".55" opacity=".55"/></pattern>
  </defs>
  <rect width="${W}" height="${H}" rx="16" fill="url(#sbg)"/>
  <rect width="${W}" height="${H}" rx="16" fill="url(#sgrid)"/>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="15.5" fill="none" stroke="${t.border}"/>

  <text x="40" y="52" font-family="${MONO}" font-size="10" fill="${t.faint}" letter-spacing="2">CONTRIBUTIONS · ${year}</text>
  <text x="40" y="86" font-family="${SANS}" font-size="21" font-weight="600" fill="${t.ink}">@${LOGIN}</text>
  <text x="40" y="106" font-family="${MONO}" font-size="10" fill="${t.body}">${total} contributions in ${year}</text>

  ${metrics}

  <g>${weekdayLabels}</g>
  <g>${labels}</g>
  <g>${rects}</g>
  <g transform="translate(${W - 196},${H - 20})">
    <text x="0" y="0" font-family="${MONO}" font-size="9" fill="${t.faint}">less</text>
    <rect x="30" y="-8" width="10" height="10" rx="2.5" fill="${t.empty}"/>
    <rect x="44" y="-8" width="10" height="10" rx="2.5" fill="${t.grid}" opacity=".28"/>
    <rect x="58" y="-8" width="10" height="10" rx="2.5" fill="${t.grid}" opacity=".48"/>
    <rect x="72" y="-8" width="10" height="10" rx="2.5" fill="${t.grid}" opacity=".72"/>
    <rect x="86" y="-8" width="10" height="10" rx="2.5" fill="${t.grid}"/>
    <text x="102" y="0" font-family="${MONO}" font-size="9" fill="${t.faint}">more</text>
  </g>
  ${emptyNote}
</svg>
`;
}

// 已提交卡片里的贡献总数：用来识别“token 看不到私有贡献”导致的降级。
// 贡献数按自然年统计，跨年后会归零，因此只与同一年的卡片比较。
function committedTotal(year) {
  try {
    const svg = readFileSync(resolve(OUT_DIR, "stats-light.svg"), "utf8");
    const m = svg.match(/(\d{4}) contributions: (\d+)/);
    return m && m[1] === year ? Number(m[2]) : 0;
  } catch {
    return 0;
  }
}

try {
  const data = await load();
  if (!data?.data?.user?.contributionsCollection) throw new Error("unexpected payload shape");

  // 仓库默认的 GITHUB_TOKEN 只能看到公开贡献，私有仓库的贡献会被漏掉，
  // 渲染出来的卡片会明显“缩水”。这时宁可跳过，也不要把已经正确的卡片写坏。
  const cal = data.data.user.contributionsCollection.contributionCalendar;
  const next = Number(cal.totalContributions);
  const year = cal.weeks[0]?.contributionDays[0]?.date.slice(0, 4) ?? String(new Date().getUTCFullYear());
  const prev = committedTotal(year);
  if (process.env.STATS_GUARD !== "off" && prev >= 100 && next < prev * 0.5) {
    console.log(
      `[generate-stats] skipped: fetched ${next} contributions but the committed card has ${prev}. ` +
      `This token likely cannot see private contributions — set a STATS_TOKEN secret (read:user) to refresh for real.`
    );
    process.exit(0);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  for (const [key, t] of Object.entries(THEMES)) {
    writeFileSync(resolve(OUT_DIR, `stats-${key}.svg`), render(t, data));
    console.log(`wrote ${OUT_DIR.replace(ROOT + "/", "")}/stats-${key}.svg`);
  }
} catch (err) {
  console.error(`[generate-stats] ${err.message}`);
  process.exit(1);
}
