/* ==========================================================================
   Đấu với AI — MedGemma 2 nhãn khoa
   Vanilla JS. No build step, no framework.
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.QUIZ_DATA;
  var CONFIG = window.QUIZ_CONFIG || {};
  var STORAGE = {
    attempt: "medgemma_quiz_attempt_v1",
    result: "medgemma_quiz_result_v1",
    history: "medgemma_quiz_history_v1",
    submissions: "medgemma_quiz_submissions_v1"
  };

  if (!DATA) {
    document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif"><h1>Thiếu dữ liệu quiz</h1><p>Chưa tải được <code>assets/js/data.js</code>. Hãy chạy <code>python3 scripts/build_data.py</code>.</p></div>';
    return;
  }

  var CASES = {};
  DATA.cases.forEach(function (c) { CASES[c.id] = c; });
  var MODEL_BY_ID = {};
  DATA.models.forEach(function (m) { MODEL_BY_ID[m.id] = m; });

  var reduceMotion = false;
  try { reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  /* ---------------------------------------------------------------------- */
  /* Small utilities                                                        */
  /* ---------------------------------------------------------------------- */

  function $(selector, root) { return (root || document).querySelector(selector); }
  function $$(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pct(correct, total) { return total ? (correct / total) * 100 : 0; }
  function fmtPct(correct, total) { return total ? (Math.round(pct(correct, total) * 10) / 10) + "%" : "—"; }
  function fmtPctInt(correct, total) { return total ? Math.round(pct(correct, total)) + "%" : "—"; }

  function fmtTime(seconds) {
    var s = Math.max(0, Math.floor(Number(seconds) || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    if (h > 0) return h + ":" + String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
    return String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
  }

  function fmtDateTime(value) {
    if (!value) return "";
    var d = new Date(value);
    if (isNaN(d.getTime())) return "";
    try { return d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }); } catch (e) { return d.toISOString(); }
  }

  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function writeJSON(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  function removeKey(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
  }

  function randomId() {
    try {
      if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    } catch (e) {}
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function imageUrl(caseData) {
    if (!caseData || !caseData.image) return "";
    var base = CONFIG.imageBase || "assets/images/";
    if (base && base.charAt(base.length - 1) !== "/") base += "/";
    return base + encodeURIComponent(caseData.image);
  }

  function showToast(message) {
    var toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () { toast.classList.remove("show"); }, 3200);
  }

  function setHTML(el, html) { if (el) el.innerHTML = html; }

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function totalForMode(mode) { return mode === "full" ? DATA.study.totalCases : DATA.study.miniCases; }

  function caseOrder(mode) { return mode === "full" ? DATA.fullIds.slice() : DATA.miniIds.slice(); }

  /* ---------------------------------------------------------------------- */
  /* Lightbox                                                               */
  /* ---------------------------------------------------------------------- */

  var lightboxReady = false;
  function setupLightbox() {
    if (lightboxReady) return;
    var lb = $("#lightbox");
    if (!lb) return;
    lightboxReady = true;
    var img = $("#lightbox-img");
    var caption = $("#lightbox-caption");

    window.openQuizImage = function (src, text) {
      if (!src) return;
      img.src = src;
      img.alt = text || "Ảnh ca bệnh";
      caption.textContent = text || "Ảnh ca bệnh";
      if (typeof lb.showModal === "function") lb.showModal();
      else lb.setAttribute("open", "");
    };

    var close = $("#lightbox-close");
    if (close) close.addEventListener("click", function () { lb.close(); });
    lb.addEventListener("click", function (event) {
      if (event.target === lb) lb.close();
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Home                                                                   */
  /* ---------------------------------------------------------------------- */

  function initHome() {
    var sb = DATA.scoreboards.full;
    var highlights = [
      { id: "E", label: "Gemini 4 H." },
      { id: "N26B", label: "MedGemma 26B" },
      { id: "A_E4B", label: "MedGemma E4B" }
    ];
    var rows = highlights.map(function (item) {
      var s = sb.models[item.id];
      var percent = pct(s.total.correct, s.total.ran);
      return '<div class="mini-score-row">'
        + '<span class="name">' + esc(item.label) + '</span>'
        + '<span class="track"><span class="fill" style="width:' + percent.toFixed(1) + '%;background:' + esc(MODEL_BY_ID[item.id].color) + '"></span></span>'
        + '<span class="val">' + s.total.correct + "/" + s.total.ran + '</span>'
        + '</div>';
    }).join("");
    rows += '<div class="mini-score-row you">'
      + '<span class="name">Bạn</span>'
      + '<span class="track"></span>'
      + '<span class="val">?</span>'
      + '</div>';
    setHTML($("#hero-scoreboard"), rows);

    var table = DATA.models.map(function (model) {
      var s = sb.models[model.id];
      var total = model.id === "F"
        ? s.image.correct + "/" + s.image.ran + "*"
        : s.total.correct + "/" + s.total.ran;
      var text = model.id === "F" ? "—" : s.text.correct + "/" + s.text.ran;
      return '<tr>'
        + '<td><span class="tag" style="background:' + model.color + '1a;border-color:' + model.color + '44;color:' + model.color + '">' + esc(model.short) + '</span></td>'
        + '<td><strong>' + esc(model.name) + '</strong><br><span class="small muted">' + esc(model.desc) + '</span></td>'
        + '<td class="num">' + s.image.correct + "/" + s.image.ran + '</td>'
        + '<td class="num">' + text + '</td>'
        + '<td class="num"><strong>' + total + '</strong></td>'
        + '</tr>';
    }).join("");
    setHTML($("#home-model-table"), table);
  }

  /* ---------------------------------------------------------------------- */
  /* Firestore REST                                                         */
  /* ---------------------------------------------------------------------- */

  function firebaseReady() {
    var f = CONFIG.firebase || {};
    return Boolean(f.apiKey && f.projectId);
  }

  function firestoreBase() {
    var f = CONFIG.firebase || {};
    return "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(f.projectId)
      + "/databases/(default)/documents";
  }

  function toValue(value) {
    if (value === null || value === undefined) return { nullValue: null };
    if (typeof value === "boolean") return { booleanValue: value };
    if (typeof value === "number") {
      return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
    }
    if (typeof value === "string") return { stringValue: value };
    if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
    if (typeof value === "object") return { mapValue: { fields: toFields(value) } };
    return { stringValue: String(value) };
  }

  function toFields(object) {
    var fields = {};
    Object.keys(object).forEach(function (key) { fields[key] = toValue(object[key]); });
    return fields;
  }

  function fromValue(value) {
    if (!value || typeof value !== "object") return null;
    if ("nullValue" in value) return null;
    if ("stringValue" in value) return value.stringValue;
    if ("integerValue" in value) return Number(value.integerValue);
    if ("doubleValue" in value) return Number(value.doubleValue);
    if ("booleanValue" in value) return value.booleanValue;
    if ("timestampValue" in value) return value.timestampValue;
    if ("arrayValue" in value) return (value.arrayValue.values || []).map(fromValue);
    if ("mapValue" in value) return fromFields(value.mapValue.fields || {});
    return null;
  }

  function fromFields(fields) {
    var out = {};
    Object.keys(fields || {}).forEach(function (key) { out[key] = fromValue(fields[key]); });
    return out;
  }

  function resultToFields(result, identity) {
    var id = identity || { name: "", hospital: "", consent: false };
    return {
      mode: result.mode,
      score: Number(result.score) || 0,
      total: Number(result.total) || totalForMode(result.mode),
      imageScore: Number(result.imageScore) || 0,
      imageTotal: Number(result.imageTotal) || 0,
      textScore: Number(result.textScore) || 0,
      textTotal: Number(result.textTotal) || 0,
      octScore: Number(result.octScore) || 0,
      octTotal: Number(result.octTotal) || 0,
      durationSec: Math.max(0, Math.round(Number(result.durationSec) || 0)),
      at: result.at || new Date().toISOString(),
      answers: result.answers.map(function (a) {
        return { id: a.id, chosen: a.chosen || "", correct: Boolean(a.correct) };
      }),
      consent: Boolean(id.consent),
      name: id.consent ? String(id.name || "").slice(0, 40) : "",
      hospital: id.consent ? String(id.hospital || "").slice(0, 60) : "",
      editToken: result.editToken,
      updatedAt: new Date().toISOString()
    };
  }

  function createResultDoc(result, identity) {
    var url = firestoreBase() + "/results?key=" + encodeURIComponent(CONFIG.firebase.apiKey);
    return window.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields: toFields(resultToFields(result, identity)) })
    }).then(function (response) {
      if (!response.ok) throw new Error("Firestore create failed: " + response.status);
      return response.json();
    }).then(function (json) {
      var name = json.name || "";
      var id = name.split("/").pop();
      if (!id) throw new Error("Firestore returned no document id");
      return id;
    });
  }

  function updateIdentityDoc(docId, identity) {
    var fields = {
      name: identity.consent ? String(identity.name || "").slice(0, 40) : "",
      hospital: identity.consent ? String(identity.hospital || "").slice(0, 60) : "",
      consent: Boolean(identity.consent),
      updatedAt: new Date().toISOString()
    };
    var mask = Object.keys(fields).map(function (key) {
      return "updateMask.fieldPaths=" + encodeURIComponent(key);
    }).join("&");
    var url = firestoreBase() + "/results/" + encodeURIComponent(docId)
      + "?key=" + encodeURIComponent(CONFIG.firebase.apiKey) + "&" + mask;
    return window.fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields: toFields(fields) })
    }).then(function (response) {
      if (!response.ok) throw new Error("Firestore update failed: " + response.status);
      return response.json();
    });
  }

  function fetchPublicStats() {
    var path = CONFIG.publicStatsPath || "public/stats";
    var url = firestoreBase() + "/" + path + "?key=" + encodeURIComponent(CONFIG.firebase.apiKey);
    return window.fetch(url).then(function (response) {
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("Firestore stats failed: " + response.status);
      return response.json();
    }).then(function (json) {
      if (!json || !json.fields) return null;
      return fromFields(json.fields);
    });
  }

  /* ---------------------------------------------------------------------- */
  /* History helpers                                                       */
  /* ---------------------------------------------------------------------- */

  function summaryFromResult(result) {
    return {
      id: result.id,
      mode: result.mode,
      score: result.score,
      total: result.total,
      imageScore: result.imageScore,
      imageTotal: result.imageTotal,
      textScore: result.textScore,
      textTotal: result.textTotal,
      octScore: result.octScore,
      octTotal: result.octTotal,
      durationSec: result.durationSec,
      at: result.at,
      name: result.name || "",
      hospital: result.hospital || "",
      consent: Boolean(result.consent)
    };
  }

  function addHistory(result) {
    var history = readJSON(STORAGE.history, []);
    if (!Array.isArray(history)) history = [];
    var summary = summaryFromResult(result);
    history = history.filter(function (item) { return item && item.id !== summary.id; });
    history.unshift(summary);
    writeJSON(STORAGE.history, history.slice(0, 200));
  }

  function updateLocalHistoryIdentity(result, identity) {
    var history = readJSON(STORAGE.history, []);
    if (!Array.isArray(history)) return;
    var found = false;
    history.forEach(function (item) {
      if (item && item.id === result.id) {
        item.name = identity.consent ? identity.name : "";
        item.hospital = identity.consent ? identity.hospital : "";
        item.consent = Boolean(identity.consent);
        found = true;
      }
    });
    if (!found) history.unshift(summaryFromResult(result));
    writeJSON(STORAGE.history, history.slice(0, 200));
  }

  function submissionsMap() {
    var value = readJSON(STORAGE.submissions, {});
    return value && typeof value === "object" ? value : {};
  }

  function saveSubmission(resultId, docId) {
    var map = submissionsMap();
    map[resultId] = docId;
    writeJSON(STORAGE.submissions, map);
  }

  /* ---------------------------------------------------------------------- */
  /* Quiz                                                                   */
  /* ---------------------------------------------------------------------- */

  function initQuiz() {
    var params = new URLSearchParams(window.location.search);
    var mode = params.get("mode") === "full" ? "full" : "mini";
    var restart = params.get("restart") === "1";
    var ids = caseOrder(mode);
    var total = ids.length;
    var saved = readJSON(STORAGE.attempt, null);
    var validSaved = saved && saved.mode === mode && Array.isArray(saved.ids)
      && saved.ids.length === total && saved.ids.every(function (id, i) { return id === ids[i]; });

    if (restart) {
      removeKey(STORAGE.attempt);
      saved = null;
      validSaved = false;
    }

    var startPanel = $("#quiz-start");
    var view = $("#quiz-view");
    var attempt = null;
    var timerId = null;

    function modeLabel() { return mode === "full" ? "Full test · 135 câu" : "Mini test · 20 câu"; }

    function answeredCount() {
      if (!attempt) return 0;
      return ids.filter(function (id) { return Boolean(attempt.answers[id]); }).length;
    }

    function saveAttempt() {
      if (!attempt) return;
      writeJSON(STORAGE.attempt, attempt);
    }

    function renderStart() {
      if (restart) {
        removeKey(STORAGE.attempt);
        restart = false;
      }
      startPanel.hidden = false;
      view.hidden = true;
      var stats = DATA.scoreboards[mode];
      var canResume = validSaved && saved && Object.keys(saved.answers || {}).length > 0;
      var answered = canResume ? ids.filter(function (id) { return Boolean(saved.answers[id]); }).length : 0;
      var resume = canResume
        ? '<div class="resume-banner"><p>Bạn có một bài ' + esc(modeLabel()) + ' đang làm dở: đã trả lời ' + answered + "/" + total + ' câu.</p>'
          + '<div class="actions"><button class="btn btn-dark btn-sm" id="resume-quiz" type="button">Tiếp tục</button>'
          + '<button class="btn btn-outline btn-sm" id="restart-quiz" type="button">Làm lại từ đầu</button></div></div>'
        : "";

      var intro = mode === "full"
        ? "Toàn bộ 135 ca của nghiên cứu, gồm 95 ca ảnh và 40 ca text. Ước tính 45–60 phút; bạn có thể thoát và quay lại, bài làm tự lưu trên thiết bị này."
        : "Bộ 20 câu chọn lọc, gồm 14 ca ảnh và 6 ca text. Khoảng 10 phút — phù hợp để thử trước khi làm full test.";

      startPanel.innerHTML = ''
        + '<p class="kicker">' + (mode === "full" ? "Full test" : "Mini test") + '</p>'
        + '<h1>' + (mode === "full" ? "135 ca, đọc như một buổi duyệt ca" : "20 câu, thử sức trong 10 phút") + '</h1>'
        + '<p class="lede">' + esc(intro) + '</p>'
        + resume
        + '<div class="start-grid">'
        + '<div class="start-stat"><strong>' + stats.nImage + '</strong><span>ca ảnh</span></div>'
        + '<div class="start-stat"><strong>' + stats.nText + '</strong><span>ca text</span></div>'
        + '<div class="start-stat"><strong>' + stats.nOct + '</strong><span>ca OCT</span></div>'
        + '</div>'
        + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
        + '<button class="btn btn-primary btn-lg" id="begin-quiz" type="button">' + (canResume ? "Bắt đầu bài mới" : "Bắt đầu làm bài") + ' <span class="arrow" aria-hidden="true">→</span></button>'
        + '<a class="btn btn-ghost" href="index.html#modes">Đổi chế độ</a>'
        + '</div>'
        + '<p class="small muted mt-16">Không giới hạn thời gian. Đáp án đúng chỉ hiện sau khi nộp bài. Bạn có thể quay lại sửa câu trước.</p>';

      var begin = $("#begin-quiz");
      if (begin) begin.addEventListener("click", function () { startQuiz(false); });
      var resumeButton = $("#resume-quiz");
      if (resumeButton) resumeButton.addEventListener("click", function () { startQuiz(true); });
      var restartButton = $("#restart-quiz");
      if (restartButton) restartButton.addEventListener("click", function () {
        removeKey(STORAGE.attempt);
        saved = null;
        validSaved = false;
        renderStart();
      });
    }

    function startQuiz(resume) {
      if (resume && validSaved && saved) {
        attempt = saved;
      } else {
        attempt = {
          id: "att_" + randomId(),
          mode: mode,
          ids: ids.slice(),
          answers: {},
          index: 0,
          startedAt: new Date().toISOString()
        };
        saveAttempt();
      }
      if (!attempt.answers) attempt.answers = {};
      if (typeof attempt.index !== "number" || attempt.index < 0 || attempt.index >= total) attempt.index = 0;
      startPanel.hidden = true;
      view.hidden = false;
      startTimer();
      renderQuestion();
      scrollTop();
    }

    function startTimer() {
      window.clearInterval(timerId);
      var timer = $("#quiz-timer");
      function tick() {
        if (!attempt) return;
        var started = new Date(attempt.startedAt).getTime();
        var elapsed = isNaN(started) ? 0 : Math.max(0, Math.floor((Date.now() - started) / 1000));
        if (timer) timer.textContent = fmtTime(elapsed);
      }
      tick();
      timerId = window.setInterval(tick, 1000);
    }

    function currentCase() { return CASES[attempt.ids[attempt.index]]; }

    function optionButtons() { return $$(".option", $("#question-host")); }

    function updateSelection() {
      var c = currentCase();
      var chosen = attempt.answers[c.id] || null;
      optionButtons().forEach(function (button) {
        var pressed = button.getAttribute("data-key") === chosen;
        button.setAttribute("aria-pressed", pressed ? "true" : "false");
      });
      var next = $("#quiz-next");
      var hint = $("#quiz-hint");
      if (next) next.disabled = !chosen;
      if (hint) {
        if (!chosen) hint.textContent = "Chọn một đáp án để tiếp tục";
        else if (attempt.index === total - 1) hint.textContent = "Đã chọn " + chosen + " · kiểm tra lại trước khi nộp";
        else hint.textContent = "Đã chọn " + chosen + " · có thể sửa hoặc đi tiếp";
      }
    }

    function selectAnswer(key) {
      var c = currentCase();
      if (!attempt.answers[c.id] || attempt.answers[c.id] !== key) {
        attempt.answers[c.id] = key;
        saveAttempt();
      }
      updateSelection();
      var next = $("#quiz-next");
      if (next) next.focus({ preventScroll: true });
    }

    function renderQuestion() {
      var c = currentCase();
      var index = attempt.index;
      $("#quiz-mode-label").textContent = mode === "full" ? "Full test · 135 câu" : "Mini test · 20 câu";
      $("#quiz-position").textContent = "Câu " + (index + 1) + " / " + total;
      $("#quiz-progress").style.width = (((index + 1) / total) * 100).toFixed(2) + "%";
      $("#quiz-back").disabled = index === 0;
      $("#quiz-next").textContent = index === total - 1 ? "Nộp bài ✓" : "Câu tiếp →";

      var typeTag = c.kind === "mcq"
        ? '<span class="tag">Trắc nghiệm</span>'
        : c.kind === "vignette"
          ? '<span class="tag">Tình huống lâm sàng</span>'
          : "";

      var imageHTML = "";
      if (c.kind === "image") {
        var src = imageUrl(c);
        var neutralCaption = c.modalityVi + " · ca " + (index + 1);
        imageHTML = '<figure class="figure">'
          + '<img src="' + esc(src) + '" alt="Ảnh ca bệnh ' + (index + 1) + '" data-zoom="' + esc(src) + '" data-caption="' + esc(neutralCaption) + '" loading="eager" decoding="async">'
          + '<div class="figure-bar"><span>' + esc(neutralCaption) + '</span>'
          + '<button type="button" data-zoom="' + esc(src) + '" data-caption="' + esc(neutralCaption) + '">Phóng to</button></div>'
          + '</figure>'
          + '<p class="small muted mt-8">Ảnh công khai, đã khử định danh. Nguồn và giấy phép từng ảnh hiện ở phần đối chiếu sau khi nộp bài.</p>';
      }

      var englishHTML = "";
      if (c.kind !== "image") {
        var optionEnglish = c.kind === "mcq"
          ? "<ul>" + c.options.map(function (o) {
            return "<li><strong>" + esc(o.key) + ".</strong> " + esc(o.en || "") + "</li>";
          }).join("") + "</ul>"
          : "";
        englishHTML = '<details class="attrib"><summary>Bản gốc tiếng Anh</summary><p><strong>' + esc(c.questionEn) + '</strong></p>' + optionEnglish + '</details>';
      }

      var optionsHTML = c.options.map(function (o) {
        var english = (c.kind === "image" && o.en) ? '<span class="en">' + esc(o.en) + '</span>' : "";
        return '<button class="option" type="button" data-key="' + esc(o.key) + '" aria-pressed="false">'
          + '<span class="key" aria-hidden="true">' + esc(o.key) + '</span>'
          + '<span class="text">' + esc(o.text) + english + '</span>'
          + '</button>';
      }).join("");

      $("#question-host").innerHTML = ''
        + '<div class="question-meta"><span class="qnum">Câu ' + (index + 1) + '</span>'
        + '<span class="tag teal">' + esc(c.modalityVi) + '</span>' + typeTag + '</div>'
        + '<div class="question"><h2 id="question-title">' + esc(c.question) + '</h2>'
        + englishHTML + imageHTML
        + '<div class="options" role="group" aria-labelledby="question-title">' + optionsHTML + '</div></div>';

      optionButtons().forEach(function (button) {
        button.addEventListener("click", function () { selectAnswer(button.getAttribute("data-key")); });
      });
      $$("[data-zoom]", $("#question-host")).forEach(function (el) {
        el.addEventListener("click", function () {
          if (window.openQuizImage) window.openQuizImage(el.getAttribute("data-zoom"), el.getAttribute("data-caption"));
        });
      });
      updateSelection();
    }

    function goNext() {
      var c = currentCase();
      if (!attempt.answers[c.id]) {
        showToast("Hãy chọn một đáp án trước khi tiếp tục.");
        return;
      }
      if (attempt.index >= total - 1) {
        openSubmitDialog();
        return;
      }
      attempt.index += 1;
      saveAttempt();
      renderQuestion();
      scrollTop();
    }

    function goBack() {
      if (attempt.index <= 0) return;
      attempt.index -= 1;
      saveAttempt();
      renderQuestion();
      scrollTop();
    }

    function openSubmitDialog() {
      var unanswered = ids.filter(function (id) { return !attempt.answers[id]; });
      var summary = $("#submit-summary");
      if (summary) {
        summary.textContent = unanswered.length
          ? "Còn " + unanswered.length + " câu chưa trả lời. Những câu này sẽ được tính là sai. Bạn vẫn muốn nộp?"
          : "Bạn đã trả lời đủ " + total + " câu. Sau khi nộp, đáp án và phần đối chiếu từng mô hình sẽ hiện ra.";
      }
      var dialog = $("#submit-dialog");
      if (dialog && typeof dialog.showModal === "function") dialog.showModal();
    }

    function buildResult() {
      var answers = [];
      var imageScore = 0, imageTotal = 0, textScore = 0, textTotal = 0, octScore = 0, octTotal = 0;
      ids.forEach(function (id) {
        var c = CASES[id];
        var chosen = attempt.answers[id] || null;
        var correct = chosen === c.answer;
        answers.push({ id: id, chosen: chosen, correct: correct });
        if (c.kind === "image") {
          imageTotal += 1;
          if (correct) imageScore += 1;
        } else {
          textTotal += 1;
          if (correct) textScore += 1;
        }
        if (c.modality === "OCT") {
          octTotal += 1;
          if (correct) octScore += 1;
        }
      });
      var score = answers.filter(function (a) { return a.correct; }).length;
      var started = new Date(attempt.startedAt).getTime();
      var durationSec = isNaN(started) ? 0 : Math.max(0, Math.round((Date.now() - started) / 1000));
      return {
        id: attempt.id,
        mode: mode,
        at: new Date().toISOString(),
        durationSec: durationSec,
        answers: answers,
        score: score,
        total: total,
        imageScore: imageScore,
        imageTotal: imageTotal,
        textScore: textScore,
        textTotal: textTotal,
        octScore: octScore,
        octTotal: octTotal,
        name: "",
        hospital: "",
        consent: false,
        editToken: randomId() + randomId()
      };
    }

    function submitQuiz() {
      var result = buildResult();
      writeJSON(STORAGE.result, result);
      addHistory(result);
      removeKey(STORAGE.attempt);
      window.clearInterval(timerId);
      window.location.href = "result.html";
    }

    var beginButton = $("#begin-quiz");
    if (beginButton) beginButton.addEventListener("click", function () { startQuiz(false); });
    $("#quiz-next").addEventListener("click", goNext);
    $("#quiz-back").addEventListener("click", goBack);
    $("#quiz-exit").addEventListener("click", function () {
      if (!attempt) { window.location.href = "index.html"; return; }
      var answered = answeredCount();
      if (!answered || window.confirm("Thoát bài làm? Tiến độ đã chọn sẽ được lưu trên thiết bị này.")) {
        saveAttempt();
        window.location.href = "index.html";
      }
    });
    $("#submit-cancel").addEventListener("click", function () {
      var dialog = $("#submit-dialog");
      if (dialog) dialog.close();
    });
    $("#submit-confirm").addEventListener("click", function () {
      var dialog = $("#submit-dialog");
      if (dialog) dialog.close();
      submitQuiz();
    });

    function openNav() {
      if (!attempt) return;
      var grid = $("#qgrid");
      if (grid) {
        grid.innerHTML = attempt.ids.map(function (id, i) {
          var answered = Boolean(attempt.answers[id]);
          var classes = "qbtn" + (answered ? " answered" : "") + (i === attempt.index ? " current" : "");
          return '<button class="' + classes + '" type="button" data-index="' + i + '" aria-label="Câu ' + (i + 1)
            + (answered ? ", đã trả lời" : ", chưa trả lời") + '">' + (i + 1) + '</button>';
        }).join("");
      }
      var dialog = $("#nav-dialog");
      if (dialog && typeof dialog.showModal === "function") dialog.showModal();
    }

    var navButton = $("#quiz-nav");
    if (navButton) navButton.addEventListener("click", openNav);
    var navClose = $("#nav-close");
    if (navClose) navClose.addEventListener("click", function () { $("#nav-dialog").close(); });
    var qgrid = $("#qgrid");
    if (qgrid) {
      qgrid.addEventListener("click", function (event) {
        var button = event.target.closest ? event.target.closest(".qbtn") : null;
        if (!button || !attempt) return;
        attempt.index = Number(button.getAttribute("data-index"));
        saveAttempt();
        $("#nav-dialog").close();
        renderQuestion();
        scrollTop();
      });
    }

    document.addEventListener("keydown", function (event) {
      if (startPanel.hidden === false) return;
      var dialogOpen = $("#submit-dialog") && $("#submit-dialog").open;
      if (dialogOpen) return;
      var tag = (event.target && event.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var key = event.key;
      var optionKey = null;
      if (/^[1-4]$/.test(key)) optionKey = "ABCD".charAt(Number(key) - 1);
      else if (/^[a-dA-D]$/.test(key)) optionKey = key.toUpperCase();
      if (optionKey && currentCase().options.some(function (o) { return o.key === optionKey; })) {
        event.preventDefault();
        selectAnswer(optionKey);
        return;
      }
      if (key === "ArrowLeft") { event.preventDefault(); goBack(); }
      if (key === "ArrowRight") { event.preventDefault(); goNext(); }
    });

    renderStart();
  }

  /* ---------------------------------------------------------------------- */
  /* Result                                                                 */
  /* ---------------------------------------------------------------------- */

  function modelScore(mode, id) {
    return DATA.scoreboards[mode].models[id];
  }

  function currentPlayerStats(result) {
    return {
      image: { correct: result.imageScore, ran: result.imageTotal },
      text: { correct: result.textScore, ran: result.textTotal },
      oct: { correct: result.octScore, ran: result.octTotal },
      total: { correct: result.score, ran: result.total }
    };
  }

  function rankOf(correct, total, peers) {
    if (!total) return { rank: 0, of: peers.length + 1 };
    var higher = peers.filter(function (p) {
      return p.ran > 0 && pct(p.correct, p.ran) > pct(correct, total) + 0.0001;
    }).length;
    return { rank: higher + 1, of: peers.length + 1 };
  }

  function chartBar(label, value, total, color) {
    if (!total) {
      return '<span class="chart-bar empty" style="--h:0" aria-label="' + esc(label) + ': không có dữ liệu"></span>';
    }
    var height = Math.max(1.5, Math.min(100, pct(value, total)));
    return '<span class="chart-bar" style="--h:' + height.toFixed(2) + ";--bar-color:" + color + '" title="' + esc(label) + ": " + value + "/" + total + " (" + fmtPct(value, total) + ')" aria-label="' + esc(label) + ": " + value + "/" + total + '"></span>';
  }

  function initResult() {
    var result = readJSON(STORAGE.result, null);
    if (!result || !Array.isArray(result.answers) || !result.answers.length) return;

    var mode = result.mode === "full" ? "full" : "mini";
    var player = currentPlayerStats(result);
    var playerPct = pct(player.total.correct, player.total.ran);
    var fullScoreboard = DATA.scoreboards[mode];

    var totalPeers = DATA.models.filter(function (m) { return modelScore(mode, m.id).total.ran === result.total; })
      .map(function (m) {
        var s = modelScore(mode, m.id);
        return { id: m.id, correct: s.total.correct, ran: s.total.ran };
      });
    var imagePeers = DATA.models.map(function (m) {
      var s = modelScore(mode, m.id);
      return { id: m.id, correct: s.image.correct, ran: s.image.ran };
    });

    var totalRank = rankOf(player.total.correct, player.total.ran, totalPeers);
    var imageRank = rankOf(player.image.correct, player.image.ran, imagePeers);
    var beaten = totalPeers.filter(function (p) { return p.ran && pct(player.total.correct, player.total.ran) > pct(p.correct, p.ran) + 0.0001; }).length;

    var headline;
    if (playerPct >= 85) headline = "Bạn đọc ảnh rất tốt";
    else if (playerPct >= 70) headline = "Bạn ở nhóm khá";
    else if (playerPct >= 50) headline = "Nền tảng tốt, còn dư địa";
    else headline = "Bộ test này khó — hãy xem phần đối chiếu";

    var modeName = mode === "full" ? "Full test · 135 câu" : "Mini test · 20 câu";
    setHTML($("#result-hero"), ''
      + '<div class="result-grid">'
      + '<div class="score-ring" style="--pct:' + playerPct.toFixed(2) + '"><div class="inner"><strong>' + player.total.correct + '</strong><span>trên ' + player.total.ran + '</span></div></div>'
      + '<div class="result-headline"><p class="eyebrow">' + esc(modeName) + '</p><h1>' + esc(headline) + '</h1>'
      + '<p>Bạn đúng <strong>' + player.total.correct + "/" + player.total.ran + '</strong> câu (' + fmtPct(player.total.correct, player.total.ran) + '). '
      + 'Trên tổng điểm, bạn đứng thứ <strong>' + totalRank.rank + "/" + totalRank.of + '</strong> khi so với các mô hình AI chạy đủ bộ câu này; trên ca ảnh, bạn đứng thứ <strong>' + imageRank.rank + "/" + imageRank.of + '</strong>.'
      + '</p>'
      + '<div class="result-badges"><span class="tag">Thời gian ' + fmtTime(result.durationSec) + '</span>'
      + '<span class="tag">' + beaten + "/" + totalPeers.length + ' mô hình chạy đủ bộ bị bạn vượt</span>'
      + '<span class="tag">' + (mode === "full" ? "135 ca" : "20 ca") + '</span></div></div>'
      + '<div class="result-side"><div><strong class="big">' + fmtPctInt(player.total.correct, player.total.ran) + '</strong><span>chính xác</span></div>'
      + '<div><strong>' + player.image.correct + "/" + player.image.ran + '</strong><span>ca ảnh</span></div>'
      + '<div><strong>' + player.text.correct + "/" + player.text.ran + '</strong><span>ca text</span></div></div>'
      + '</div>');

    var statsHTML = ''
      + '<div class="stat-card"><span>Tổng điểm</span><strong>' + player.total.correct + "/" + player.total.ran + '</strong><small>' + fmtPct(player.total.correct, player.total.ran) + ' · ' + modeName + '</small></div>'
      + '<div class="stat-card"><span>Ca ảnh</span><strong>' + player.image.correct + "/" + player.image.ran + '</strong><small>' + fmtPct(player.image.correct, player.image.ran) + ' · ' + (mode === "full" ? "OCT, giác mạc, đáy mắt, thị trường" : "14 ca ảnh") + '</small></div>'
      + '<div class="stat-card"><span>Ca text</span><strong>' + player.text.correct + "/" + player.text.ran + '</strong><small>' + fmtPct(player.text.correct, player.text.ran) + ' · trắc nghiệm &amp; vignette</small></div>'
      + '<div class="stat-card"><span>Điểm OCT</span><strong>' + player.oct.correct + "/" + player.oct.ran + '</strong><small>' + fmtPct(player.oct.correct, player.oct.ran) + ' · nhóm khó nhất</small></div>';
    setHTML($("#result-stats"), statsHTML);

    setHTML($("#chart-subtitle"), "Trên đúng " + result.total + " ca của " + modeName.toLowerCase() + ". Cột Tổng của nhánh F không hiển thị vì F chỉ chạy 95 ca ảnh.");
    var chartHTML = '';
    chartHTML += '<div class="chart-group you">'
      + '<span class="total-label">' + player.total.correct + "/" + player.total.ran + '</span>'
      + '<div class="chart-bars">'
      + chartBar("Bạn · ảnh", player.image.correct, player.image.ran, "#1f7a8c")
      + chartBar("Bạn · text", player.text.correct, player.text.ran, "#d9a441")
      + chartBar("Bạn · tổng", player.total.correct, player.total.ran, "#d95f43")
      + '</div><span class="who">Bạn<small>bài làm này</small></span></div>';

    DATA.models.forEach(function (model) {
      var s = fullScoreboard.models[model.id];
      var isF = model.id === "F";
      var totalLabel = isF ? s.image.correct + "/" + s.image.ran + " ảnh" : s.total.correct + "/" + s.total.ran;
      chartHTML += '<div class="chart-group">'
        + '<span class="total-label">' + totalLabel + '</span>'
        + '<div class="chart-bars">'
        + chartBar(model.name + " · ảnh", s.image.correct, s.image.ran, "#1f7a8c")
        + chartBar(model.name + " · text", s.text.correct, s.text.ran, "#d9a441")
        + (isF ? chartBar(model.name + " · tổng", 0, 0, "#d95f43") : chartBar(model.name + " · tổng", s.total.correct, s.total.ran, "#d95f43"))
        + '</div><span class="who">' + esc(model.short) + '<small>' + esc(model.desc) + '</small></span></div>';
    });
    setHTML($("#result-chart"), chartHTML);

    var note = "Điểm AI lấy từ kết quả đã chấm của từng nhánh trên đúng bộ ca, không chấm lại theo 4 lựa chọn của quiz. "
      + "Nhánh F (Gemini 4 Neon) chỉ chạy 95 ca ảnh nên không có cột text/tổng; khi so tổng, F không được xếp cùng các nhánh chạy đủ 135 ca.";
    if (mode === "mini") note += " Mini test là mẫu chọn có chủ đích, không đại diện cho toàn bộ 135 ca.";
    note += " Trên điện thoại, vuốt ngang biểu đồ để xem đủ 9 nhóm.";
    setHTML($("#chart-note"), note);

    var tableHTML = '<tr class="you-row"><td><span class="tag coral">Bạn</span></td><td>Bài làm này</td>'
      + '<td class="num">' + player.image.correct + "/" + player.image.ran + '</td>'
      + '<td class="num">' + player.text.correct + "/" + player.text.ran + '</td>'
      + '<td class="num">' + player.total.correct + "/" + player.total.ran + '</td></tr>';
    DATA.models.forEach(function (model) {
      var s = fullScoreboard.models[model.id];
      var isF = model.id === "F";
      tableHTML += '<tr><td><span class="tag">' + esc(model.short) + '</span></td><td><strong>' + esc(model.name) + '</strong><br><span class="small muted">' + esc(model.desc) + '</span></td>'
        + '<td class="num">' + s.image.correct + "/" + s.image.ran + '</td>'
        + '<td class="num">' + (isF ? "—" : s.text.correct + "/" + s.text.ran) + '</td>'
        + '<td class="num">' + (isF ? s.image.correct + "/" + s.image.ran + "*" : s.total.correct + "/" + s.total.ran) + '</td></tr>';
    });
    setHTML($("#result-table"), tableHTML);

    renderReview(result);
    setupSaveCard(result);
    setupResultActions(result, player);

    $("#result-body").hidden = false;
    $("#retry-link").href = "quiz.html?mode=" + mode + "&restart=1";

    autoSubmit(result);
  }

  function renderReview(result) {
    var items = result.answers.map(function (answer, index) {
      var c = CASES[answer.id];
      if (!c) return "";
      var correct = answer.correct;
      var chosenText = answer.chosen
        ? (c.options.find(function (o) { return o.key === answer.chosen; }) || {}).text || answer.chosen
        : "Chưa trả lời";
      var correctOption = c.options.find(function (o) { return o.key === c.answer; }) || {};
      var summaryPrompt = c.kind === "image"
        ? c.modalityVi + " · ca " + (index + 1)
        : c.question;
      var verdict = answer.chosen === null
        ? '<span class="verdict skip" title="Chưa trả lời">–</span>'
        : correct
          ? '<span class="verdict ok" title="Đúng">✓</span>'
          : '<span class="verdict no" title="Sai">✕</span>';

      var optionsHTML = c.options.map(function (o) {
        var isCorrect = o.key === c.answer;
        var isChosen = o.key === answer.chosen;
        var classes = "option-result";
        if (isCorrect) classes += " correct";
        if (isChosen && !isCorrect) classes += " chosen-wrong";
        var marks = [];
        if (isCorrect) marks.push("Đáp án");
        if (isChosen) marks.push("Bạn chọn");
        return '<div class="' + classes + '"><span class="k">' + esc(o.key) + '</span><span>' + esc(o.text) + (o.en && c.kind === "image" ? '<br><span class="small muted">' + esc(o.en) + '</span>' : '') + '</span><span class="marks">' + marks.join(" · ") + '</span></div>';
      }).join("");

      var modelChips = DATA.models.map(function (model) {
        var value = c.models[model.id];
        var cls = value === true ? "right" : value === false ? "wrong" : "na";
        var label = value === true ? "✓" : value === false ? "✕" : "–";
        return '<span class="model-chip ' + cls + '" style="--mc:' + model.color + '" title="' + esc(model.name) + ": " + (value === true ? "đúng" : value === false ? "sai" : "không chạy") + '">' + esc(model.short) + " " + label + '</span>';
      }).join("");

      var imageHTML = c.kind === "image"
        ? '<figure class="review-figure"><img src="' + esc(imageUrl(c)) + '" alt="Ảnh ca ' + esc(c.id) + '" loading="lazy" data-zoom="' + esc(imageUrl(c)) + '" data-caption="' + esc(c.modalityVi + " · " + c.id) + '"></figure>'
        : "";

      var englishHTML = "";
      if (c.kind !== "image") {
        englishHTML = '<details class="attrib"><summary>Bản gốc tiếng Anh</summary><p><strong>' + esc(c.questionEn) + '</strong></p>'
          + (c.kind === "mcq" ? "<ul>" + c.options.map(function (o) { return "<li><strong>" + esc(o.key) + ".</strong> " + esc(o.en || "") + "</li>"; }).join("") + "</ul>" : "")
          + '</details>';
      }

      var groundTruth = c.kind !== "mcq" && c.truth
        ? '<div class="answer-line"><span class="label">Mô tả gốc</span><span class="val">' + esc(c.truth) + '</span></div>'
        : "";

      var sourceLine = c.kind === "image"
        ? '<div class="source-line">Mã ca: <code>' + esc(c.id) + '</code><br>Nguồn: ' + esc(c.source) + '<br>Giấy phép: ' + esc(c.license) + '</div>'
        : '<div class="source-line">Câu hỏi tự soạn cho nghiên cứu; đáp án đối chiếu giáo trình nhãn khoa chuẩn (AAO BCSC).</div>';

      return '<details class="review-item" data-correct="' + (correct ? "true" : "false") + '" data-answered="' + (answer.chosen ? "true" : "false") + '" data-modality="' + esc(c.modality) + '">'
        + '<summary><span class="num">' + String(index + 1).padStart(2, "0") + '</span>'
        + '<span class="mod">' + esc(c.modalityShort) + '</span>'
        + '<span class="prompt">' + esc(summaryPrompt) + '</span>'
        + verdict
        + '<span class="model-count">' + c.modelsCorrect + "/" + c.modelsRan + ' model đúng</span></summary>'
        + '<div class="review-body">'
        + '<p class="q">' + esc(c.question) + '</p>'
        + englishHTML + imageHTML
        + '<div class="answer-grid">'
        + '<div class="answer-line"><span class="label">Bạn chọn</span><span class="val ' + (correct ? "ok" : "no") + '">' + esc(chosenText) + '</span></div>'
        + '<div class="answer-line"><span class="label">Đáp án</span><span class="val ok">' + esc(correctOption.text || c.answer) + '</span></div>'
        + groundTruth
        + '</div>'
        + '<div class="option-results">' + optionsHTML + '</div>'
        + '<div><p class="small muted" style="margin-bottom:6px;font-weight:700">Các mô hình AI ở câu này</p><div class="model-chips">' + modelChips + '</div></div>'
        + sourceLine
        + '</div></details>';
    }).join("");

    setHTML($("#review-list"), items);

    var modalities = [];
    result.answers.forEach(function (a) {
      var c = CASES[a.id];
      if (c && modalities.indexOf(c.modality) === -1) modalities.push(c.modality);
    });
    var select = $("#modality-filter");
    if (select) {
      select.innerHTML = '<option value="all">Mọi loại ca</option>' + modalities.map(function (m) {
        var first = DATA.cases.find(function (c) { return c.modality === m; });
        return '<option value="' + esc(m) + '">' + esc(first ? first.modalityVi : m) + '</option>';
      }).join("");
    }

    var state = { verdict: "all", modality: "all" };
    function applyFilter() {
      var visible = 0;
      var wanted = state.verdict === "wrong" ? "false" : state.verdict === "right" ? "true" : null;
      $$(".review-item", $("#review-list")).forEach(function (el) {
        var show = (wanted === null || el.getAttribute("data-correct") === wanted)
          && (state.modality === "all" || el.getAttribute("data-modality") === state.modality);
        el.hidden = !show;
        if (show) visible += 1;
      });
      var empty = $("#review-empty");
      if (empty) empty.classList.toggle("hidden", visible > 0);
    }

    $$("[data-filter]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.verdict = button.getAttribute("data-filter");
        $$("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", b === button ? "true" : "false"); });
        applyFilter();
      });
    });
    if (select) {
      select.addEventListener("change", function () {
        state.modality = select.value;
        applyFilter();
      });
    }
    $("#review-list").addEventListener("click", function (event) {
      var zoom = event.target.closest ? event.target.closest("[data-zoom]") : null;
      if (zoom && window.openQuizImage) {
        event.preventDefault();
        window.openQuizImage(zoom.getAttribute("data-zoom"), zoom.getAttribute("data-caption"));
      }
    });
    applyFilter();
  }

  function setupSaveCard(result) {
    var nameInput = $("#player-name");
    var hospitalInput = $("#player-hospital");
    var consentInput = $("#player-consent");
    var status = $("#save-status");
    var button = $("#save-identity");
    var modeTag = $("#save-mode");

    if (nameInput) nameInput.value = result.name || "";
    if (hospitalInput) hospitalInput.value = result.hospital || "";
    if (consentInput) consentInput.checked = Boolean(result.consent);
    if (modeTag) modeTag.textContent = result.consent && result.name ? "Công khai tên" : "Ẩn danh";
    if (status) {
      var alreadySaved = Boolean(submissionsMap()[result.id]);
      if (result.consent && result.name) {
        status.textContent = alreadySaved
          ? "Tên của bạn đã được lưu. Bảng xếp hạng công khai sẽ cập nhật sau lần tổng hợp tiếp theo."
          : "Tên của bạn đã được lưu trên thiết bị này.";
      } else if (alreadySaved) {
        status.textContent = "Kết quả đã được lưu ẩn danh. Nhập tên nếu bạn muốn xuất hiện trên bảng xếp hạng.";
      } else {
        status.textContent = firebaseReady()
          ? "Kết quả đang được lưu ẩn danh. Nhập tên nếu bạn muốn xuất hiện trên bảng xếp hạng."
          : "Chưa cấu hình Firestore: kết quả và tên chỉ lưu trên thiết bị này.";
      }
    }

    function updateTag() {
      if (!modeTag) return;
      modeTag.textContent = consentInput && consentInput.checked && nameInput && nameInput.value.trim()
        ? "Công khai tên" : "Ẩn danh";
    }
    if (consentInput) consentInput.addEventListener("change", updateTag);
    if (nameInput) nameInput.addEventListener("input", updateTag);

    var form = $("#save-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = nameInput ? nameInput.value.trim() : "";
      var hospital = hospitalInput ? hospitalInput.value.trim() : "";
      var consent = consentInput ? consentInput.checked : false;
      if (consent && !name) {
        if (status) {
          status.textContent = "Hãy nhập tên hiển thị, hoặc bỏ tick đồng ý để giữ ẩn danh.";
          status.classList.add("error");
        }
        if (nameInput) nameInput.focus();
        return;
      }

      var identity = { name: consent ? name : "", hospital: consent ? hospital : "", consent: consent };
      result.name = identity.name;
      result.hospital = identity.hospital;
      result.consent = identity.consent;
      writeJSON(STORAGE.result, result);
      updateLocalHistoryIdentity(result, identity);
      if (modeTag) modeTag.textContent = identity.consent && identity.name ? "Công khai tên" : "Ẩn danh";
      if (status) status.classList.remove("error");

      if (!firebaseReady()) {
        if (status) status.textContent = identity.consent && identity.name
          ? "Đã lưu trên thiết bị này. Tên sẽ hiện trong thống kê cục bộ; chưa gửi lên máy chủ vì Firestore chưa được cấu hình."
          : "Đã lưu ẩn danh trên thiết bị này.";
        showToast("Đã lưu trên thiết bị này");
        return;
      }

      if (button) button.disabled = true;
      if (status) status.textContent = "Đang gửi…";
      autoSubmitPromise.finally(function () {
        var docId = submissionsMap()[result.id];
        var action = docId
          ? updateIdentityDoc(docId, identity)
          : createResultDoc(result, identity).then(function (newId) { saveSubmission(result.id, newId); });
        return action.then(function () {
          if (status) status.textContent = identity.consent && identity.name
            ? "Đã lưu tên. Kết quả sẽ xuất hiện trên bảng xếp hạng sau khi quản trị viên cập nhật thống kê công khai."
            : "Đã lưu ẩn danh. Tên đã được gỡ khỏi bảng xếp hạng.";
          showToast("Đã lưu kết quả");
        }).catch(function () {
          if (status) {
            status.textContent = "Không gửi được lên máy chủ. Kết quả vẫn được lưu trên thiết bị này.";
            status.classList.add("error");
          }
        });
      }).finally(function () {
        if (button) button.disabled = false;
      });
    });
  }

  var autoSubmitPromise = Promise.resolve();

  function autoSubmit(result) {
    if (!firebaseReady()) return;
    if (submissionsMap()[result.id]) return;
    autoSubmitPromise = createResultDoc(result, { name: "", hospital: "", consent: false })
      .then(function (docId) {
        saveSubmission(result.id, docId);
        var status = $("#save-status");
        if (status && !status.classList.contains("error")) {
          status.textContent = "Kết quả đã được lưu ẩn danh. Nhập tên nếu bạn muốn xuất hiện trên bảng xếp hạng.";
        }
      })
      .catch(function () {
        var status = $("#save-status");
        if (status) {
          status.textContent = "Chưa gửi được kết quả lên máy chủ. Kết quả vẫn nằm trên thiết bị này.";
          status.classList.add("error");
        }
      });
  }

  function setupResultActions(result, player) {
    var share = $("#share-result");
    if (share) {
      share.addEventListener("click", function () {
        var text = "Tôi đúng " + player.total.correct + "/" + player.total.ran + " (" + fmtPct(player.total.correct, player.total.ran) + ") trong quiz \"Đấu với AI\" — MedGemma 2 nhãn khoa. Bạn thử xem: " + window.location.href.replace(/result\.html.*/, "index.html");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { showToast("Đã sao chép kết quả"); })
            .catch(function () { window.prompt("Sao chép kết quả:", text); });
        } else {
          window.prompt("Sao chép kết quả:", text);
        }
      });
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Stats                                                                  */
  /* ---------------------------------------------------------------------- */

  function localAggregate(mode) {
    var total = totalForMode(mode);
    var history = readJSON(STORAGE.history, []);
    if (!Array.isArray(history)) history = [];
    var rows = history.filter(function (item) {
      return item && item.mode === mode && typeof item.score === "number" && typeof item.total === "number" && item.total > 0;
    });
    var n = rows.length;
    var avgScore = n ? rows.reduce(function (sum, item) { return sum + item.score; }, 0) / n : 0;
    var avgPct = n ? rows.reduce(function (sum, item) { return sum + pct(item.score, item.total); }, 0) / n : 0;
    var dist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    rows.forEach(function (item) {
      var bin = Math.min(9, Math.max(0, Math.floor(pct(item.score, item.total) / 10)));
      dist[bin] += 1;
    });

    var bestByName = {};
    rows.forEach(function (item) {
      if (!item.consent || !item.name) return;
      var key = (item.name + "|" + (item.hospital || "")).toLowerCase();
      var candidate = {
        name: item.name,
        hospital: item.hospital || "",
        score: item.score,
        total: item.total,
        durationSec: item.durationSec || 0,
        at: item.at || ""
      };
      var old = bestByName[key];
      if (!old || candidate.score > old.score || (candidate.score === old.score && candidate.durationSec < old.durationSec)) {
        bestByName[key] = candidate;
      }
    });
    var leaderboard = Object.keys(bestByName).map(function (key) { return bestByName[key]; })
      .sort(function (a, b) {
        return b.score - a.score || a.durationSec - b.durationSec || String(a.at).localeCompare(String(b.at));
      }).slice(0, 10);

    return {
      n: n,
      avgScore: avgScore,
      avgPct: avgPct,
      dist: dist,
      leaderboard: leaderboard,
      top: leaderboard[0] || null,
      total: total
    };
  }

  function normalizeRemote(raw, mode) {
    var total = totalForMode(mode);
    var dist = Array.isArray(raw.dist) ? raw.dist.map(Number) : [];
    while (dist.length < 10) dist.push(0);
    dist = dist.slice(0, 10);
    var leaderboard = Array.isArray(raw.leaderboard) ? raw.leaderboard.filter(function (row) {
      return row && row.name;
    }).map(function (row) {
      return {
        name: String(row.name).slice(0, 40),
        hospital: String(row.hospital || "").slice(0, 60),
        score: Number(row.score) || 0,
        total: Number(row.total) || total,
        durationSec: Number(row.durationSec) || 0,
        at: row.at || ""
      };
    }).slice(0, 10) : [];
    return {
      n: Number(raw.n) || 0,
      avgScore: Number(raw.avg) || 0,
      avgPct: Number(raw.avgPct) || 0,
      dist: dist,
      leaderboard: leaderboard,
      top: leaderboard[0] || null,
      total: total
    };
  }

  function initStats() {
    var mode = "mini";
    var remoteCache = null;
    var remotePromise = null;

    function getRemote() {
      if (!firebaseReady()) return Promise.resolve(null);
      if (remoteCache) return Promise.resolve(remoteCache);
      if (!remotePromise) {
        remotePromise = fetchPublicStats().then(function (doc) {
          remoteCache = doc;
          return doc;
        }).catch(function () { return null; });
      }
      return remotePromise;
    }

    function setSource(remote, updatedAt) {
      var source = $("#data-source");
      var updated = $("#data-updated");
      if (source) {
        source.textContent = remote ? "Firestore công khai" : (firebaseReady() ? "Không tải được Firestore — dùng dữ liệu thiết bị" : "Dữ liệu trên thiết bị này");
        source.className = "tag " + (remote ? "teal" : "");
      }
      if (updated) updated.textContent = updatedAt ? "Cập nhật " + fmtDateTime(updatedAt) : "Chưa kết nối máy chủ";
      var privacy = $("#privacy-note");
      if (privacy) {
        privacy.innerHTML = remote
          ? "Số liệu đọc từ tài liệu tổng hợp <code>public/stats</code> do quản trị viên cập nhật. Client không đọc toàn bộ collection kết quả và không thấy tên của người không đồng ý."
          : (firebaseReady()
            ? "Không tải được tài liệu tổng hợp công khai, nên trang đang dùng các bài đã làm trên <strong>thiết bị này</strong>. Khi Firestore hoạt động, số liệu sẽ được tổng hợp từ máy chủ."
            : "Chưa cấu hình Firestore, nên trang chỉ thống kê các bài đã làm trên <strong>thiết bị này</strong>. Khi triển khai công khai, số liệu đọc từ <code>public/stats</code>; client không đọc toàn bộ collection kết quả.");
      }
    }

    function render(mode) {
      var total = totalForMode(mode);
      var aiBoard = DATA.scoreboards[mode];
      var buttons = $$("[data-mode]");
      buttons.forEach(function (button) {
        var active = button.getAttribute("data-mode") === mode;
        button.setAttribute("aria-selected", active ? "true" : "false");
      });
      var panel = $("#stats-panel");
      if (panel) panel.setAttribute("aria-labelledby", mode === "full" ? "tab-full" : "tab-mini");

      var bestModel = DATA.models.map(function (model) {
        var s = aiBoard.models[model.id];
        return { model: model, s: s, p: pct(s.total.correct, s.total.ran) };
      }).filter(function (row) { return row.s.total.ran === total; })
        .sort(function (a, b) { return b.p - a.p; })[0];

      getRemote().then(function (doc) {
        var raw = doc && doc[mode] ? doc[mode] : null;
        var remote = Boolean(raw);
        var data = raw ? normalizeRemote(raw, mode) : localAggregate(mode);
        setSource(remote, doc && doc.updatedAt);

        var top = data.top;
        setHTML($("#stats-cards"), ''
          + '<div class="stat-big"><div class="label">Người đã làm</div><div class="value">' + data.n + '</div><div class="sub">' + (remote ? "lượt công khai" : "lượt trên thiết bị") + '</div></div>'
          + '<div class="stat-big"><div class="label">Điểm trung bình</div><div class="value">' + (data.n ? data.avgScore.toFixed(1) : "—") + '</div><div class="sub">' + (data.n ? data.avgPct.toFixed(1) + "% · trên " + total + " câu" : "chưa có dữ liệu") + '</div></div>'
          + '<div class="stat-big"><div class="label">Điểm cao nhất</div><div class="value">' + (top ? top.score : "—") + '</div><div class="sub">' + (top ? esc(top.name) + " · " + top.score + "/" + top.total : "chưa có tên công khai") + '</div></div>'
          + '<div class="stat-big"><div class="label">AI mạnh nhất</div><div class="value">' + (bestModel ? bestModel.s.total.correct : "—") + '</div><div class="sub">' + (bestModel ? esc(bestModel.model.name) + " · " + fmtPct(bestModel.s.total.correct, bestModel.s.total.ran) : "—") + '</div></div>');

        var maxBin = Math.max.apply(null, data.dist.concat([1]));
        var histogram = data.dist.map(function (count, i) {
          var height = count ? Math.max(3, (count / maxBin) * 100) : 0;
          return '<div class="hist-col"><span class="count" style="bottom:calc(' + height + '% + 3px)">' + (count || "") + '</span>'
            + '<span class="bar" style="--h:' + height.toFixed(1) + '"></span></div>';
        }).join("");
        setHTML($("#histogram"), histogram);
        setHTML($("#hist-labels"), [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map(function (v, i) {
          return '<span>' + v + "</span>";
        }).join(""));
        setHTML($("#hist-sample"), data.n ? data.n + " bài" : "Chưa có dữ liệu");

        var lb = data.leaderboard.length
          ? data.leaderboard.map(function (row, i) {
            return '<div class="lb-row"><span class="rank">' + (i + 1) + '</span>'
              + '<span class="who"><strong>' + esc(row.name) + '</strong><small>' + esc(row.hospital || "Không ghi nơi công tác") + '</small></span>'
              + '<span class="score">' + row.score + "/" + row.total + '</span>'
              + '<span class="time">' + fmtTime(row.durationSec) + '</span></div>';
          }).join("")
          : '<div class="empty">Chưa có ai đồng ý hiển thị tên. Hãy làm bài và tick đồng ý nếu bạn muốn xuất hiện ở đây.</div>';
        setHTML($("#leaderboard"), lb);

        var aiRows = DATA.models.map(function (model) {
          var s = aiBoard.models[model.id];
          var isF = model.id === "F";
          return '<tr><td><span class="tag">' + esc(model.short) + '</span></td><td><strong>' + esc(model.name) + '</strong><br><span class="small muted">' + esc(model.desc) + '</span></td>'
            + '<td class="num">' + s.image.correct + "/" + s.image.ran + '</td>'
            + '<td class="num">' + (isF ? "—" : s.text.correct + "/" + s.text.ran) + '</td>'
            + '<td class="num"><strong>' + (isF ? s.image.correct + "/" + s.image.ran + "*" : s.total.correct + "/" + s.total.ran) + '</strong></td></tr>';
        }).join("");
        setHTML($("#stats-ai-table"), aiRows);
        setHTML($("#stats-ai-note"), "F chỉ chạy 95 ca ảnh. Với " + (mode === "full" ? "full test" : "mini test") + ", các nhánh A–E chạy đủ " + total + " ca; F được tính trên " + aiBoard.nImage + " ca ảnh.");
      });

      var myResult = readJSON(STORAGE.result, null);
      var myLink = $("#my-result-link");
      if (myLink) myLink.hidden = !myResult;
    }

    $$("[data-mode]").forEach(function (button) {
      button.addEventListener("click", function () {
        mode = button.getAttribute("data-mode");
        render(mode);
      });
    });
    render(mode);
  }

  /* ---------------------------------------------------------------------- */
  /* About                                                                  */
  /* ---------------------------------------------------------------------- */

  function initAbout() {
    var counts = DATA.licenses.counts || {};
    var chips = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).map(function (license) {
      return '<span class="tag">' + esc(license) + " · " + counts[license] + '</span>';
    }).join("");
    setHTML($("#license-summary"), '<div class="chips">' + chips + '</div>');

    var risky = DATA.licenses.riskyCases || [];
    if (!risky.length) {
      setHTML($("#license-risky"), '<tr><td colspan="3">Không có ca nào bị đánh dấu.</td></tr>');
      return;
    }
    setHTML($("#license-risky"), risky.map(function (row) {
      return '<tr><td><code>' + esc(row.id) + '</code></td><td>' + esc(row.license) + '</td><td>'
        + (row.sourceUrl ? '<a href="' + esc(row.sourceUrl) + '" target="_blank" rel="noopener">' + esc(row.source) + '</a>' : esc(row.source))
        + '</td></tr>';
    }).join(""));
  }

  /* ---------------------------------------------------------------------- */
  /* Boot                                                                   */
  /* ---------------------------------------------------------------------- */

  function init() {
    var year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
    setupLightbox();

    var page = document.body.getAttribute("data-page");
    if (page === "home") initHome();
    else if (page === "quiz") initQuiz();
    else if (page === "result") initResult();
    else if (page === "stats") initStats();
    else if (page === "about") initAbout();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
