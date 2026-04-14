import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const cwd = path.dirname(__filename);
const reportsDir = path.join(cwd, 'reports');

const reportsMeta = [
  {
    slug: 'ai2c-0414',
    file: 'AI2C调研0414.md',
    title: 'AI2C 调研 0414',
    dateRange: '2026.03.20 - 2026.04.14',
    cardIndex: 'Week 04',
  },
  {
    slug: 'ai2c-0401',
    file: 'AI2C调研0401.md',
    title: 'AI2C 调研 0401',
    dateRange: '2026.03.17 - 2026.04.01',
    cardIndex: 'Week 03',
  },
  {
    slug: 'ai2c-0317',
    file: 'AI2C调研 0317.md',
    title: 'AI2C 调研 0317',
    dateRange: '2026.03.03 - 2026.03.17',
    cardIndex: 'Week 02',
  },
  {
    slug: 'ai2c-0304',
    file: '国内外AI2C调研 0304.md',
    title: '国内外 AI2C 调研 0304',
    dateRange: '2026.03.01 - 2026.03.04',
    cardIndex: 'Week 01',
  },
];

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inline(text) {
  return escapeHtml(text)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2" loading="lazy">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function parseTable(lines, start) {
  if (start + 1 >= lines.length) return null;
  const header = lines[start];
  const divider = lines[start + 1];
  if (!header.includes('|') || !/^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(divider)) {
    return null;
  }
  const headers = header.split('|').map((s) => s.trim()).filter(Boolean);
  let i = start + 2;
  const rows = [];
  while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
    rows.push(lines[i].split('|').map((s) => s.trim()).filter(Boolean));
    i += 1;
  }
  return {
    html:
      '<div class="table-wrap"><table><thead><tr>' +
      headers.map((h) => '<th>' + inline(h) + '</th>').join('') +
      '</tr></thead><tbody>' +
      rows
        .map(
          (row) =>
            '<tr>' + row.map((cell) => '<td>' + inline(cell) + '</td>').join('') + '</tr>'
        )
        .join('') +
      '</tbody></table></div>',
    next: i,
  };
}

