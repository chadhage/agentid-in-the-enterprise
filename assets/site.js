/* ==========================================================================
   Entra Agent ID Academy — application engine
   Hash router, content renderer, knowledge-check engine, progress + theme.
   Content is supplied by content.js as window.ACADEMY (works offline/file://).
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.ACADEMY || { meta: {}, modules: [] };
  var MODULES = DATA.modules || [];
  var STORE_KEY = "agentid-academy-progress-v1";
  var THEME_KEY = "agentid-academy-theme";

  /* ---------- progress store ---------- */
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(p)); } catch (e) {}
  }
  function markComplete(id, score, total) {
    var p = loadProgress();
    p[id] = { completed: true, score: score, total: total, at: Date.now() };
    saveProgress(p);
    renderSidebar();
  }

  /* ---------- helpers ---------- */
  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function moduleById(id) {
    for (var i = 0; i < MODULES.length; i++) if (MODULES[i].id === id) return MODULES[i];
    return null;
  }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    var b = document.getElementById("themeToggle");
    if (b) b.textContent = t === "dark" ? "☀ Light" : "☾ Dark";
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme");
    applyTheme(cur === "dark" ? "light" : "dark");
  }

  /* ---------- sidebar ---------- */
  function renderSidebar() {
    var nav = document.getElementById("nav");
    if (!nav) return;
    var p = loadProgress();
    var done = 0;
    var html = "";
    for (var i = 0; i < MODULES.length; i++) {
      var m = MODULES[i];
      var isDone = p[m.id] && p[m.id].completed;
      if (isDone) done++;
      var active = location.hash === "#/module/" + m.id ? " active" : "";
      var comp = isDone ? " completed" : "";
      html +=
        '<li><a class="nav-item' + active + comp + '" href="#/module/' + m.id + '">' +
        '<span class="nav-num">' + esc(m.number) + "</span>" +
        "<span>" + esc(m.title) + "</span>" +
        '<span class="done-dot">✓</span>' +
        "</a></li>";
    }
    nav.innerHTML = html;

    var pct = MODULES.length ? Math.round((done / MODULES.length) * 100) : 0;
    var fill = document.getElementById("progressFill");
    var lbl = document.getElementById("progressLabel");
    if (fill) fill.style.width = pct + "%";
    if (lbl) lbl.textContent = done + " / " + MODULES.length + " modules";
  }

  /* ---------- landing ---------- */
  function renderHome() {
    var p = loadProgress();
    var cards = "";
    for (var i = 0; i < MODULES.length; i++) {
      var m = MODULES[i];
      var isDone = p[m.id] && p[m.id].completed;
      cards +=
        '<a class="mod-card" href="#/module/' + m.id + '">' +
        '<div class="top"><span class="mod-badge">' + esc(m.number) + "</span>" +
        '<span class="mod-track">' + esc(m.track) + "</span></div>" +
        "<h3>" + esc(m.title) + "</h3>" +
        "<p>" + esc(m.tagline) + "</p>" +
        '<div class="mod-meta"><span class="pill">⏱ ' + esc(m.duration) + "</span>" +
        (isDone
          ? '<span class="pill ok">✓ Completed' + (p[m.id].total ? " · " + p[m.id].score + "/" + p[m.id].total : "") + "</span>"
          : '<span class="pill">' + (m.quiz ? m.quiz.length : 0) + "-question check</span>") +
        "</div></a>";
    }

    var meta = DATA.meta || {};
    return (
      '<div class="hero">' +
      '<span class="eyebrow">◆ ' + esc(meta.kicker || "Microsoft Entra Agent ID") + "</span>" +
      "<h1>" + esc(meta.title || "Agent ID Academy") + "</h1>" +
      '<p class="lede">' + esc(meta.lede || "") + "</p>" +
      '<div class="stat-row">' +
      '<div class="stat"><div class="n">8</div><div class="l">modules · 30 min each</div></div>' +
      '<div class="stat"><div class="n">L200→L400</div><div class="l">exec summary to SME depth</div></div>' +
      '<div class="stat"><div class="n">5</div><div class="l">estates: M365·Azure·AWS·GCP·On-prem</div></div>' +
      '<div class="stat"><div class="n">100K+</div><div class="l">user enterprise scale</div></div>' +
      "</div>" +
      '<div class="callout info no-print" style="margin-top:22px"><div class="c-title">How to use this microsite</div>' +
      "Each module is self-contained and delivers in ~30 minutes. Work top to bottom: " +
      "<strong>What You Gain → Executive Summary (L200) → SME Deep Dive (L400) → Recap → Knowledge Check</strong>. " +
      "Your quiz scores and completion are saved locally in this browser. Use <strong>Print / Save as PDF</strong> on any module for a handout.</div>" +
      "</div>" +
      '<h2 class="section" style="color:var(--cp-text);text-transform:none;letter-spacing:0;font-size:20px;margin-bottom:0">The Curriculum</h2>' +
      '<div class="module-grid">' + cards + "</div>"
    );
  }

  /* ---------- module page ---------- */
  function renderModule(m) {
    var idx = MODULES.indexOf(m);
    var prev = idx > 0 ? MODULES[idx - 1] : null;
    var next = idx < MODULES.length - 1 ? MODULES[idx + 1] : null;

    var gain =
      '<div class="section"><div class="gain-card"><h2>What You Will Gain</h2>' +
      '<ul class="gain-list">' +
      m.gain.map(function (g) { return "<li>" + g + "</li>"; }).join("") +
      "</ul></div></div>";

    var exec =
      '<div class="section">' +
      '<span class="level-tag level-200">L200 · EXECUTIVE SUMMARY</span>' +
      '<div class="prose">' + m.execSummary + "</div></div>";

    var deep =
      '<div class="section">' +
      '<span class="level-tag level-400">L400 · SME DEEP DIVE</span>' +
      '<div class="prose">' + m.deepDive + "</div></div>";

    var recap =
      '<div class="section"><h2>Proof of Coverage — Recap</h2>' +
      '<div class="section-sub">Every claim delivered in this module, restated for retention.</div>' +
      '<div class="recap-card"><ul class="recap-list">' +
      m.recap.map(function (r) { return "<li>" + r + "</li>"; }).join("") +
      "</ul></div></div>";

    var quiz = renderQuiz(m);

    var foot =
      '<div class="module-foot no-print">' +
      (prev
        ? '<a class="foot-link" href="#/module/' + prev.id + '"><div class="dir">← Previous</div><div class="t">' + esc(prev.number + ". " + prev.title) + "</div></a>"
        : '<span class="foot-link disabled"><div class="dir">← Previous</div><div class="t">Start of program</div></span>') +
      (next
        ? '<a class="foot-link next" href="#/module/' + next.id + '"><div class="dir">Next →</div><div class="t">' + esc(next.number + ". " + next.title) + "</div></a>"
        : '<a class="foot-link next" href="#/"><div class="dir">Finish →</div><div class="t">Back to curriculum</div></a>') +
      "</div>";

    return (
      '<div class="module-head">' +
      '<span class="eyebrow">◆ Module ' + esc(m.number) + " · " + esc(m.track) + "</span>" +
      "<h1>" + esc(m.title) + "</h1>" +
      '<p class="lede" style="font-size:16px">' + esc(m.tagline) + "</p>" +
      '<div class="meta"><span class="pill">⏱ ' + esc(m.duration) + "</span>" +
      '<span class="pill">Audience: ' + esc(m.audience) + "</span>" +
      '<span class="pill">' + (m.quiz ? m.quiz.length : 0) + "-question check</span></div>" +
      "</div>" +
      gain + exec + deep + recap + quiz + foot
    );
  }

  function renderQuiz(m) {
    if (!m.quiz || !m.quiz.length) return "";
    var qs = "";
    for (var i = 0; i < m.quiz.length; i++) {
      var q = m.quiz[i];
      var opts = "";
      for (var j = 0; j < q.options.length; j++) {
        opts +=
          '<label class="opt" data-q="' + i + '" data-opt="' + j + '">' +
          '<input type="radio" name="q' + i + '" value="' + j + '">' +
          "<span>" + esc(q.options[j]) + "</span></label>";
      }
      qs +=
        '<div class="q" data-q="' + i + '" data-answer="' + q.answer + '">' +
        '<div class="q-text"><span class="q-num">Q' + (i + 1) + ".</span>" + esc(q.q) + "</div>" +
        opts +
        '<div class="q-feedback" data-fb="' + i + '"></div>' +
        "</div>";
    }
    return (
      '<div class="section"><div class="quiz" id="quiz">' +
      '<div class="quiz-head"><h2>Knowledge Check</h2></div>' +
      '<div class="section-sub">Answer all questions, then submit to confirm exposure to the guidance. Pass mark: 70%.</div>' +
      qs +
      '<div class="quiz-actions">' +
      '<button class="btn btn-primary" id="submitQuiz">Submit answers</button>' +
      '<button class="btn" id="resetQuiz">Reset</button>' +
      '<span id="scoreBadge"></span>' +
      "</div></div></div>"
    );
  }

  function wireQuiz(m) {
    var quiz = document.getElementById("quiz");
    if (!quiz) return;
    var submitted = false;

    quiz.addEventListener("click", function (e) {
      var label = e.target.closest(".opt");
      if (!label || submitted) return;
    });

    document.getElementById("submitQuiz").addEventListener("click", function () {
      var qDivs = quiz.querySelectorAll(".q");
      var correct = 0, answeredAll = true;
      qDivs.forEach(function (qd) {
        var qi = qd.getAttribute("data-q");
        var ans = parseInt(qd.getAttribute("data-answer"), 10);
        var sel = qd.querySelector('input[name="q' + qi + '"]:checked');
        var fb = qd.querySelector('[data-fb="' + qi + '"]');
        qd.querySelectorAll(".opt").forEach(function (o) { o.classList.add("disabled"); });
        if (!sel) { answeredAll = false; }
        var chosen = sel ? parseInt(sel.value, 10) : -1;
        qd.querySelectorAll(".opt").forEach(function (o) {
          var oi = parseInt(o.getAttribute("data-opt"), 10);
          if (oi === ans) o.classList.add("correct");
          if (oi === chosen && chosen !== ans) o.classList.add("incorrect");
        });
        var qObj = m.quiz[qi];
        if (chosen === ans) {
          correct++;
          fb.className = "q-feedback show right";
          fb.innerHTML = "<strong>Correct.</strong> " + esc(qObj.explanation || "");
        } else {
          fb.className = "q-feedback show wrong";
          fb.innerHTML =
            "<strong>Review:</strong> The correct answer is <em>" +
            esc(qObj.options[ans]) + "</em>. " + esc(qObj.explanation || "");
        }
      });

      submitted = true;
      var total = m.quiz.length;
      var pct = Math.round((correct / total) * 100);
      var pass = pct >= 70;
      var badge = document.getElementById("scoreBadge");
      badge.className = "score-badge " + (pass ? "pass" : "fail");
      badge.textContent = (pass ? "✓ Passed" : "✗ Retry") + " · " + correct + "/" + total + " (" + pct + "%)";
      if (!answeredAll) badge.textContent += " · some unanswered";
      markComplete(m.id, correct, total);
      badge.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    document.getElementById("resetQuiz").addEventListener("click", function () {
      route(); // re-render module fresh
    });
  }

  /* ---------- router ---------- */
  function route() {
    var view = document.getElementById("view");
    var crumb = document.getElementById("crumb");
    var hash = location.hash || "#/";
    window.scrollTo(0, 0);

    if (hash.indexOf("#/module/") === 0) {
      var id = hash.replace("#/module/", "");
      var m = moduleById(id);
      if (m) {
        view.innerHTML = renderModule(m);
        crumb.innerHTML = 'Academy / <strong>Module ' + esc(m.number) + "</strong>";
        wireQuiz(m);
        renderSidebar();
        closeSidebar();
        return;
      }
    }
    view.innerHTML = renderHome();
    crumb.innerHTML = "Academy / <strong>Curriculum</strong>";
    renderSidebar();
    closeSidebar();
  }

  /* ---------- mobile sidebar ---------- */
  function openSidebar() {
    document.querySelector(".sidebar").classList.add("open");
    document.getElementById("scrim").classList.add("show");
  }
  function closeSidebar() {
    var sb = document.querySelector(".sidebar");
    if (sb) sb.classList.remove("open");
    var sc = document.getElementById("scrim");
    if (sc) sc.classList.remove("show");
  }

  /* ---------- boot ---------- */
  function boot() {
    var saved;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    applyTheme(saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

    document.getElementById("themeToggle").addEventListener("click", toggleTheme);
    document.getElementById("printBtn").addEventListener("click", function () { window.print(); });
    document.getElementById("menuBtn").addEventListener("click", openSidebar);
    document.getElementById("scrim").addEventListener("click", closeSidebar);

    window.addEventListener("hashchange", route);
    route();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
