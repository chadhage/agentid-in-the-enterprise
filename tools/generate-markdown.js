/* Generates Markdown module files + PDF-ready master from content.js.
   Run: node tools/generate-markdown.js   (from the agent-id-academy folder)
   Keeps Markdown and the microsite in perfect sync (single source of truth). */
const fs = require("fs");
const path = require("path");

global.window = {};
require(path.join(__dirname, "..", "assets", "content.js"));
const ACADEMY = global.window.ACADEMY;

const OUT = path.join(__dirname, "..", "content");
fs.mkdirSync(OUT, { recursive: true });

/* ---- minimal, purpose-built HTML -> Markdown ---- */
function decode(s) {
  return s
    .replace(/&ldquo;/g, "\u201c").replace(/&rdquo;/g, "\u201d")
    .replace(/&lsquo;/g, "\u2018").replace(/&rsquo;/g, "\u2019")
    .replace(/&mdash;/g, "\u2014").replace(/&ndash;/g, "\u2013")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
function inline(s) {
  return decode(
    s
      .replace(/<a\s+[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g, "[$2]($1)")
      .replace(/<strong>(.*?)<\/strong>/g, "**$1**")
      .replace(/<em>(.*?)<\/em>/g, "*$1*")
      .replace(/<code>(.*?)<\/code>/g, "`$1`")
      .replace(/<[^>]+>/g, "")
  ).trim();
}
function tableToMd(html) {
  const heads = [...html.matchAll(/<th>(.*?)<\/th>/g)].map((m) => inline(m[1]));
  const rows = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
    .map((r) => [...r[1].matchAll(/<td>(.*?)<\/td>/g)].map((c) => inline(c[1])))
    .filter((cells) => cells.length);
  if (!heads.length) return "";
  let out = "| " + heads.join(" | ") + " |\n";
  out += "| " + heads.map(() => "---").join(" | ") + " |\n";
  rows.forEach((c) => (out += "| " + c.join(" | ") + " |\n"));
  return out + "\n";
}
function htmlToMd(html) {
  if (!html) return "";
  let out = "";
  // tokenize by top-level blocks we care about
  const blockRe =
    /<div class="tbl-wrap">[\s\S]*?<\/table><\/div>|<div class="diagram">[\s\S]*?<\/div>|<pre><code>[\s\S]*?<\/code><\/pre>|<div class="callout [^"]*"><div class="c-title">[\s\S]*?<\/div>[\s\S]*?<\/div>|<div class="code-label">.*?<\/div>|<h3>.*?<\/h3>|<h4>.*?<\/h4>|<p>[\s\S]*?<\/p>|<ul>[\s\S]*?<\/ul>|<ol>[\s\S]*?<\/ol>/g;
  const blocks = html.match(blockRe) || [];
  for (const b of blocks) {
    if (b.startsWith('<div class="tbl-wrap"')) out += tableToMd(b);
    else if (b.startsWith('<div class="diagram"')) {
      const body = decode(b.replace(/^<div class="diagram">/, "").replace(/<\/div>$/, ""));
      out += "```\n" + body + "\n```\n\n";
    } else if (b.startsWith("<pre><code>")) {
      const body = decode(b.replace(/^<pre><code>/, "").replace(/<\/code><\/pre>$/, ""));
      out += "```\n" + body + "\n```\n\n";
    } else if (b.startsWith('<div class="callout')) {
      const title = (b.match(/<div class="c-title">(.*?)<\/div>/) || [, ""])[1];
      let body = b.replace(/<div class="c-title">.*?<\/div>/, "");
      body = body.replace(/^<div class="callout [^"]*">/, "").replace(/<\/div>$/, "");
      out += "> **" + inline(title) + "** — " + inline(body) + "\n\n";
    } else if (b.startsWith('<div class="code-label"')) {
      out += "_" + inline(b) + "_\n\n";
    } else if (b.startsWith("<h3>")) out += "### " + inline(b) + "\n\n";
    else if (b.startsWith("<h4>")) out += "#### " + inline(b) + "\n\n";
    else if (b.startsWith("<p>")) out += inline(b) + "\n\n";
    else if (b.startsWith("<ul>") || b.startsWith("<ol>")) {
      const items = [...b.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => "- " + inline(m[1]));
      out += items.join("\n") + "\n\n";
    }
  }
  return out;
}

function moduleMd(m) {
  let md = `# Module ${m.number} — ${m.title}\n\n`;
  md += `> **Track:** ${m.track} · **Duration:** ${m.duration} · **Audience:** ${m.audience}\n\n`;
  md += `_${m.tagline}_\n\n---\n\n`;

  md += `## What You Will Gain\n\n`;
  m.gain.forEach((g) => (md += `- ${inline(g)}\n`));
  md += `\n---\n\n`;

  md += `## L200 · Executive Summary\n\n` + htmlToMd(m.execSummary) + `---\n\n`;
  md += `## L400 · SME Deep Dive\n\n` + htmlToMd(m.deepDive) + `---\n\n`;

  md += `## Proof of Coverage — Recap\n\n`;
  m.recap.forEach((r, i) => (md += `${i + 1}. ${inline(r)}\n`));
  md += `\n---\n\n`;

  md += `## Knowledge Check\n\n`;
  m.quiz.forEach((q, i) => {
    md += `**Q${i + 1}. ${q.q}**\n\n`;
    q.options.forEach((o, j) => {
      const letter = String.fromCharCode(65 + j);
      md += `- ${letter}. ${o}\n`;
    });
    md += `\n`;
  });
  md += `<details><summary>Answer key</summary>\n\n`;
  m.quiz.forEach((q, i) => {
    md += `- **Q${i + 1}:** ${String.fromCharCode(65 + q.answer)} — ${q.explanation}\n`;
  });
  md += `\n</details>\n`;
  return md;
}

// per-module files
ACADEMY.modules.forEach((m) => {
  const file = path.join(OUT, `${m.number}-${slug(m.title)}.md`);
  fs.writeFileSync(file, moduleMd(m), "utf8");
  console.log("wrote", path.basename(file));
});

// combined master (PDF-ready)
let master = `# ${ACADEMY.meta.title}\n\n_${ACADEMY.meta.lede}_\n\n`;
master += `## Curriculum\n\n| # | Module | Track | Duration |\n| --- | --- | --- | --- |\n`;
ACADEMY.modules.forEach((m) => (master += `| ${m.number} | ${m.title} | ${m.track} | ${m.duration} |\n`));
master += `\n---\n\n`;
ACADEMY.modules.forEach((m) => (master += moduleMd(m) + `\n\n<div style="page-break-after: always;"></div>\n\n`));
fs.writeFileSync(path.join(OUT, "00-complete-program.md"), master, "utf8");
console.log("wrote 00-complete-program.md");

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 48);
}
