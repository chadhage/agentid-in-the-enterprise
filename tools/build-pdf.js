/* Builds a print-ready, self-contained HTML of the full program from content.js,
   then (optionally) renders it to PDF via Puppeteer if it is installed.

   Usage (from the agent-id-academy folder):
     node tools/build-pdf.js

   Always produces: content/00-complete-program.html  (open it, Ctrl+P -> Save as PDF)
   If Puppeteer is installed, also produces: content/00-complete-program.pdf
     npm install puppeteer        # optional, enables automated PDF
*/
const fs = require("fs");
const path = require("path");

global.window = {};
require(path.join(__dirname, "..", "assets", "content.js"));
const ACADEMY = global.window.ACADEMY;
const OUT = path.join(__dirname, "..", "content");
fs.mkdirSync(OUT, { recursive: true });

const PRINT_CSS = `
  :root{--ink:#1a1a1a;--muted:#555;--line:#ccc;--accent:#b11f4b;--soft:#faf4f0;--code:#f4f4f4;}
  *{box-sizing:border-box;}
  body{font-family:"Segoe UI",Calibri,Arial,sans-serif;color:var(--ink);line-height:1.55;font-size:11.5pt;margin:0;}
  .cover{min-height:60vh;padding:60px 0 40px;border-bottom:3px solid var(--accent);}
  .cover h1{font-size:30pt;margin:0 0 8px;letter-spacing:-0.5px;}
  .cover .lede{color:var(--muted);font-size:13pt;max-width:680px;}
  .eyebrow{color:var(--accent);font-weight:800;letter-spacing:1.5px;text-transform:uppercase;font-size:9.5pt;}
  .wrap{max-width:760px;margin:0 auto;padding:0 24px;}
  h1.m{font-size:22pt;margin:6px 0 4px;color:var(--ink);}
  h2.s{font-size:11pt;text-transform:uppercase;letter-spacing:1.2px;color:var(--accent);margin:22px 0 4px;}
  h3{font-size:14pt;margin:18px 0 6px;} h4{font-size:12pt;margin:14px 0 4px;}
  p{margin:8px 0;} ul,ol{margin:8px 0;padding-left:22px;} li{margin:4px 0;}
  .tag{display:inline-block;font-size:8.5pt;font-weight:800;letter-spacing:1px;padding:2px 8px;border:1px solid var(--accent);color:var(--accent);border-radius:4px;}
  .meta{color:var(--muted);font-size:9.5pt;margin:6px 0 0;}
  table{border-collapse:collapse;width:100%;font-size:10pt;margin:12px 0;}
  th{background:#eee;text-align:left;padding:7px 9px;border:1px solid var(--line);}
  td{padding:6px 9px;border:1px solid var(--line);vertical-align:top;}
  pre,.diagram{background:var(--code);border:1px solid var(--line);border-radius:6px;padding:10px 12px;font-family:Consolas,monospace;font-size:9.5pt;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;margin:10px 0;}
  .diagram{white-space:pre;}
  code{font-family:Consolas,monospace;font-size:0.9em;background:var(--code);padding:1px 4px;border-radius:3px;}
  pre code{background:none;padding:0;}
  .callout{border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:6px;padding:10px 12px;margin:12px 0;background:var(--soft);font-size:10.5pt;}
  .callout .c-title{font-weight:800;margin-bottom:3px;}
  .gain-card{border:1px solid var(--accent);border-radius:8px;padding:12px 16px;background:var(--soft);}
  .gain-list{list-style:none;padding:0;margin:0;} .gain-list li{padding:4px 0 4px 22px;position:relative;}
  .gain-list li::before{content:"✓";position:absolute;left:0;color:var(--accent);font-weight:800;}
  .recap-list{padding-left:22px;} .recap-list li{margin:5px 0;}
  .q{margin:12px 0;padding:10px 0;border-bottom:1px solid var(--line);}
  .q .qt{font-weight:700;} .opt{margin:3px 0 3px 6px;} .ans{color:var(--accent);font-weight:700;}
  .code-label{font-size:8.5pt;text-transform:uppercase;letter-spacing:1px;color:var(--muted);font-weight:700;margin-top:10px;}
  .module{page-break-before:always;padding-top:18px;}
  .toc td:first-child{font-weight:700;color:var(--accent);width:36px;}
  @page{margin:16mm 14mm;}
`;