function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r/g, '').split('\n');
  const parts = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed || trimmed === ':::') {
      i += 1;
      continue;
    }

    const table = parseTable(lines, i);
    if (table) {
      parts.push(table.html);
      i = table.next;
      continue;
    }

    if (/^####\s+/.test(trimmed)) {
      parts.push('<h4>' + inline(trimmed.replace(/^####\s+/, '')) + '</h4>');
      i += 1;
      continue;
    }

    if (/^###\s+/.test(trimmed)) {
      parts.push('<h3>' + inline(trimmed.replace(/^###\s+/, '')) + '</h3>');
      i += 1;
      continue;
    }

    if (/^##\s+/.test(trimmed)) {
      parts.push('<h2>' + inline(trimmed.replace(/^##\s+/, '')) + '</h2>');
      i += 1;
      continue;
    }

    if (/^#\s+/.test(trimmed)) {
      parts.push('<h1>' + inline(trimmed.replace(/^#\s+/, '')) + '</h1>');
      i += 1;
      continue;
    }

    if (/^!\[.*\]\(.+\)$/.test(trimmed)) {
      parts.push('<p class="image-block">' + inline(trimmed) + '</p>');
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      parts.push('<ul>' + items.map((item) => '<li>' + inline(item) + '</li>').join('') + '</ul>');
      continue;
    }

    if (/^\d+[、.]\s*/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+[、.]\s*/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[、.]\s*/, ''));
        i += 1;
      }
      parts.push('<ol>' + items.map((item) => '<li>' + inline(item) + '</li>').join('') + '</ol>');
      continue;
    }

    const paragraph = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        current === ':::' ||
        /^(#|##|###|####)\s+/.test(current) ||
        /^[-*]\s+/.test(current) ||
        /^\d+[、.]\s*/.test(current) ||
        /^!\[.*\]\(.+\)$/.test(current) ||
        parseTable(lines, i)
      ) {
        break;
      }
      paragraph.push(inline(current));
      i += 1;
    }
    parts.push('<p>' + paragraph.join('<br>') + '</p>');
  }

  return parts.join('\n');
}

function stripMd(text) {
  return text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/[`#>*|]/g, '')
    .replace(/\*\*/g, '')
    .replace(/:::/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSummary(markdown) {
  const match = markdown.match(/#{1,2}\s*[^\n]*总结[\s\S]*?:::\n([\s\S]*?)\n:::/);
  return match ? match[1].trim() : '';
}

function extractSection(markdown, patterns) {
  const lines = markdown.replace(/\r/g, '').split('\n');
  let start = -1;
  for (let idx = 0; idx < lines.length; idx += 1) {
    if (patterns.some((p) => p.test(lines[idx]))) {
      start = idx + 1;
      break;
    }
  }
  if (start === -1) return '';
  let end = lines.length;
  for (let idx = start; idx < lines.length; idx += 1) {
    if (/^#{1,2}(?!#)\s*/.test(lines[idx]) && idx > start) {
      end = idx;
      break;
    }
  }
  return lines.slice(start, end).join('\n').trim();
}

function extractHighlights(summary) {
  const lines = summary.split('\n').map((s) => s.trim()).filter(Boolean);
  const picks = lines.filter((line) => line.includes('**')).map(stripMd);
  if (picks.length >= 3) return picks.slice(0, 3);
  return lines.slice(0, 3).map(stripMd);
}

function buildReport(meta) {
  const raw = fs.readFileSync(path.join(reportsDir, meta.file), 'utf8');
  const summary = extractSummary(raw);
  const overseasMd = extractSection(raw, [/^#{1,2}\s*.*海外/, /^#{1,2}\s*.*国外/]);
  const domesticMd = extractSection(raw, [
    /^#{1,2}\s*.*AI在国内/,
    /^#{1,2}\s*.*国内AI2C/,
    /^#{1,2}\s*.*国内AI/,
    /^#{1,2}\s*.*国内的应用/,
    /^#{1,2}\s*.*国内动态/,
    /^#{1,2}\s*.*国内进展/,
  ]);
  return {
    ...meta,
    lede: stripMd(summary).slice(0, 110) + '...',
    highlights: extractHighlights(summary),
    overseasHtml: markdownToHtml(overseasMd),
    domesticHtml: markdownToHtml(domesticMd),
    chars: raw.length,
  };
}

const reports = reportsMeta.map(buildReport);
const serialized = JSON.stringify(reports).replace(/</g, '\\u003c');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AI2C 周报</title>
    <style>
      :root {
        --bg: #f5efe7;
        --bg-deep: #ece2d3;
        --panel: rgba(255, 251, 245, 0.86);
        --text: #1f2531;
        --muted: #626a79;
        --line: rgba(31, 37, 49, 0.1);
        --accent: #d95d39;
        --accent-soft: rgba(217, 93, 57, 0.12);
        --shadow: 0 24px 70px rgba(80, 55, 27, 0.12);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        color: var(--text);
        font-family: "Avenir Next", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        background:
          radial-gradient(circle at top left, rgba(217, 93, 57, 0.16), transparent 26%),
          radial-gradient(circle at top right, rgba(42, 109, 255, 0.08), transparent 24%),
          linear-gradient(180deg, #faf6ef 0%, var(--bg) 48%, var(--bg-deep) 100%);
      }
      body::before {
        content: "";
        position: fixed;
        inset: 0;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 255, 255, 0.08) 1px, transparent 1px);
        background-size: 34px 34px;
        mask-image: linear-gradient(180deg, rgba(0,0,0,.5), transparent 92%);
      }
      .shell { width: min(1180px, calc(100vw - 28px)); margin: 20px auto 56px; }
      .panel {
        border: 1px solid rgba(255,255,255,.6);
        border-radius: 32px;
        background: var(--panel);
        backdrop-filter: blur(20px);
        box-shadow: var(--shadow);
      }
      .hero { padding: 30px; position: relative; overflow: hidden; }
      .hero::after {
        content: "";
        position: absolute;
        width: 340px; height: 340px; top: -120px; right: -110px;
        background: radial-gradient(circle, rgba(217,93,57,.2), transparent 70%);
      }
      .eyebrow {
        display: inline-flex; align-items: center; gap: 10px; padding: 8px 14px;
        border-radius: 999px; background: var(--accent-soft); color: #a94428;
        font-size: 13px; font-weight: 700; letter-spacing: .03em;
      }
      .hero-grid { display: grid; grid-template-columns: minmax(0,1.2fr) minmax(300px,.8fr); gap: 20px; align-items: end; }
      .hero h1 {
        margin: 16px 0 12px; max-width: 760px;
        font-family: "Iowan Old Style", "Source Han Serif SC", "Songti SC", "Noto Serif SC", serif;
        font-size: clamp(38px, 5.2vw, 66px); line-height: .98; letter-spacing: -.05em;
      }
      .hero p { margin: 0; color: var(--muted); font-size: 17px; line-height: 1.8; max-width: 720px; }
      .hero-stat-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 12px; }
      .stat { padding: 18px; border-radius: 20px; background: rgba(255,255,255,.68); border: 1px solid rgba(255,255,255,.7); }
      .stat .label { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
      .stat .value { margin-top: 10px; font-size: 28px; font-weight: 800; }
      .view { margin-top: 22px; padding: 24px; }
      .view[hidden] { display: none; }
      .section-head, .detail-topbar { display:flex; justify-content:space-between; gap:16px; align-items:flex-start; }
      .section-head h2, .detail-topbar h2 { margin:0; font-size: 30px; line-height:1.08; }
      .section-head p, .detail-topbar p { margin:0; color: var(--muted); line-height:1.7; }
      .card-grid { display:grid; gap:14px; margin-top: 18px; }
      .report-card {
        display:block; width:100%; padding:22px; text-align:left; color:inherit; cursor:pointer;
        border:1px solid var(--line); border-radius: 28px;
        background: linear-gradient(135deg, rgba(255,255,255,.96), rgba(255,248,242,.84));
        transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
      }
      .report-card:hover { transform: translateY(-2px); border-color: rgba(217,93,57,.26); box-shadow: 0 18px 50px rgba(80,55,27,.12); }
      .card-meta { display:flex; justify-content:space-between; gap:16px; align-items:flex-start; }
      .card-date { color: var(--muted); font-size: 14px; margin-top: 8px; }
      .card-index { min-width: 74px; padding: 8px 12px; border-radius: 999px; background: rgba(31,37,49,.06); color: var(--muted); text-align:center; font-size:12px; font-weight:700; }
      .report-card h3 { margin:0; font-size: 24px; line-height:1.1; }
      .lede { margin:16px 0 0; line-height:1.75; }
      .highlights { margin:16px 0 0; padding:0; list-style:none; display:grid; gap:10px; }
      .highlights li { position:relative; padding-left:18px; line-height:1.7; }
      .highlights li::before { content:""; position:absolute; left:0; top:10px; width:8px; height:8px; border-radius:999px; background: var(--accent); }
      .back-button, .nav-button { border:none; border-radius: 999px; background: rgba(31,37,49,.08); color: var(--text); padding: 12px 16px; font:inherit; cursor:pointer; }
      .back-button:hover, .nav-button:hover { background: rgba(31,37,49,.12); }
      .detail-grid { display:grid; gap:16px; margin-top: 24px; }
      .detail-card { padding:22px; border:1px solid var(--line); border-radius: 24px; background: rgba(255,255,255,.68); }
      .detail-card > h3 { margin:0 0 16px; font-size:15px; letter-spacing:.1em; text-transform:uppercase; color: var(--muted); }
      .article-body { color: #2d3441; line-height: 1.92; font-size: 16px; }
      .article-body h1 { display:none; }
      .article-body h2 {
        margin: 8px 0 18px; padding-bottom: 12px; border-bottom: 1px solid rgba(31,37,49,.08);
        font-family: "Iowan Old Style", "Source Han Serif SC", "Songti SC", serif;
        font-size: 32px; line-height: 1.08;
      }
      .article-body h3 {
        margin: 26px 0 12px; font-size: 24px; line-height: 1.18;
        font-family: "Iowan Old Style", "Source Han Serif SC", "Songti SC", serif;
      }
      .article-body h4 { margin: 22px 0 10px; font-size: 18px; line-height: 1.3; }
      .article-body p { margin: 0 0 16px; }
      .article-body ul, .article-body ol { margin: 0 0 18px 0; padding-left: 22px; }
      .article-body li { margin-bottom: 8px; }
      .article-body strong { color: #171d26; }
      .article-body code { padding: 2px 6px; border-radius: 6px; background: rgba(31,37,49,.08); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .92em; }
      .article-body a { color: #a94428; text-decoration: none; border-bottom: 1px solid rgba(169,68,40,.25); }
      .article-body img { width: 100%; max-width: 760px; display:block; border-radius: 18px; margin: 8px auto 20px; box-shadow: 0 14px 40px rgba(0,0,0,.08); }
      .image-block { margin: 8px 0 18px; }
      .table-wrap { overflow-x: auto; margin: 12px 0 22px; }
      .article-body table { width: 100%; border-collapse: collapse; min-width: 560px; }
      .article-body th, .article-body td { padding: 12px 14px; border: 1px solid rgba(31,37,49,.08); text-align: left; vertical-align: top; }
      .article-body th { background: rgba(31,37,49,.05); }
      .detail-footer { display:flex; justify-content:space-between; gap:16px; align-items:center; margin-top: 8px; }
      .detail-footer p { margin:0; color: var(--muted); }
      @media (max-width: 900px) { .hero-grid { grid-template-columns: 1fr; } }
      @media (max-width: 680px) {
        .shell { width: min(100vw - 16px, 100%); margin-top: 8px; }
        .panel, .hero, .view { border-radius: 24px; }
        .hero, .view { padding: 18px; }
        .section-head, .detail-topbar, .detail-footer { flex-direction: column; align-items: flex-start; }
        .hero-stat-grid { grid-template-columns: 1fr 1fr; }
        .report-card { padding: 18px; }
        .article-body { font-size: 15px; }
        .article-body h2 { font-size: 28px; }
        .article-body h3 { font-size: 22px; }
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <section class="panel hero">
        <div class="hero-grid">
          <div>
            <div class="eyebrow">AI2C Weekly Reports</div>
            <h1>从 2026 年 3 月 1 日开始，按周追踪 AI 在消费者侧的真实变化</h1>
            <p>首页展示每周周报卡片，卡片里保留标题、时间范围和 highlights。点击后进入完整长文详情页，正文篇幅直接对齐你现有的 AI2C 调研文档，而不再只是摘要预览。</p>
          </div>
          <div class="hero-stat-grid">
            <div class="stat"><div class="label">收录周报</div><div class="value" id="report-count">0</div></div>
            <div class="stat"><div class="label">起始日期</div><div class="value">03.01</div></div>
            <div class="stat"><div class="label">篇幅要求</div><div class="value">3000+</div></div>
            <div class="stat"><div class="label">当前模式</div><div class="value">长文</div></div>
          </div>
        </div>
      </section>

      <section class="panel view" id="home-view">
        <div class="section-head">
          <div>
            <h2>周报列表</h2>
            <p>点击卡片后进入完整周报详情页。正文保留长文结构，适合继续扩展成每周自动生成的正式应用。</p>
          </div>
        </div>
        <div class="card-grid" id="card-grid"></div>
      </section>

      <section class="panel view" id="detail-view" hidden>
        <div class="detail-topbar">
          <div>
            <div class="eyebrow">Weekly Detail</div>
            <h2 id="detail-title"></h2>
            <p id="detail-date"></p>
          </div>
          <button class="back-button" id="back-button" type="button">返回首页</button>
        </div>

        <div class="detail-grid">
          <article class="detail-card">
            <h3>Highlights</h3>
            <ul class="highlights" id="detail-highlights"></ul>
          </article>

          <article class="detail-card">
            <h3>国外动态</h3>
            <div class="article-body" id="detail-overseas"></div>
          </article>

          <article class="detail-card">
            <h3>国内动态</h3>
            <div class="article-body" id="detail-domestic"></div>
          </article>

          <div class="detail-footer">
            <p id="detail-note"></p>
            <button class="nav-button" id="latest-button" type="button">查看最新一篇</button>
          </div>
        </div>
      </section>
    </main>

    <script>
      const reports = ${serialized};
      const homeView = document.getElementById('home-view');
      const detailView = document.getElementById('detail-view');
      const cardGrid = document.getElementById('card-grid');
      const reportCount = document.getElementById('report-count');
      const detailTitle = document.getElementById('detail-title');
      const detailDate = document.getElementById('detail-date');
      const detailHighlights = document.getElementById('detail-highlights');
      const detailOverseas = document.getElementById('detail-overseas');
      const detailDomestic = document.getElementById('detail-domestic');
      const detailNote = document.getElementById('detail-note');
      const backButton = document.getElementById('back-button');
      const latestButton = document.getElementById('latest-button');

      reportCount.textContent = reports.length;

      function renderHome() {
        cardGrid.innerHTML = reports.map(function (report) {
          return '<button class="report-card" type="button" data-slug="' + report.slug + '">' +
            '<div class="card-meta">' +
              '<div>' +
                '<h3>' + report.title + '</h3>' +
                '<div class="card-date">' + report.dateRange + ' · ' + report.chars + ' 字</div>' +
              '</div>' +
              '<span class="card-index">' + report.cardIndex + '</span>' +
            '</div>' +
            '<p class="lede">' + report.lede + '</p>' +
            '<ul class="highlights">' + report.highlights.map(function (item) { return '<li>' + item + '</li>'; }).join('') + '</ul>' +
          '</button>';
        }).join('');
      }

      function getReportBySlug(slug) {
        return reports.find(function (report) { return report.slug === slug; }) || reports[0];
      }

      function renderDetail(report) {
        detailTitle.textContent = report.title;
        detailDate.textContent = report.dateRange + ' · 正文约 ' + report.chars + ' 字';
        detailHighlights.innerHTML = report.highlights.map(function (item) { return '<li>' + item + '</li>'; }).join('');
        detailOverseas.innerHTML = report.overseasHtml;
        detailDomestic.innerHTML = report.domesticHtml;
        detailNote.textContent = '当前为完整长文模式，后续每周新增周报后可直接自动进入首页列表。';
      }

      function showHome() {
        homeView.hidden = false;
        detailView.hidden = true;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      function showDetail(slug) {
        const report = getReportBySlug(slug);
        renderDetail(report);
        homeView.hidden = true;
        detailView.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      function route() {
        const hash = window.location.hash || '#/';
        const match = hash.match(/^#\\\/report\\\/(.+)$/);
        if (!match) {
          showHome();
          return;
        }
        showDetail(match[1]);
      }

      renderHome();
      route();
      window.addEventListener('hashchange', route);
      cardGrid.addEventListener('click', function (event) {
        const card = event.target.closest('.report-card');
        if (!card) return;
        window.location.hash = '#/report/' + card.dataset.slug;
      });
      backButton.addEventListener('click', function () { window.location.hash = '#/'; });
      latestButton.addEventListener('click', function () { window.location.hash = '#/report/' + reports[0].slug; });
    </script>
  </body>
</html>`;

fs.writeFileSync(path.join(cwd, 'index.html'), html);
console.log('Built index.html with', reports.length, 'reports');
for (const report of reports) {
  console.log(report.title, report.chars);
}