function moduleHtml(m) {
  const gain =
    '<h2 class="s">What You Will Gain</h2><div class="gain-card"><ul class="gain-list">' +
    m.gain.map((g) => "<li>" + g + "</li>").join("") +
    "</ul></div>";
  const recap =
    '<h2 class="s">Proof of Coverage — Recap</h2><ol class="recap-list">' +
    m.recap.map((r) => "<li>" + r + "</li>").join("") +
    "</ol>";
  const quiz =
    '<h2 class="s">Knowledge Check</h2>' +
    m.quiz
      .map(function (q, i) {
        const opts = q.options
          .map(function (o, j) {
            const L = String.fromCharCode(65 + j);
            const mark = j === q.answer ? ' class="ans"' : "";
            return '<div class="opt"' + mark + ">" + L + ". " + escapeHtml(o) + (j === q.answer ? "  ✓" : "") + "</div>";
          })
          .join("");
        return (
          '<div class="q"><div class="qt">Q' + (i + 1) + ". " + escapeHtml(q.q) + "</div>" +
          opts +
          '<div class="meta"><strong>Answer:</strong> ' + String.fromCharCode(65 + q.answer) + " — " + escapeHtml(q.explanation) + "</div></div>"
        );
      })
      .join("");

  return (
    '<section class="module"><div class="wrap">' +
    '<span class="eyebrow">Module ' + m.number + " · " + m.track + "</span>" +
    '<h1 class="m">' + escapeHtml(m.title) + "</h1>" +
    '<p class="lede" style="color:#555">' + escapeHtml(m.tagline) + "</p>" +
    '<p class="meta"><span class="tag">' + m.duration + '</span> &nbsp; Audience: ' + escapeHtml(m.audience) + "</p>" +
    gain +
    '<h2 class="s"><span class="tag">L200</span> Executive Summary</h2>' + m.execSummary +
    '<h2 class="s"><span class="tag">L400</span> SME Deep Dive</h2>' + m.deepDive +
    recap +
    quiz +
    "</div></section>"
  );
}

function escapeHtml(s) {
  return String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

const toc =
  '<table class="toc"><tbody>' +
  ACADEMY.modules.map((m) => "<tr><td>" + m.number + "</td><td>" + escapeHtml(m.title) + "</td><td>" + m.track + " · " + m.duration + "</td></tr>").join("") +
  "</tbody></table>";

const html =
  "<!DOCTYPE html><html><head><meta charset='utf-8'><title>" +
  escapeHtml(ACADEMY.meta.title) +
  "</title><style>" + PRINT_CSS + "</style></head><body>" +
  '<div class="wrap cover"><span class="eyebrow">' + escapeHtml(ACADEMY.meta.kicker) + "</span>" +
  "<h1>" + escapeHtml(ACADEMY.meta.title) + "</h1>" +
  '<p class="lede">' + escapeHtml(ACADEMY.meta.lede) + "</p>" +
  '<h2 class="s">Curriculum</h2>' + toc + "</div>" +
  ACADEMY.modules.map(moduleHtml).join("") +
  "</body></html>";

const htmlPath = path.join(OUT, "00-complete-program.html");
fs.writeFileSync(htmlPath, html, "utf8");
console.log("wrote", path.relative(process.cwd(), htmlPath), "— open and Ctrl+P → Save as PDF");

(async function tryPdf() {
  let puppeteer;
  try {
    puppeteer = require("puppeteer");
  } catch (e) {
    console.log("\nPuppeteer not installed — skipping automated PDF.");
    console.log("For automated PDF: npm install puppeteer  then re-run.");
    return;
  }
  try {
    const browser = await puppeteer.launch({ headless: "new" });
    const page = await browser.newPage();
    await page.goto("file://" + htmlPath.replace(/\\/g, "/"), { waitUntil: "networkidle0" });
    const pdfPath = path.join(OUT, "00-complete-program.pdf");
    await page.pdf({ path: pdfPath, format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" } });
    await browser.close();
    console.log("wrote", path.relative(process.cwd(), pdfPath));
  } catch (e) {
    console.log("PDF render failed:", e.message);
  }
})();
