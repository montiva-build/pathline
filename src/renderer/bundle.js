(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // src/shared/week.js
  var require_week = __commonJS({
    "src/shared/week.js"(exports, module) {
      "use strict";
      var DAY_NAMES = ["\u0627\u0644\u0633\u0628\u062A", "\u0627\u0644\u0623\u062D\u062F", "\u0627\u0644\u0627\u062B\u0646\u064A\u0646", "\u0627\u0644\u062B\u0644\u0627\u062B\u0627\u0621", "\u0627\u0644\u0623\u0631\u0628\u0639\u0627\u0621", "\u0627\u0644\u062E\u0645\u064A\u0633", "\u0627\u0644\u062C\u0645\u0639\u0629"];
      var MONTHS = ["\u064A\u0646\u0627\u064A\u0631", "\u0641\u0628\u0631\u0627\u064A\u0631", "\u0645\u0627\u0631\u0633", "\u0623\u0628\u0631\u064A\u0644", "\u0645\u0627\u064A\u0648", "\u064A\u0648\u0646\u064A\u0648", "\u064A\u0648\u0644\u064A\u0648", "\u0623\u063A\u0633\u0637\u0633", "\u0633\u0628\u062A\u0645\u0628\u0631", "\u0623\u0643\u062A\u0648\u0628\u0631", "\u0646\u0648\u0641\u0645\u0628\u0631", "\u062F\u064A\u0633\u0645\u0628\u0631"];
      function pad(n) {
        return String(n).padStart(2, "0");
      }
      function ymd(d) {
        return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
      }
      function parseYmd(s) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
        if (!m) return null;
        const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        return isNaN(d.getTime()) ? null : d;
      }
      function dayIndex(d) {
        return (d.getDay() + 1) % 7;
      }
      function startOfWeek(date) {
        const d = new Date(date.getTime());
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - dayIndex(d));
        return d;
      }
      function weekKeyOf(date) {
        return ymd(startOfWeek(date));
      }
      function weekDates(key) {
        const start = parseYmd(key) || startOfWeek(/* @__PURE__ */ new Date());
        const out = [];
        for (let i = 0; i < 7; i++) {
          const d = new Date(start.getTime());
          d.setDate(start.getDate() + i);
          out.push(d);
        }
        return out;
      }
      function shiftWeek2(key, delta) {
        const start = parseYmd(key) || startOfWeek(/* @__PURE__ */ new Date());
        start.setDate(start.getDate() + delta * 7);
        return ymd(start);
      }
      function weekLabel(key) {
        const dates = weekDates(key);
        const a = dates[0], b = dates[6];
        if (a.getMonth() === b.getMonth()) return a.getDate() + " \u2013 " + b.getDate() + " " + MONTHS[b.getMonth()] + " " + b.getFullYear();
        if (a.getFullYear() !== b.getFullYear()) {
          return a.getDate() + " " + MONTHS[a.getMonth()] + " " + a.getFullYear() + " \u2013 " + b.getDate() + " " + MONTHS[b.getMonth()] + " " + b.getFullYear();
        }
        return a.getDate() + " " + MONTHS[a.getMonth()] + " \u2013 " + b.getDate() + " " + MONTHS[b.getMonth()] + " " + b.getFullYear();
      }
      function dayLabel(key, i) {
        const d = weekDates(key)[i];
        return DAY_NAMES[i] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
      }
      function shortDay(key, i) {
        const d = weekDates(key)[i];
        return { name: DAY_NAMES[i], date: d.getDate(), month: MONTHS[d.getMonth()], year: d.getFullYear(), iso: ymd(d) };
      }
      function formatTime(hhmm) {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
        if (!m) return "";
        let h = Number(m[1]);
        const mm = m[2];
        const suffix = h < 12 ? "\u0635" : "\u0645";
        h = h % 12;
        if (h === 0) h = 12;
        return h + ":" + mm + " " + suffix;
      }
      function normalizeTime(v) {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || "").trim());
        if (!m) return "";
        const h = Number(m[1]), mm = Number(m[2]);
        if (h < 0 || h > 23 || mm < 0 || mm > 59) return "";
        return pad(h) + ":" + pad(mm);
      }
      module.exports = { DAY_NAMES, MONTHS, ymd, parseYmd, dayIndex, startOfWeek, weekKeyOf, weekDates, shiftWeek: shiftWeek2, weekLabel, dayLabel, shortDay, formatTime, normalizeTime };
    }
  });

  // src/renderer/icons.js
  var MARK = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><circle cx="10" cy="50" r="7.5"/><rect x="21" y="44.5" width="32" height="11" rx="5.5"/><path d="M50 22 L88 50 L50 78 Z" stroke="currentColor" stroke-width="12" stroke-linejoin="round"/></svg>';
  function ic(name, size) {
    return '<img class="ico' + (size ? " ico-" + size : "") + '" src="../../assets/icons/' + name + '.svg" alt="" draggable="false">';
  }
  var PLATFORM_BY_ID = { youtube: "platform-youtube", facebook: "platform-facebook", instagram: "platform-instagram", tiktok: "platform-tiktok" };
  var PLATFORM_BY_NAME = { "\u064A\u0648\u062A\u064A\u0648\u0628": "platform-youtube", "\u0641\u064A\u0633\u0628\u0648\u0643": "platform-facebook", "\u0625\u0646\u0633\u062A\u062C\u0631\u0627\u0645": "platform-instagram", "\u0627\u0646\u0633\u062A\u062C\u0631\u0627\u0645": "platform-instagram", "\u062A\u064A\u0643 \u062A\u0648\u0643": "platform-tiktok" };
  function platformIcon(platform) {
    if (!platform) return "add-platform";
    return PLATFORM_BY_ID[platform.id] || PLATFORM_BY_NAME[String(platform.name || "").trim()] || "add-platform";
  }
  function typeIcon(type) {
    const name = String(type && type.name || "").trim();
    const id = String(type && type.id || "");
    if (/شورت|short/i.test(name) || /short/i.test(id)) return "type-shorts";
    if (/طويل|long/i.test(name) || /long/i.test(id)) return "type-long-video";
    return "type-post";
  }
  function montageIcon(state) {
    if (state === "done") return "montage-done";
    if (state === "progress") return "montage-progress";
    return "montage-none";
  }
  var I = {
    play: '<svg viewBox="0 0 16 16"><path d="M5 3.4l7.2 4.6L5 12.6z"/></svg>',
    send: '<svg viewBox="0 0 16 16"><path d="M2.6 8h10.2M9.2 4.4L12.8 8l-3.6 3.6"/></svg>',
    copy: '<svg viewBox="0 0 16 16"><rect x="5.4" y="5.4" width="8" height="8" rx="1.4"/><path d="M10.6 5.4V3.8A1.4 1.4 0 0 0 9.2 2.4H3.8A1.4 1.4 0 0 0 2.4 3.8v5.4a1.4 1.4 0 0 0 1.4 1.4h1.6"/></svg>',
    tick: '<svg viewBox="0 0 16 16"><path d="M3.2 8.4l3.1 3.1 6.5-6.9"/></svg>',
    image: '<svg viewBox="0 0 16 16"><rect x="2.4" y="3.2" width="11.2" height="9.6" rx="1.6"/><path d="M2.6 10.4l3.2-3 2.4 2.2 2-1.8 3.2 2.8"/></svg>',
    key: '<svg viewBox="0 0 16 16"><circle cx="5.6" cy="8" r="2.6"/><path d="M8.2 8H13.4M11.4 8v2M13.4 8v1.6"/></svg>'
  };

  // src/renderer/app.js
  var import_week4 = __toESM(require_week());

  // src/renderer/views/week.js
  var import_week = __toESM(require_week());
  var MONTAGE_LABEL = { none: "\u0644\u0645 \u064A\u0628\u062F\u0623", progress: "\u0642\u064A\u062F \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C", done: "\u062A\u0645 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C" };
  function pillFor(day) {
    if (!day || !day.topic) return '<span class="pill empty">' + ic("another-idea", "xs") + "\u0641\u0627\u0636\u064A</span>";
    return '<span class="pill ' + day.montage + '">' + ic(montageIcon(day.montage), "xs") + MONTAGE_LABEL[day.montage] + "</span>" + (day.published ? '<span class="pill published">' + ic("check", "xs") + "\u062A\u0645 \u0627\u0644\u0646\u0634\u0631</span>" : "");
  }
  function rowMarks(day, i) {
    if (!day || !day.topic) return "";
    const montageOn = day.montage === "done";
    const pubOn = !!day.published;
    return '<span class="wacts"><button class="wact' + (montageOn ? " on" : "") + '" data-act="toggle-montage" data-num="' + i + '" title="\u0639\u0644\u0651\u0645 \u0625\u0646 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C \u062E\u0644\u0635"><span class="tick">' + I.tick + '</span>\u062A\u0645 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C</button><button class="wact pub' + (pubOn ? " on" : "") + '" data-act="toggle-publish" data-num="' + i + '" title="\u0639\u0644\u0651\u0645 \u0625\u0646 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0627\u062A\u0646\u0634\u0631"><span class="tick">' + I.tick + "</span>\u062A\u0645 \u0627\u0644\u0646\u0634\u0631</button></span>";
  }
  function renderWeek() {
    const wrap = document.getElementById("week-panel");
    const c = ctx();
    if (!c.channel) {
      wrap.innerHTML = '<div class="panel"><div class="panel-head"><h2>\u062E\u0637\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639</h2></div><div class="empty-state"><div class="empty-ico">' + ic(platformIcon(c.platform), "lg") + '</div><div class="big">\u0645\u0641\u064A\u0634 \u0642\u0646\u0627\u0629 \u0628\u0639\u062F</div><p>\u0623\u0636\u0641 \u0642\u0646\u0627\u0629 \u0644\u0644\u0645\u0646\u0635\u0629 \u062F\u064A \u0648\u0627\u062E\u062A\u0627\u0631 \u0644\u0648\u062C\u0648\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0627\u0644\u062E\u0637\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0628\u062A\u0627\u0639\u062A\u0647\u0627 \u0647\u062A\u0638\u0647\u0631 \u0647\u0646\u0627.</p></div></div>';
      return;
    }
    const days = daysFor(c.channel, c.type, S.weekKey);
    const filled = days.filter((d) => d && d.topic).length;
    const empty = 7 - filled;
    const prevList = wrap.querySelector(".week-list");
    const keepTop = prevList ? prevList.scrollTop : 0;
    wrap.innerHTML = '<div class="panel week-panel"><div class="panel-head"><h2>\u062E\u0637\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639</h2><span class="sub">' + filled + " \u0645\u0646\u0634\u0648\u0631\u0627\u062A" + (empty ? " \xB7 " + empty + " \u0641\u0627\u0636\u064A" : "") + '</span></div><div class="week-list">' + days.map((d, i) => {
      const sd = import_week.default.shortDay(S.weekKey, i);
      const state = !d || !d.topic ? "empty" : d.montage;
      return '<div class="wrow' + (i === S.selectedDay ? " selected" : "") + '" data-act="day" data-num="' + i + '" data-state="' + state + '" data-pub="' + (d && d.published ? "1" : "0") + '"><span class="wrow-top"><span class="wday">' + esc(sd.name) + " " + sd.date + " " + esc(sd.month) + " " + sd.year + '</span></span><span class="wtitle' + (d && d.topic ? "" : " empty") + '">' + (d && d.topic ? esc(d.topic) : "\u0644\u0633\u0647 \u0641\u0627\u0636\u064A \u2014 \u0645\u062D\u062A\u0627\u062C \u0645\u0648\u0636\u0648\u0639") + "</span>" + (d && d.more && d.more.length ? d.more.map((m) => '<span class="wtitle extra">+ ' + esc(m.topic) + "</span>").join("") : "") + '<span class="wmeta-row">' + (d && d.topic ? '<span class="wmeta">' + esc(kindTag(c.platform, c.type)) + (d.videoType ? " \xB7 " + esc(videoTypeName(d.videoType)) : "") + (d.duration ? " \xB7 " + esc(d.duration) : "") + "</span>" : '<span class="wmeta">' + esc(kindTag(c.platform, c.type)) + "</span>") + rowMarks(d, i) + '</span><span class="wrow-side"><span class="wtime">' + ic("publish-time", "xs") + (d ? esc(import_week.default.formatTime(d.time)) : "\u2014") + "</span>" + pillFor(d) + "</span></div>";
    }).join("") + "</div></div>";
    const list = wrap.querySelector(".week-list");
    const panel = wrap.querySelector(".week-panel");
    if (list && panel) {
      list.scrollTop = keepTop;
      const upd = () => panel.classList.toggle("at-end", list.scrollTop + list.clientHeight >= list.scrollHeight - 4);
      list.addEventListener("scroll", upd, { passive: true });
      window.addEventListener("resize", upd);
      upd();
      requestAnimationFrame(upd);
    }
  }
  var VT_LABEL = { shorts: "\u0634\u0648\u0631\u062A\u0633", reels: "\u0631\u064A\u0644\u0632", long: "\u0641\u064A\u062F\u064A\u0648 \u0637\u0648\u064A\u0644" };
  function videoTypeName(v) {
    return VT_LABEL[v] || "";
  }
  function stepBtn(day, key, label, index) {
    const on = !!(day.steps && day.steps[key]);
    return '<button class="step' + (on ? " on" : "") + '" data-act="toggle-step" data-step="' + key + '" data-num="' + index + '"><span class="tick">' + I.tick + "</span>" + label + "</button>";
  }
  function renderDay() {
    const wrap = document.getElementById("day-panel");
    const c = ctx();
    if (!c.channel) {
      wrap.innerHTML = '<div class="panel"><div class="empty-state"><div class="empty-ico">' + ic("add-channel", "lg") + '</div><div class="big">\u0627\u0628\u062F\u0623 \u0628\u0642\u0646\u0627\u0629</div><p>\u0643\u0644 \u0642\u0646\u0627\u0629 \u0644\u064A\u0647\u0627 \u062E\u0637\u0629 \u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0645\u0633\u062A\u0642\u0644\u0629. \u0623\u0636\u0641 \u0627\u0633\u0645 \u0627\u0644\u0642\u0646\u0627\u0629 \u0648\u0627\u0644\u0648\u062C\u0648 \u0628\u062A\u0627\u0639\u0647\u0627\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0646\u0642\u062F\u0631 \u0646\u0638\u0628\u0637 \u0627\u0644\u0623\u0633\u0628\u0648\u0639.</p><button class="btn primary" data-act="add-channel">' + ic("add-channel", "sm") + " \u0623\u0636\u0641 \u0642\u0646\u0627\u0629</button></div></div>";
      return;
    }
    const days = daysFor(c.channel, c.type, S.weekKey);
    const d = days[S.selectedDay];
    const i = S.selectedDay;
    const sd = import_week.default.shortDay(S.weekKey, i);
    const crumb = esc(c.platform.name) + ' <span style="opacity:.5">\u203A</span> <b>' + esc(c.channel.name) + '</b> <span style="opacity:.5">\u203A</span> <b>' + esc(c.type && c.type.name || "") + "</b>";
    const dateLine = '<div class="day-date">' + esc(sd.name) + " " + sd.date + " " + esc(sd.month) + " " + sd.year + "</div>";
    if (!d || !d.topic) {
      wrap.innerHTML = '<div class="panel day-card"><div class="day-head"><div style="flex:1"><div class="day-crumb">' + crumb + "</div>" + dateLine + '</div></div><div class="day-body"><div class="empty-state"><div class="empty-ico">' + ic("assistant", "lg") + '</div><div class="big">\u0627\u0644\u064A\u0648\u0645 \u062F\u0647 \u0645\u062D\u062A\u0627\u062C \u0645\u0648\u0636\u0648\u0639</div><p>\u0627\u0643\u062A\u0628 \u0645\u0648\u0636\u0648\u0639 \u0628\u0646\u0641\u0633\u0643\u060C \u0623\u0648 \u0627\u0633\u0623\u0644 \u0627\u0644\u0645\u0633\u0627\u0639\u062F \u064A\u0642\u062A\u0631\u062D \u0641\u0643\u0631\u0629 \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u0642\u0646\u0627\u0629 \u0648\u0627\u0644\u0646\u0648\u0639 \u062F\u0647.</p><div style="display:flex;gap:8px"><button class="btn primary" data-act="add-day" data-num="' + i + '">' + ic("add-channel", "sm") + ' \u0623\u0636\u0641 \u0645\u0648\u0636\u0648\u0639</button><button class="btn ghost" data-act="ask-ai-topic" data-num="' + i + '">' + ic("assistant", "sm") + " \u0627\u0642\u062A\u0631\u062D \u0628\u0627\u0644\u0645\u0633\u0627\u0639\u062F</button></div></div></div></div>";
      return;
    }
    const kind = dayKind(c.platform, c.type);
    const scriptLabel = kind === "video" ? "\u0627\u0644\u0625\u0633\u0643\u0631\u064A\u0628\u062A" : "\u0627\u0644\u0646\u0635 \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0645\u0646\u0634\u0648\u0631";
    const montageClass = d.montage === "done" ? "mint" : d.montage === "progress" ? "amber" : "small";
    const stacked = (d.more || []).map((m, n) => extraCard(m, i, n)).join("");
    wrap.innerHTML = '<div class="panel day-card"><div class="day-head"><div style="flex:1"><div class="day-crumb">' + crumb + "</div>" + dateLine + '</div><span class="day-head-tools"><button class="icon-btn" data-act="edit-day" data-num="' + i + '" title="\u062A\u0639\u062F\u064A\u0644">' + ic("edit", "sm") + '</button><button class="icon-btn danger" data-act="del-day" data-num="' + i + '" title="\u062D\u0630\u0641">' + ic("delete", "sm") + '</button></span></div><div class="day-body"><div class="day-hero"><div class="poster"><div class="play">' + I.play + "</div>" + (d.format ? '<span class="fmt">' + esc(d.format) + "</span>" : "") + '</div><div class="day-title-wrap"><h2 class="day-title">' + esc(d.topic) + '</h2><div class="day-tags"><span class="tag">' + esc(kindTag(c.platform, c.type)) + "</span>" + (d.videoType ? '<span class="tag ghost">' + esc(videoTypeName(d.videoType)) + "</span>" : "") + (d.format ? '<span class="tag ghost">' + esc(d.format) + "</span>" : "") + '<span class="tag ' + (d.published ? "mint" : montageClass) + '">' + (d.published ? "\u062A\u0645 \u0627\u0644\u0646\u0634\u0631" : MONTAGE_LABEL[d.montage]) + '</span></div></div></div><div class="script-section"><div class="script-head"><h3>' + scriptLabel + '</h3><span class="script-time">' + ic("publish-time", "xs") + esc(import_week.default.formatTime(d.time)) + '</span></div><div class="script-body">' + (d.script ? esc(d.script) : '<span class="script-empty">\u0644\u0633\u0647 \u0645\u0641\u064A\u0634 ' + scriptLabel + " \u2014 \u0627\u0643\u062A\u0628\u0647 \u0645\u0646 \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0648\u0636\u0648\u0639.</span>") + "</div>" + (kind === "post" && d.image ? '<div class="post-image"><img src="plogo://local/' + esc(d.image) + '" alt=""></div>' : "") + "</div>" + (d.description ? '<div class="section day-desc"><h3>\u0627\u0644\u0648\u0635\u0641</h3><div class="desc-box">' + esc(d.description) + "</div></div>" : "") + (d.titles && d.titles.length ? '<div class="section"><h3>\u0639\u0646\u0627\u0648\u064A\u0646 \u0645\u0642\u062A\u0631\u062D\u0629</h3><div class="materials">' + d.titles.map((t) => '<span class="mat title-mat">' + esc(t) + "</span>").join("") + "</div></div>" : "") + (d.tags && d.tags.length ? '<div class="section"><h3>\u0627\u0644\u062A\u0627\u062C\u0632</h3><div class="materials">' + d.tags.map((t) => '<span class="mat tag-mat">#' + esc(t) + "</span>").join("") + "</div></div>" : "") + '<div class="progress-wrap"><div class="progress-top"><span>\u062A\u0642\u062F\u0645 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C</span><b>' + d.progress + '%</b></div><div class="bar"><i style="width:' + d.progress + '%"></i></div></div><div class="section steps-section"><h3>\u0627\u0644\u062E\u0637\u0648\u0627\u062A</h3><div class="pipeline">' + stepBtn(d, "script", "\u0627\u0644\u0633\u0643\u0631\u064A\u0628\u062A", i) + '<span class="step-sep"></span>' + stepBtn(d, "voice", "\u0627\u0644\u0635\u0648\u062A", i) + '<span class="step-sep"></span>' + stepBtn(d, "montage", "\u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C", i) + '<span class="step-sep"></span>' + stepBtn(d, "schedule", "\u0627\u0644\u062C\u062F\u0648\u0644\u0629", i) + "</div></div>" + stacked + '</div><div class="day-actions">' + (d.montage !== "done" ? '<button class="btn' + (d.published ? "" : " primary") + '" data-act="set-montage" data-state="done" data-num="' + i + '">' + ic("check", "sm") + " \u0627\u0639\u062A\u0645\u062F \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C</button>" : '<button class="btn ghost" data-act="set-montage" data-state="progress" data-num="' + i + '">\u0631\u062C\u0651\u0639 \u0644\u0642\u064A\u062F \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C</button>') + '<button class="btn' + (d.published ? " on" : d.montage === "done" ? " primary" : " ghost") + '" data-act="set-publish" data-state="' + (d.published ? "false" : "true") + '" data-num="' + i + '" title="' + (d.published ? "\u0627\u0644\u063A\u064A \u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0646\u0634\u0631" : "\u0639\u0644\u0651\u0645 \u0625\u0646 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0627\u062A\u0646\u0634\u0631") + '">' + ic(d.published ? "check" : "publish-time", "sm") + ' \u062A\u0645 \u0627\u0644\u0646\u0634\u0631</button><button class="btn ghost" data-act="edit-day" data-num="' + i + '">' + ic("edit", "sm") + ' \u062A\u0639\u062F\u064A\u0644</button><button class="btn ghost" data-act="move-day" data-num="' + i + '">' + ic("postpone", "sm") + " \u062A\u0623\u062C\u064A\u0644</button></div></div>";
  }
  function extraCard(m, i, n) {
    return '<div class="day-extra"><div class="extra-head"><span class="tag">' + (m.videoType ? esc(videoTypeName(m.videoType)) : "\u0645\u0648\u0636\u0648\u0639") + '</span><h3 class="extra-title">' + esc(m.topic) + '</h3><span class="extra-tools"><button class="icon-btn" data-act="edit-extra" data-num="' + i + '" data-extra="' + n + '" title="\u062A\u0639\u062F\u064A\u0644">' + ic("edit", "xs") + '</button><button class="icon-btn danger" data-act="del-extra" data-num="' + i + '" data-extra="' + n + '" title="\u062D\u0630\u0641">' + ic("delete", "xs") + '</button></span></div><div class="extra-script">' + (m.script ? esc(m.script) : '<span class="script-empty">\u0645\u0641\u064A\u0634 \u0625\u0633\u0643\u0631\u064A\u0628\u062A \u0644\u0633\u0647.</span>') + '</div><div class="extra-marks"><button class="wact' + (m.montage === "done" ? " on" : "") + '" data-act="toggle-extra-montage" data-num="' + i + '" data-extra="' + n + '"><span class="tick">' + I.tick + '</span>\u062A\u0645 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C</button><button class="wact' + (m.published ? " on" : "") + '" data-act="toggle-extra-publish" data-num="' + i + '" data-extra="' + n + '"><span class="tick">' + I.tick + "</span>\u062A\u0645 \u0627\u0644\u0646\u0634\u0631</button></div></div>";
  }

  // src/renderer/views/assistant.js
  var import_week3 = __toESM(require_week());

  // src/renderer/views/modals.js
  var import_week2 = __toESM(require_week());

  // src/renderer/views/settings.js
  function mount(html, sticky) {
    const wrap = document.createElement("div");
    wrap.className = "backdrop";
    if (sticky) wrap.dataset.sticky = "1";
    wrap.innerHTML = html;
    wrap.addEventListener("mousedown", (e) => {
      if (e.target === wrap && !sticky) wrap.remove();
    });
    document.getElementById("overlay-root").appendChild(wrap);
    return wrap;
  }
  function toast(msg, kind) {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = "toast" + (kind ? " " + kind : "");
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity .25s";
    }, 2400);
    setTimeout(() => el.remove(), 2800);
  }
  var PRESETS = [
    { id: "groq", name: "Groq", base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
    { id: "openrouter", name: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "meta-llama/llama-3.3-70b-instruct:free" },
    { id: "nvidia", name: "NVIDIA NIM", base: "https://integrate.api.nvidia.com/v1", model: "meta/llama-3.3-70b-instruct" },
    { id: "together", name: "Together", base: "https://api.together.xyz/v1", model: "meta-llama/Llama-3.3-70B-Instruct-Turbo-Free" },
    { id: "deepseek", name: "DeepSeek", base: "https://api.deepseek.com/v1", model: "deepseek-chat" },
    { id: "mistral", name: "Mistral", base: "https://api.mistral.ai/v1", model: "mistral-large-latest" },
    { id: "cohere", name: "Cohere", base: "https://api.cohere.ai/compatibility/v1", model: "command-r-plus" },
    { id: "custom", name: "\u0645\u062E\u0635\u0635", base: "", model: "" }
  ];
  function aiTab() {
    const ai = S.ai || { providers: [], provider: "gemini" };
    const gem = ai.providers.find((p) => p.id === "gemini") || {};
    const customs = ai.providers.filter((p) => p.id !== "gemini");
    const row = (p) => '<div class="setting-row"><div class="txt"><b>' + esc(p.name) + (ai.provider === p.id ? ' <span class="badge" style="margin-inline-start:6px">\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645</span>' : "") + "</b><span>" + (p.hasKey ? "\u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0641\u0648\u0638 " + esc(p.keyMask || "") + (p.model ? " \xB7 " + esc(p.model) : "") : "\u0645\u0641\u064A\u0634 \u0645\u0641\u062A\u0627\u062D") + (p.baseUrl ? "<br>" + esc(p.baseUrl) : "") + "</span></div>" + (ai.provider !== p.id ? '<button class="mini-btn plain" data-use="' + esc(p.id) + '">\u0627\u0633\u062A\u062E\u062F\u0645\u0647</button>' : "") + (p.id !== "gemini" ? '<button class="icon-mini danger" data-rm="' + esc(p.id) + '">' + ic("delete", "xs") + "</button>" : "") + "</div>";
    return '<div class="modal-body"><div class="field"><label>\u0627\u0644\u0645\u0632\u0648\u062F \u0627\u0644\u062D\u0627\u0644\u064A</label><div class="badge' + (ai.connected ? " wine" : " off") + '">' + (ai.connected ? esc(ai.active.name) + " \u0645\u062A\u0635\u0644" : "\u0645\u0641\u064A\u0634 \u0645\u0632\u0648\u062F \u0645\u062A\u0635\u0644") + '</div></div><div class="section"><h3>Gemini</h3><div class="setting-row"><div class="txt"><b>' + (ai.geminiReady ? "Gemini \u0634\u063A\u0627\u0644 \u0648\u0647\u0648 \u0627\u0644\u0645\u0632\u0648\u062F \u0627\u0644\u0623\u0633\u0627\u0633\u064A" : "\u0627\u0644\u0635\u0642 \u0645\u0641\u062A\u0627\u062D Gemini \u0647\u0646\u0627") + "</b><span>" + (ai.geminiReady ? "\u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u0648\u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0628\u064A\u0634\u062A\u063A\u0644\u0648\u0627 \u0639\u0644\u0649 Gemini\u060C \u0648Groq \u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0644\u0648 \u062D\u0635\u0644 \u062E\u0637\u0623 \u0623\u0648 \u062A\u062C\u0627\u0648\u0632 \u062D\u062F." : "Groq \u0634\u063A\u0627\u0644 \u062F\u0644\u0648\u0642\u062A\u064A \u0643\u0627\u062D\u062A\u064A\u0627\u0637\u064A. \u0644\u0645\u0627 \u062A\u062D\u0637 \u0645\u0641\u062A\u0627\u062D Gemini \u0628\u064A\u0628\u0642\u0649 \u0647\u0648 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0623\u0648\u062A\u0648\u0645\u0627\u062A\u064A\u0643.") + '</span></div><div class="badge' + (ai.geminiReady ? " wine" : " off") + '">' + (ai.geminiReady ? "Gemini" : "Groq") + "</div></div>" + row(gem) + '</div><div class="field"><label for="set-gkey">\u0645\u0641\u062A\u0627\u062D Gemini</label><div class="key-input"><input class="input" id="set-gkey" placeholder="AIza..." autocomplete="off" spellcheck="false"><button class="btn" id="set-gverify">\u0627\u062A\u0623\u0643\u062F</button></div><span class="help" id="set-gmsg">\u0645\u0641\u062A\u0627\u062D \u0645\u062C\u0627\u0646\u064A \u0645\u0646 https://aistudio.google.com/apikey \u2014 \u0627\u0644\u0635\u0642\u0647 \u0647\u0646\u0627 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629\u060C \u0628\u064A\u062A\u062E\u0632\u0646 \u0645\u0634\u0641\u0631 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643\u060C \u0648\u0645\u0634 \u0628\u064A\u062A\u0628\u0639\u062A \u0644\u0623\u064A \u062D\u062F \u063A\u064A\u0631 Google.</span></div>' + (customs.length ? '<div class="section"><h3>\u0645\u0632\u0648\u062F\u064A\u0646 \u0645\u062A\u0648\u0627\u0641\u0642\u064A\u0646 \u0645\u0639 OpenAI</h3>' + customs.map(row).join("") + "</div>" : "") + '<div class="section"><h3>\u0623\u0636\u0641 \u0645\u0632\u0648\u062F</h3><div class="row"><div class="field"><label>\u0646\u0648\u0639 \u0627\u0644\u0645\u0632\u0648\u062F</label><select class="select" id="set-preset">' + PRESETS.map((p) => '<option value="' + p.id + '">' + p.name + "</option>").join("") + '</select></div><div class="field"><label>\u0627\u0644\u0627\u0633\u0645</label><input class="input" id="set-name" placeholder="Groq"></div></div><div class="field"><label>\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0640 API (Base URL)</label><input class="input mono" id="set-base" placeholder="https://api.groq.com/openai/v1"></div><div class="field"><label>\u0627\u0633\u0645 \u0627\u0644\u0645\u0648\u062F\u064A\u0644</label><input class="input mono" id="set-model" placeholder="llama-3.3-70b-versatile"></div><div class="field"><label>\u0627\u0644\u0645\u0641\u062A\u0627\u062D</label><input class="input mono" id="set-key" placeholder="gsk_..." autocomplete="off" spellcheck="false"></div><div style="display:flex;gap:8px"><button class="btn" id="set-verify">\u062A\u062D\u0642\u0642</button><button class="btn primary" id="set-save">\u0627\u062D\u0641\u0638 \u0648\u0631\u0628\u0637</button></div><span class="help" id="set-msg">\u0623\u064A \u0645\u0632\u0648\u062F \u0628\u064A\u0634\u062A\u063A\u0644 \u0628\u0640 OpenAI-compatible API: Groq\u060C OpenRouter\u060C NVIDIA NIM\u060C Together\u060C DeepSeek\u060C Mistral\u060C Cohere \u0648\u063A\u064A\u0631\u0647\u0645.</span></div></div>';
  }
  function generalTab() {
    const s = S.data.settings;
    return '<div class="modal-body"><div class="setting-row"><div class="txt"><b>\u0627\u0644\u0645\u0638\u0647\u0631</b><span>\u062F\u0627\u0643\u0646 \u0641\u062D\u0645\u064A \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u064B\u0627\u060C \u0648\u0627\u0644\u0641\u0627\u062A\u062D \u062B\u064A\u0645 \u0643\u0627\u0645\u0644 \u0645\u0646\u0641\u0635\u0644.</span></div><div class="seg" id="set-theme"><button data-t="dark" class="' + (s.theme === "dark" ? "active" : "") + '">\u062F\u0627\u0643\u0646</button><button data-t="light" class="' + (s.theme === "light" ? "active" : "") + '">\u0641\u0627\u062A\u062D</button></div></div><div class="setting-row"><div class="txt"><b>\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639</b><span>\u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0628\u064A\u0628\u062F\u0623 \u0627\u0644\u0633\u0628\u062A \u0648\u064A\u0646\u062A\u0647\u064A \u0627\u0644\u062C\u0645\u0639\u0629.</span></div><div class="badge">\u0627\u0644\u0633\u0628\u062A</div></div><div class="setting-row"><div class="txt"><b>\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0645\u062D\u062A\u0648\u0649</b><span>\u0639\u062F\u0651\u0644 \u0627\u0644\u0623\u0646\u0648\u0627\u0639 \u0644\u0643\u0644 \u0645\u0646\u0635\u0629 \u0645\u0646 \u0632\u0631 "\u0627\u0644\u0623\u0646\u0648\u0627\u0639" \u0641\u064A \u0627\u0644\u0634\u0631\u064A\u0637.</span></div><div class="badge">' + S.data.platforms.reduce((n, p) => n + p.types.length, 0) + ' \u0646\u0648\u0639</div></div><div class="section"><h3>\u0635\u0648\u0631\u062A\u0643 \u0648\u0627\u0633\u0645\u0643</h3><div class="setting-row"><div class="txt"><b>\u0627\u0644\u0635\u0648\u0631\u0629</b><span>\u0635\u0648\u0631\u0629 \u0645\u0646 \u062C\u0647\u0627\u0632\u0643 \u062A\u0638\u0647\u0631 \u0641\u064A \u0627\u0644\u0647\u064A\u062F\u0631 \u062C\u0627\u0646\u0628 \u0627\u0633\u0645\u0643. \u0645\u062D\u0644\u064A\u0629 \u0628\u0627\u0644\u0643\u0627\u0645\u0644\u060C \u0645\u0634 \u0628\u062A\u062A\u0631\u0641\u0639 \u0644\u0623\u064A \u0645\u0643\u0627\u0646.</span></div><div style="display:flex;gap:6px"><button class="btn" id="set-photo">' + (S.profile && S.profile.photo ? "\u063A\u064A\u0651\u0631 \u0627\u0644\u0635\u0648\u0631\u0629" : "\u0627\u062E\u062A\u0627\u0631 \u0635\u0648\u0631\u0629") + "</button>" + (S.profile && S.profile.photo ? '<button class="btn ghost" id="set-photo-clear">\u0634\u064A\u0644\u0647\u0627</button>' : "") + '</div></div><div class="setting-row"><div class="txt"><b>\u0627\u0644\u0627\u0633\u0645</b><span>\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0644\u064A \u0628\u064A\u0638\u0647\u0631 \u0641\u064A \u0627\u0644\u0647\u064A\u062F\u0631.</span></div><div style="display:flex;gap:6px"><input class="input" id="set-uname" style="width:150px" value="' + esc(S.profile && S.profile.username || "") + '"><button class="btn" id="set-uname-save">\u0627\u062D\u0641\u0638</button></div></div></div><div class="section"><h3>\u0627\u0644\u0642\u0641\u0644</h3><div class="field"><label for="set-cur">\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629</label><input class="input" id="set-cur" type="password" autocomplete="current-password"></div><div class="row"><div class="field"><label for="set-new">\u0643\u0644\u0645\u0629 \u0633\u0631 \u062C\u062F\u064A\u062F\u0629</label><input class="input" id="set-new" type="password" autocomplete="new-password"></div><div class="field"><label for="set-new2">\u062A\u0623\u0643\u064A\u062F</label><input class="input" id="set-new2" type="password" autocomplete="new-password"></div></div><div style="display:flex;gap:8px"><button class="btn" id="set-pass-save">\u063A\u064A\u0651\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631</button><button class="btn ghost" data-act="lock-now">\u0627\u0642\u0641\u0644 \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C \u062F\u0644\u0648\u0642\u062A\u064A</button></div><span class="help">\u0644\u0648 \u0646\u0633\u064A\u062A \u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631: \u0643\u0648\u062F \u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0644\u064A \u0623\u062E\u062F\u062A\u0647 \u0623\u0648\u0644 \u0645\u0631\u0629\u060C \u0623\u0648 \u0627\u0645\u0633\u062D auth.json \u0645\u0646 \u0645\u062C\u0644\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u062E\u0637\u062A\u0643 \u0645\u0634 \u0628\u062A\u062A\u0623\u062B\u0631.</span></div><div class="setting-row"><div class="txt"><b>\u0645\u0643\u0627\u0646 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A</b><span class="mono" style="direction:ltr;display:block;word-break:break-all">' + esc(S.info && S.info.storePath || "") + '</span></div></div><div class="setting-row"><div class="txt"><b>\u0627\u0644\u0625\u0635\u062F\u0627\u0631</b><span>Pathline ' + esc(S.info && S.info.version || "1.0.0") + "</span></div></div></div>";
  }
  function accessTab() {
    const a = S.apiState || { enabled: false, running: false };
    return '<div class="modal-body"><div class="setting-row"><div class="txt"><b>\u062A\u0634\u063A\u064A\u0644 \u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0648\u0635\u0648\u0644 \u0627\u0644\u0645\u062D\u0644\u064A\u0629</b><span>\u0628\u062A\u0641\u062A\u062D API \u0639\u0644\u0649 127.0.0.1 \u0628\u0633\u060C \u0645\u062D\u0645\u064A \u0628\u062A\u0648\u0643\u0646\u060C \u0648\u0645\u0642\u0641\u0648\u0644 \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u064B\u0627. \u0645\u0633\u0627\u0639\u062F\u0643 \u064A\u0642\u062F\u0631 \u064A\u0642\u0631\u0623 \u0627\u0644\u062E\u0637\u0637 \u0648\u064A\u0639\u062F\u0651\u0644 \u0627\u0644\u0623\u064A\u0627\u0645.</span></div><button class="switch' + (a.enabled ? " on" : "") + '" id="set-api-toggle"><i></i></button></div><div class="setting-row"><div class="txt"><b>\u0627\u0644\u0628\u0648\u0631\u062A</b><span>\u063A\u064A\u0651\u0631\u0647 \u0644\u0648 \u0641\u064A\u0647 \u062A\u0639\u0627\u0631\u0636 \u0645\u0639 \u0628\u0631\u0646\u0627\u0645\u062C \u062A\u0627\u0646\u064A.</span></div><input class="input mono" id="set-port" style="width:110px;text-align:center" value="' + (a.port || 47823) + '"></div><div class="field"><label>\u0627\u0644\u062A\u0648\u0643\u0646</label><div class="code-box"><span class="mono" id="set-token">' + esc(a.token || "\u2014") + '</span><button class="icon-mini" id="set-copy-token" title="\u0646\u0633\u062E">' + I.copy + '</button><button class="icon-mini" id="set-regen" title="\u062A\u0648\u0643\u0646 \u062C\u062F\u064A\u062F">\u21BB</button></div><span class="help">\u0643\u0644 \u0637\u0644\u0628 \u0644\u0627\u0632\u0645 \u064A\u0628\u0639\u062A <span class="mono">Authorization: Bearer &lt;token&gt;</span></span></div><div class="field"><label>\u0627\u0644\u0639\u0646\u0648\u0627\u0646</label><div class="code-box"><span class="mono">' + esc(a.baseUrl || "http://127.0.0.1:" + (a.port || 47823)) + '</span></div></div><div class="field"><label>\u0646\u0642\u0627\u0637 \u0627\u0644\u0648\u0635\u0648\u0644</label><div class="code-box" style="flex-direction:column;align-items:stretch;gap:4px">' + ["GET /api/health", "GET /api/platforms", "GET /api/channels", "GET /api/week?channelId=&typeId=&week=", "GET /api/day?channelId=&typeId=&day=", "PATCH /api/day", "DELETE /api/day"].map((x) => '<span class="mono">' + x + "</span>").join("") + "</div></div></div>";
  }
  function dataTab() {
    return '<div class="modal-body"><div class="setting-row"><div class="txt"><b>\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062E\u0637\u0629</b><span>\u0645\u0644\u0641 JSON \u0641\u064A\u0647 \u0643\u0644 \u0627\u0644\u0642\u0646\u0648\u0627\u062A \u0648\u0627\u0644\u062E\u0637\u0637 \u0648\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A (\u0645\u0646 \u063A\u064A\u0631 \u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D).</span></div><button class="btn" id="set-export">\u062A\u0635\u062F\u064A\u0631</button></div><div class="setting-row"><div class="txt"><b>\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u062E\u0637\u0629</b><span>\u0628\u064A\u0633\u062A\u0628\u062F\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0628\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u062E\u062A\u0627\u0631.</span></div><button class="btn" id="set-import">\u0627\u0633\u062A\u064A\u0631\u0627\u062F</button></div><div class="setting-row"><div class="txt"><b>\u0639\u062F\u062F \u0627\u0644\u0642\u0646\u0648\u0627\u062A</b><span>' + S.data.channels.length + " \u0642\u0646\u0627\u0629 \u0639\u0644\u0649 " + S.data.platforms.length + " \u0645\u0646\u0635\u0627\u062A</span></div></div></div>";
  }
  function openSettings(tab) {
    let current = tab || "general";
    const tabs = [["general", "\u0639\u0627\u0645"], ["ai", "\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A"], ["access", "\u0627\u0644\u0648\u0635\u0648\u0644"], ["data", "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"]];
    const el = mount("", false);
    const draw = () => {
      const body = current === "ai" ? aiTab() : current === "access" ? accessTab() : current === "data" ? dataTab() : generalTab();
      el.innerHTML = '<div class="modal wide"><div class="modal-head">' + ic("settings", "sm") + '<h2>\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A</h2><button class="x" data-close>' + ic("close", "xs") + '</button></div><div class="tabs-line">' + tabs.map(([k, l]) => '<button data-tab="' + k + '" class="' + (k === current ? "active" : "") + '">' + l + "</button>").join("") + "</div>" + body + '<div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>\u0625\u063A\u0644\u0627\u0642</button></div></div>';
      wire();
    };
    const wire = () => {
      el.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => {
        el.remove();
        refresh();
      }));
      el.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
        current = b.dataset.tab;
        draw();
      }));
      if (current === "general") {
        const photoBtn = el.querySelector("#set-photo");
        if (photoBtn) photoBtn.addEventListener("click", async () => {
          try {
            const r = await api.profile.pickPhoto();
            if (r && r.canceled) return;
            await refresh();
            draw();
            toast("\u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u062A\u0638\u0628\u0637\u062A");
          } catch (e) {
            toast(errText(e), "err");
          }
        });
        const clearBtn = el.querySelector("#set-photo-clear");
        if (clearBtn) clearBtn.addEventListener("click", async () => {
          await api.profile.clearPhoto();
          await refresh();
          draw();
          toast("\u0627\u062A\u0634\u0627\u0644\u062A");
        });
        const nameSave = el.querySelector("#set-uname-save");
        if (nameSave) nameSave.addEventListener("click", async () => {
          try {
            await api.auth.setUsername({ username: el.querySelector("#set-uname").value });
            await refresh();
            draw();
            toast("\u0627\u0644\u0627\u0633\u0645 \u0627\u062A\u063A\u064A\u0631");
          } catch (e) {
            toast(errText(e), "err");
          }
        });
        const passSave = el.querySelector("#set-pass-save");
        if (passSave) passSave.addEventListener("click", async () => {
          const next = el.querySelector("#set-new").value;
          if (next !== el.querySelector("#set-new2").value) return toast("\u0643\u0644\u0645\u062A\u064A\u0646 \u0627\u0644\u0633\u0631 \u0645\u0634 \u0632\u064A \u0628\u0639\u0636", "err");
          try {
            await api.auth.change({ current: el.querySelector("#set-cur").value, next });
            el.querySelector("#set-cur").value = "";
            el.querySelector("#set-new").value = "";
            el.querySelector("#set-new2").value = "";
            toast("\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631 \u0627\u062A\u063A\u064A\u0631\u062A");
          } catch (e) {
            toast(errText(e), "err");
          }
        });
        el.querySelectorAll("#set-theme [data-t]").forEach((b) => b.addEventListener("click", async () => {
          await api.setSettings({ theme: b.dataset.t });
          S.data.settings.theme = b.dataset.t;
          applyTheme();
          draw();
        }));
      }
      if (current === "ai") {
        el.querySelector("#set-preset").addEventListener("change", (e) => {
          const p = PRESETS.find((x) => x.id === e.target.value);
          if (!p) return;
          el.querySelector("#set-name").value = p.id === "custom" ? "" : p.name;
          el.querySelector("#set-base").value = p.base;
          el.querySelector("#set-model").value = p.model;
        });
        const gmsg = el.querySelector("#set-gmsg");
        el.querySelector("#set-gverify").addEventListener("click", async () => {
          const key = el.querySelector("#set-gkey").value.trim();
          if (!key) return toast("\u0627\u0644\u0635\u0642 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0623\u0648\u0644", "err");
          gmsg.textContent = "\u0628\u0646\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0645\u0641\u062A\u0627\u062D...";
          try {
            const r = await api.ai.verify({ providerId: "gemini", key });
            await api.ai.save({ providerId: "gemini", key, model: r.model });
            gmsg.textContent = "\u2713 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0634\u063A\u0627\u0644 \u2014 \u0627\u0644\u0645\u0648\u062F\u064A\u0644: " + r.model;
            await refresh();
            setTimeout(draw, 400);
          } catch (e) {
            gmsg.textContent = "\u2715 " + (errText(e) || "\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0634 \u0634\u063A\u0627\u0644");
          }
        });
        el.querySelectorAll("[data-use]").forEach((b) => b.addEventListener("click", async () => {
          await api.ai.setActive({ providerId: b.dataset.use });
          await refresh();
          draw();
        }));
        el.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", async () => {
          await api.ai.remove({ providerId: b.dataset.rm });
          await refresh();
          draw();
        }));
        const smsg = el.querySelector("#set-msg");
        const readCustom = () => ({
          name: el.querySelector("#set-name").value.trim() || "\u0645\u0632\u0648\u062F",
          baseUrl: el.querySelector("#set-base").value.trim(),
          model: el.querySelector("#set-model").value.trim(),
          key: el.querySelector("#set-key").value.trim()
        });
        el.querySelector("#set-verify").addEventListener("click", async () => {
          const v = readCustom();
          if (!v.baseUrl || !v.key) return toast("\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0648\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0637\u0644\u0648\u0628\u064A\u0646", "err");
          smsg.textContent = "\u0628\u0646\u062A\u062D\u0642\u0642...";
          try {
            const id = "p-" + Date.now().toString(36);
            const r = await api.ai.verify({ providerId: id, key: v.key, baseUrl: v.baseUrl, model: v.model });
            smsg.textContent = "\u2713 \u0627\u062A\u0635\u0627\u0644 \u0646\u0627\u062C\u062D" + (r.models && r.models.length ? " \u2014 \u0623\u0645\u062B\u0644\u0629 \u0645\u0648\u062F\u064A\u0644\u0627\u062A: " + r.models.slice(0, 3).join("\u060C ") : "");
          } catch (e) {
            smsg.textContent = "\u2715 " + (errText(e) || "\u0641\u0634\u0644");
          }
        });
        el.querySelector("#set-save").addEventListener("click", async () => {
          const v = readCustom();
          if (!v.baseUrl || !v.key || !v.model) return toast("\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0648\u0627\u0644\u0645\u0648\u062F\u064A\u0644 \u0648\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0637\u0644\u0648\u0628\u064A\u0646", "err");
          const id = "p-" + Date.now().toString(36);
          try {
            await api.ai.save({ providerId: id, key: v.key, baseUrl: v.baseUrl, model: v.model, name: v.name });
            await refresh();
            toast("\u0627\u062A\u0631\u0628\u0637 " + v.name, "ok");
            draw();
          } catch (e) {
            toast(errText(e) || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
          }
        });
      }
      if (current === "access") {
        el.querySelector("#set-api-toggle").addEventListener("click", async () => {
          const on = !(S.apiState && S.apiState.enabled);
          try {
            S.apiState = await api.api.setEnabled(on);
            await refresh();
            draw();
          } catch (e) {
            toast(errText(e) || "\u062A\u0639\u0630\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0648\u0627\u062C\u0647\u0629", "err");
          }
        });
        el.querySelector("#set-port").addEventListener("change", async (e) => {
          try {
            S.apiState = await api.api.setPort(Number(e.target.value));
            toast("\u0627\u062A\u063A\u064A\u0631 \u0627\u0644\u0628\u0648\u0631\u062A", "ok");
            await refresh();
            draw();
          } catch (err) {
            toast(err.message || "\u0628\u0648\u0631\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D", "err");
          }
        });
        el.querySelector("#set-copy-token").addEventListener("click", async () => {
          const t = el.querySelector("#set-token").textContent;
          try {
            await navigator.clipboard.writeText(t);
            toast("\u0627\u062A\u0646\u0633\u062E \u0627\u0644\u062A\u0648\u0643\u0646", "ok");
          } catch (e) {
            toast("\u062A\u0639\u0630\u0631 \u0627\u0644\u0646\u0633\u062E", "err");
          }
        });
        el.querySelector("#set-regen").addEventListener("click", async () => {
          S.apiState = await api.api.regenerateToken();
          await refresh();
          draw();
          toast("\u062A\u0648\u0643\u0646 \u062C\u062F\u064A\u062F", "ok");
        });
      }
      if (current === "data") {
        el.querySelector("#set-export").addEventListener("click", async () => {
          const r = await api.exportPlan();
          if (!r.canceled) toast("\u0627\u062A\u0635\u062F\u0651\u0631", "ok");
        });
        el.querySelector("#set-import").addEventListener("click", async () => {
          try {
            const r = await api.importPlan();
            if (!r.canceled) {
              await refresh();
              toast("\u0627\u062A\u0633\u062A\u0648\u0631\u062F", "ok");
              el.remove();
            }
          } catch (e) {
            toast(errText(e) || "\u0645\u0644\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D", "err");
          }
        });
      }
    };
    draw();
  }
  function openFirstRun() {
    const el = mount("", true);
    el.innerHTML = '<div class="fr-card"><div class="fr-head"><div class="fr-ico">' + ic("assistant", "lg") + '</div><div><h2>\u0627\u0631\u0628\u0637 \u0645\u0641\u062A\u0627\u062D Gemini</h2><p>\u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0628\u064A\u0634\u062A\u063A\u0644 \u0639\u0644\u0649 Gemini \u0628\u0645\u0641\u062A\u0627\u062D\u0643 \u0627\u0646\u062A. \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0628\u064A\u062A\u062E\u0632\u0646 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0628\u0633 \u2014 \u0645\u0641\u064A\u0634 \u0633\u064A\u0631\u0641\u0631 \u0628\u064A\u0639\u062F\u0651\u064A \u0639\u0644\u064A\u0647.</p></div></div><div class="fr-body"><div class="field"><label for="fr-key">\u0645\u0641\u062A\u0627\u062D API</label><div class="key-input"><input class="input" id="fr-key" placeholder="AIzaSy..." autocomplete="off" spellcheck="false" autofocus><button class="btn ghost" id="fr-paste" title="\u0644\u0635\u0642">' + I.copy + '</button></div><span class="help">\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0628\u064A\u0628\u062F\u0623 \u0628\u0640 AIza \u0648\u0637\u0648\u0644\u0647 39 \u062D\u0631\u0641.</span></div><div id="fr-msg"></div><div class="fr-actions"><button class="btn primary" id="fr-verify">\u0627\u062A\u0623\u0643\u062F \u0648\u0627\u0628\u062F\u0623</button><button class="btn ghost" id="fr-skip">\u0643\u0645\u0644 \u0645\u0646 \u063A\u064A\u0631 \u0627\u0644\u0645\u0633\u0627\u0639\u062F</button></div><div class="fr-foot">\u0645\u0646 \u063A\u064A\u0631 \u0645\u0641\u062A\u0627\u062D: \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0648\u0627\u0644\u0623\u0633\u0627\u0628\u064A\u0639 \u0648\u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u0634\u063A\u0627\u0644\u064A\u0646 \u0639\u0627\u062F\u064A \u2014 \u0628\u0633 \u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0645\u062A\u0648\u0642\u0641\u0629. \u062A\u0642\u062F\u0631 \u062A\u0636\u064A\u0641 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0641\u064A \u0623\u064A \u0648\u0642\u062A \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A.<div class="fr-steps"><b>\u0661</b> \u0627\u0641\u062A\u062D \u0627\u0644\u0635\u0641\u062D\u0629 <span class="mono">aistudio.google.com/apikey</span> \u2014 <b>\u0662</b> \u0627\u0639\u0645\u0644 \u0645\u0641\u062A\u0627\u062D \u062C\u062F\u064A\u062F \u2014 <b>\u0663</b> \u0627\u0644\u0635\u0642\u0647 \u0647\u0646\u0627</div><div style="margin-top:8px"><button class="mini-btn plain" id="fr-open-studio">\u0627\u0641\u062A\u062D Google AI Studio</button></div></div></div></div>';
    const msg = el.querySelector("#fr-msg");
    const finish = async () => {
      await api.setSettings({ onboardingDone: true });
      el.remove();
      await refresh();
    };
    el.querySelector("#fr-open-studio").addEventListener("click", () => window.open("https://aistudio.google.com/apikey"));
    el.querySelector("#fr-paste").addEventListener("click", async () => {
      try {
        const t = await navigator.clipboard.readText();
        if (t) el.querySelector("#fr-key").value = t.trim();
      } catch (e) {
        toast("\u0627\u0633\u062A\u062E\u062F\u0645 Ctrl+V", "err");
      }
    });
    el.querySelector("#fr-skip").addEventListener("click", async () => {
      await finish();
      toast("\u062A\u0642\u062F\u0631 \u062A\u0631\u0628\u0637 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0628\u0639\u062F\u064A\u0646 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A");
    });
    el.querySelector("#fr-verify").addEventListener("click", async () => {
      const key = el.querySelector("#fr-key").value.trim();
      if (!key) {
        msg.innerHTML = '<div class="msg-inline err">\u0627\u0644\u0635\u0642 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0623\u0648\u0644.</div>';
        return;
      }
      const btn = el.querySelector("#fr-verify");
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span> \u0628\u0646\u062A\u062D\u0642\u0642...';
      msg.innerHTML = "";
      try {
        const r = await api.ai.verify({ providerId: "gemini", key });
        await api.ai.save({ providerId: "gemini", key, model: r.model });
        msg.innerHTML = '<div class="msg-inline ok">\u2713 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0634\u063A\u0627\u0644 \u2014 Gemini \u0645\u062A\u0635\u0644 (' + esc(r.model) + ")</div>";
        await refresh();
        setTimeout(() => {
          el.remove();
        }, 700);
        await api.setSettings({ onboardingDone: true });
      } catch (e) {
        msg.innerHTML = '<div class="msg-inline err">' + esc(errText(e) || "\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0645\u0634 \u0634\u063A\u0627\u0644") + "</div>";
        btn.disabled = false;
        btn.textContent = "\u0627\u062A\u0623\u0643\u062F \u0648\u0627\u0628\u062F\u0623";
      }
    });
  }

  // src/renderer/views/modals.js
  function toast2(msg, kind) {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = "toast" + (kind ? " " + kind : "");
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity .25s";
    }, 2400);
    setTimeout(() => el.remove(), 2800);
  }
  function mount2(html, opts) {
    const wrap = document.createElement("div");
    wrap.className = "backdrop";
    if (opts && opts.sticky) wrap.dataset.sticky = "1";
    wrap.innerHTML = html;
    wrap.addEventListener("mousedown", (e) => {
      if (e.target === wrap && !(opts && opts.sticky)) wrap.remove();
    });
    document.getElementById("overlay-root").appendChild(wrap);
    return wrap;
  }
  function confirmDialog({ title, body, confirm }) {
    return new Promise((resolve) => {
      const el = mount2('<div class="modal" style="width:min(420px,100%)"><div class="modal-head"><h2>' + esc(title) + '</h2></div><div class="modal-body"><p style="margin:0;font-size:12.5px;line-height:1.9;color:var(--muted)">' + body + '</p></div><div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-x="0">\u0625\u0644\u063A\u0627\u0621</button><button class="btn danger" data-x="1">' + esc(confirm || "\u062A\u0623\u0643\u064A\u062F") + "</button></div></div>");
      el.querySelectorAll("[data-x]").forEach((b) => b.addEventListener("click", () => {
        el.remove();
        resolve(b.dataset.x === "1");
      }));
    });
  }
  function openChannelDialog(channel) {
    const isEdit = !!channel;
    const platform = ctx().platform;
    let picked = null;
    const el = mount2('<div class="modal" style="width:min(460px,100%)"><div class="modal-head"><h2>' + (isEdit ? "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0642\u0646\u0627\u0629" : "\u0623\u0636\u0641 \u0642\u0646\u0627\u0629") + '</h2><button class="x" data-close>' + ic("close", "xs") + '</button></div><div class="modal-body"><div class="field"><label>\u0627\u0644\u0645\u0646\u0635\u0629</label><div class="badge">' + esc(platform.name) + '</div></div><div class="field"><label for="ch-name">\u0627\u0633\u0645 \u0627\u0644\u0642\u0646\u0627\u0629</label><input class="input" id="ch-name" placeholder="\u0645\u062B\u0627\u0644: \u0637\u0631\u064A\u0642 \u0627\u0644\u0625\u0633\u0644\u0627\u0645" value="' + esc(isEdit ? channel.name : "") + '"></div><div class="field"><label for="ch-niche">\u062A\u062E\u0635\u0635 \u0627\u0644\u0642\u0646\u0627\u0629 <span style="color:var(--dim);font-weight:400">(\u0627\u062E\u062A\u064A\u0627\u0631\u064A)</span></label><input class="input" id="ch-niche" placeholder="\u0645\u062B\u0627\u0644: \u0642\u0635\u0635 \u0627\u0644\u0642\u0631\u0622\u0646 \u0648\u0627\u0644\u0631\u0642\u0627\u0626\u0642" value="' + esc(isEdit ? channel.niche || "" : "") + '"></div><div class="field"><label for="ch-audience">\u062C\u0645\u0647\u0648\u0631 \u0627\u0644\u0642\u0646\u0627\u0629 <span style="color:var(--dim);font-weight:400">(\u0627\u062E\u062A\u064A\u0627\u0631\u064A)</span></label><input class="input" id="ch-audience" placeholder="\u0645\u062B\u0627\u0644: \u0634\u0628\u0627\u0628 \u0662\u0660\u2013\u0663\u0665 \u0645\u0647\u062A\u0645 \u0628\u0627\u0644\u062F\u064A\u0646" value="' + esc(isEdit ? channel.audience || "" : "") + '"></div><div class="field"><label for="ch-tone">\u0646\u0628\u0631\u0629 \u0627\u0644\u0642\u0646\u0627\u0629 <span style="color:var(--dim);font-weight:400">(\u0627\u062E\u062A\u064A\u0627\u0631\u064A)</span></label><input class="input" id="ch-tone" placeholder="\u0645\u062B\u0627\u0644: \u0639\u0627\u0645\u064A\u0629 \u0645\u0635\u0631\u064A\u0629 \u0647\u0627\u062F\u064A\u0629\u060C \u0645\u0646 \u063A\u064A\u0631 \u062E\u0637\u0628\u0629" value="' + esc(isEdit ? channel.tone || "" : "") + '"></div><div class="field"><label>\u0644\u0648\u062C\u0648 \u0627\u0644\u0642\u0646\u0627\u0629</label><div class="logo-pick"><div class="logo-preview" id="ch-logo">' + (isEdit && channel.logo ? '<img src="plogo://local/' + esc(channel.logo) + '" alt="">' : I.image) + '</div><button class="btn" id="ch-pick">' + ic("add-channel", "sm") + ' \u0627\u062E\u062A\u0627\u0631 \u0635\u0648\u0631\u0629</button><button class="btn ghost" id="ch-clear">\u0634\u064A\u0644</button></div><span class="help">\u0635\u0648\u0631\u0629 \u0645\u0646 \u062C\u0647\u0627\u0632\u0643 (PNG \u0623\u0648 JPG). \u0647\u062A\u062A\u0642\u0635 \u0645\u0631\u0628\u0639 \u0648\u062A\u062A\u062D\u0641\u0638 \u0645\u062D\u0644\u064A\u064B\u0627 \u062C\u0648\u0647 \u0627\u0644\u062A\u0637\u0628\u064A\u0642.</span></div></div><div class="modal-foot">' + (isEdit ? '<button class="btn danger" id="ch-del">' + ic("delete", "xs") + " \u062D\u0630\u0641</button>" : "") + '<div class="spacer"></div><button class="btn ghost" data-close>\u0625\u0644\u063A\u0627\u0621</button><button class="btn primary" id="ch-save">' + (isEdit ? "\u0627\u062D\u0641\u0638" : "\u0623\u0636\u0641 \u0627\u0644\u0642\u0646\u0627\u0629") + "</button></div></div>");
    el.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => el.remove()));
    el.querySelector("#ch-pick").addEventListener("click", async () => {
      const r = await api.pickImage();
      if (r && r.path) {
        picked = r.path;
        el.querySelector("#ch-logo").innerHTML = '<img src="file://' + encodeURI(r.path).replace(/#/g, "%23") + '" alt="">';
      }
    });
    el.querySelector("#ch-clear").addEventListener("click", () => {
      picked = null;
      el.querySelector("#ch-logo").innerHTML = I.image;
      el.dataset.cleared = "1";
    });
    if (isEdit) {
      el.querySelector("#ch-del").addEventListener("click", async () => {
        el.remove();
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0627\u0644\u0642\u0646\u0627\u0629", body: '\u0647\u062A\u062D\u0630\u0641 "' + esc(channel.name) + '" \u0648\u0643\u0644 \u062E\u0637\u0637\u0647\u0627.', confirm: "\u0627\u062D\u0630\u0641" });
        if (ok) {
          await api.deleteChannel(channel.id);
          await refresh();
          toast2("\u0627\u062A\u062D\u0630\u0641\u062A \u0627\u0644\u0642\u0646\u0627\u0629");
        }
      });
    }
    el.querySelector("#ch-save").addEventListener("click", async () => {
      const name = el.querySelector("#ch-name").value.trim();
      if (!name) return toast2("\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u0642\u0646\u0627\u0629", "err");
      try {
        const niche = el.querySelector("#ch-niche").value.trim();
        const audience = el.querySelector("#ch-audience").value.trim();
        const tone = el.querySelector("#ch-tone").value.trim();
        if (isEdit) {
          await api.updateChannel({ id: channel.id, name, logoPath: picked || void 0, clearLogo: el.dataset.cleared === "1" && !picked, niche, audience, tone });
          toast2("\u0627\u062A\u062D\u0641\u0638\u062A \u0627\u0644\u062A\u0639\u062F\u064A\u0644\u0627\u062A", "ok");
        } else {
          const r = await api.addChannel({ platformId: platform.id, name, logoPath: picked || void 0, niche, audience, tone });
          await api.setSettings({ activeChannelId: r.channel.id, activeTypeId: null });
          toast2("\u0627\u062A\u0636\u0627\u0641\u062A \u0627\u0644\u0642\u0646\u0627\u0629", "ok");
        }
        el.remove();
        await refresh();
      } catch (e) {
        toast2(errText(e) || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
      }
    });
  }
  function openDayEditor(index, isNew, mode, extraIndex) {
    const c = ctx();
    if (!c.channel || !c.type) return toast2("\u0623\u0636\u0641 \u0642\u0646\u0627\u0629 \u0627\u0644\u0623\u0648\u0644", "err");
    const slot = daysFor(c.channel, c.type, S.weekKey)[index];
    const day = extraIndex != null && slot && slot.more ? slot.more[extraIndex] : slot;
    if (mode === "move") {
      const el2 = mount2('<div class="modal" style="width:min(420px,100%)"><div class="modal-head"><h2>\u062A\u0623\u062C\u064A\u0644 \u0644\u064A\u0648\u0645 \u062A\u0627\u0646\u064A</h2><button class="x" data-close>' + ic("close", "xs") + '</button></div><div class="modal-body"><div class="type-list">' + import_week2.default.shortDay(S.weekKey, 0) && [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const sd = import_week2.default.shortDay(S.weekKey, i);
        const other = daysFor(c.channel, c.type, S.weekKey)[i];
        return '<button class="chip' + (i === index ? " active" : "") + '" data-to="' + i + '" style="justify-content:space-between;height:38px" ' + (i === index ? "disabled" : "") + "><span>" + esc(sd.name) + " " + sd.date + '</span><span style="color:var(--dim);font-size:11px">' + (i === index ? "\u0646\u0641\u0633 \u0627\u0644\u064A\u0648\u0645" : other && other.topic ? "\u0641\u064A\u0647 \u0645\u0648\u0636\u0648\u0639 \u2014 \u0647\u064A\u062A\u0628\u062F\u0644" : "\u0641\u0627\u0636\u064A") + "</span></button>";
      }).join("") + '</div></div><div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>\u0625\u0644\u063A\u0627\u0621</button></div></div>');
      el2.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => el2.remove()));
      el2.querySelectorAll("[data-to]").forEach((b) => b.addEventListener("click", async () => {
        const to = Number(b.dataset.to);
        el2.remove();
        try {
          await api.moveDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, from: index, to });
          S.selectedDay = to;
          await refresh(true);
          toast2("\u0627\u062A\u0646\u0642\u0644");
        } catch (e) {
          toast2(e.message, "err");
        }
      }));
      return;
    }
    const kind = dayKind(c.platform, c.type);
    const isVideo = kind === "video";
    const d = day || { topic: "", description: "", time: "20:30", duration: "", format: "", videoType: "", image: null, montage: "none", progress: 0, published: false, materials: [], steps: {} };
    const vType = d.videoType || (isVideo ? defaultVideoType(c) : "");
    const scriptLabel = isVideo ? "\u0627\u0644\u0625\u0633\u0643\u0631\u064A\u0628\u062A" : "\u0627\u0644\u0646\u0635 \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0645\u0646\u0634\u0648\u0631";
    const others = (S.data.platforms || []).filter((p) => p.id !== (c.platform && c.platform.id) && ["facebook", "instagram", "tiktok"].includes(p.id));
    const mirrored = new Set(d.mirrors || []);
    const el = mount2('<div class="modal tall"><div class="modal-head"><h2>' + (isNew ? "\u0623\u0636\u0641 \u0645\u0648\u0636\u0648\u0639" : "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0648\u0636\u0648\u0639") + " \u2014 " + esc(import_week2.default.shortDay(S.weekKey, index).name) + '</h2><button class="x" data-close>' + ic("close", "xs") + '</button></div><div class="modal-body"><div class="field"><label for="d-topic">\u0627\u0644\u0645\u0648\u0636\u0648\u0639 (\u0627\u0644\u0639\u0646\u0648\u0627\u0646)</label><input class="input" id="d-topic" value="' + esc(d.topic) + '" placeholder="\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u0646\u0634\u0648\u0631"></div>' + (isVideo ? '<div class="row"><div class="field"><label for="d-vtype">\u0646\u0648\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648</label><select class="select" id="d-vtype">' + [["shorts", "\u0634\u0648\u0631\u062A\u0633"], ["reels", "\u0631\u064A\u0644\u0632"], ["long", "\u0641\u064A\u062F\u064A\u0648 \u0637\u0648\u064A\u0644"]].map(([v, l]) => '<option value="' + v + '"' + (vType === v ? " selected" : "") + ">" + l + "</option>").join("") + '</select></div><div class="field"><label for="d-format">\u0627\u0644\u0641\u0648\u0631 \u0645\u0627\u062A</label><select class="select" id="d-format">' + ["9:16", "16:9"].map((f) => '<option value="' + f + '"' + ((d.format || (vType === "long" ? "16:9" : "9:16")) === f ? " selected" : "") + ">" + f + (f === "9:16" ? " (\u0634\u0648\u0631\u062A\u0633/\u0631\u064A\u0644\u0632)" : " (\u0641\u064A\u062F\u064A\u0648 \u0637\u0648\u064A\u0644)") + "</option>").join("") + "</select></div></div>" : "") + '<div class="row"><div class="field"><label for="d-date">\u0627\u0644\u062A\u0627\u0631\u064A\u062E</label><input class="input" id="d-date" type="date" value="' + esc(import_week2.default.shortDay(S.weekKey, index).iso) + '"></div><div class="field"><label for="d-time">\u0648\u0642\u062A \u0627\u0644\u0646\u0634\u0631</label><input class="input" id="d-time" type="time" value="' + esc(d.time || "20:30") + '"></div></div><div class="field"><label for="d-desc">' + scriptLabel + '</label><textarea class="textarea script-box" id="d-desc" rows="10" placeholder="' + (isVideo ? "\u0627\u0643\u062A\u0628 \u0627\u0644\u0625\u0633\u0643\u0631\u064A\u0628\u062A \u0643\u0627\u0645\u0644: \u0627\u0644\u062E\u0637\u0627\u0641 \u0648\u0627\u0644\u0628\u062F\u0627\u064A\u0629 \u0648\u0627\u0644\u0646\u0647\u0627\u064A\u0629" : "\u0627\u0643\u062A\u0628 \u0646\u0635 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0643\u0627\u0645\u0644") + '">' + esc(d.script || "") + "</textarea></div>" + (!isVideo ? '<div class="field"><label>\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0646\u0634\u0648\u0631</label><div class="logo-pick"><div class="logo-preview post-preview" id="d-image">' + (d.image ? '<img src="plogo://local/' + esc(d.image) + '" alt="">' : I.image) + '</div><button class="btn" id="d-img-pick">' + (d.image ? "\u063A\u064A\u0651\u0631 \u0627\u0644\u0635\u0648\u0631\u0629" : "\u0627\u0631\u0641\u0639 \u0635\u0648\u0631\u0629") + "</button>" + (d.image ? '<button class="btn ghost" id="d-img-clear">\u0634\u064A\u0644\u0647\u0627</button>' : "") + '</div><span class="help">\u0635\u0648\u0631\u0629 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0644\u064A \u0647\u062A\u062A\u0646\u0634\u0631 \u0645\u0639 \u0627\u0644\u0628\u0648\u0633\u062A. \u0628\u062A\u062A\u062D\u0641\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.</span></div>' : "") + '<div class="field"><label>\u0627\u0644\u0639\u0646\u0627\u0648\u064A\u0646 \u0627\u0644\u0645\u0642\u062A\u0631\u062D\u0629 <span style="color:var(--dim);font-weight:400">(\u0627\u062E\u062A\u064A\u0627\u0631\u064A)</span></label><div id="d-titles">' + (d.titles && d.titles.length ? d.titles : [""]).map((t) => '<div class="title-row"><input class="input" value="' + esc(t) + '" placeholder="\u0639\u0646\u0648\u0627\u0646 \u0628\u062F\u064A\u0644"><button type="button" class="icon-mini danger" data-title-del>' + ic("close", "xs") + "</button></div>").join("") + '</div><button type="button" class="ghost-btn small" id="d-title-add">' + ic("add-channel", "xs") + ' \u0623\u0636\u0641 \u0639\u0646\u0648\u0627\u0646</button></div><div class="field"><label for="d-desc-short">\u0627\u0644\u0648\u0635\u0641</label><textarea class="textarea desc-box" id="d-desc-short" rows="4" maxlength="5000" placeholder="\u0648\u0635\u0641 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 (\u0644\u062D\u062F \u0665\u0660\u0660\u0660 \u062D\u0631\u0641)">' + esc(d.description || "") + '</textarea><span class="count" id="d-desc-count"></span></div><div class="field"><label for="d-tags">\u0627\u0644\u062A\u0627\u062C\u0632 / \u0627\u0644\u0643\u0644\u0645\u0627\u062A \u0627\u0644\u0645\u0641\u062A\u0627\u062D\u064A\u0629</label><textarea class="textarea tags-box" id="d-tags" rows="2" maxlength="600" placeholder="\u0627\u0641\u0635\u0644 \u0628\u064A\u0646\u0647\u0645 \u0628\u0641\u0627\u0635\u0644\u0629 (\u0644\u062D\u062F \u0666\u0660\u0660 \u062D\u0631\u0641)">' + esc((d.tags || []).join("\u060C ")) + '</textarea><span class="count" id="d-tags-count"></span></div><div class="field"><label>\u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C</label><div class="seg" id="d-montage">' + [["none", "\u0644\u0645 \u064A\u0628\u062F\u0623"], ["progress", "\u0642\u064A\u062F \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C"], ["done", "\u062A\u0645 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C"]].map(([v, l]) => '<button type="button" data-v="' + v + '" class="' + (d.montage === v ? "active" : "") + '">' + l + "</button>").join("") + '</div></div><div class="field"><label>\u0627\u0644\u0646\u0634\u0631</label><div class="seg" id="d-publish">' + [["false", "\u0644\u0633\u0647 \u0645\u0627 \u0627\u062A\u0646\u0634\u0631\u0634"], ["true", "\u062A\u0645 \u0627\u0644\u0646\u0634\u0631"]].map(([v, l]) => '<button type="button" data-v="' + v + '" class="' + (String(!!d.published) === v ? "active" : "") + '">' + l + "</button>").join("") + '</div></div><div class="field"><label for="d-progress">\u0646\u0633\u0628\u0629 \u0627\u0644\u062A\u0642\u062F\u0645: <b id="d-progress-v">' + (d.progress || 0) + '%</b></label><input id="d-progress" type="range" min="0" max="100" step="5" value="' + (d.progress || 0) + '"></div>' + (others.length ? '<div class="field"><label>\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649</label><div class="copy-list" id="d-copies">' + others.map((p) => '<label class="copy-row"><input type="checkbox" data-platform="' + esc(p.id) + '"' + (mirrored.has(p.id) ? " checked" : "") + "><span>" + esc(p.name) + "</span></label>").join("") + '</div><span class="help">\u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0647\u064A\u062A\u0646\u0633\u062E \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u0635\u0629 \u062F\u064A \u0641\u064A \u0646\u0641\u0633 \u0627\u0644\u064A\u0648\u0645 \u0628\u0646\u0641\u0633 \u0627\u0644\u0648\u0642\u062A \u0648\u0627\u0644\u0625\u0633\u0643\u0631\u064A\u0628\u062A \u0648\u0627\u0644\u0635\u0648\u0631\u0629\u060C \u0648\u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C \u0648\u0627\u0644\u0646\u0634\u0631 \u0628\u062A\u0628\u062F\u0623 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631 \u0647\u0646\u0627\u0643.</span></div>' : "") + '<div class="field"><label>\u0627\u0644\u062E\u0637\u0648\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0645\u0644\u0629</label><div class="pipeline" id="d-steps">' + [["script", "\u0627\u0644\u0633\u0643\u0631\u064A\u0628\u062A"], ["voice", "\u0627\u0644\u0635\u0648\u062A"], ["montage", "\u0627\u0644\u0645\u0648\u0646\u062A\u0627\u062C"], ["schedule", "\u0627\u0644\u062C\u062F\u0648\u0644\u0629"]].map(([k, l]) => '<button type="button" class="step' + (d.steps && d.steps[k] ? " on" : "") + '" data-k="' + k + '"><span class="tick">' + I.check + "</span>" + l + "</button>").join("") + '</div></div></div><div class="modal-foot">' + (!isNew ? '<button class="btn danger" id="d-del">' + ic("delete", "xs") + " \u062D\u0630\u0641 \u0627\u0644\u064A\u0648\u0645</button>" : "") + '<div class="spacer"></div><button class="btn ghost" data-close>\u0625\u0644\u063A\u0627\u0621</button><button class="btn primary" id="d-save">\u0627\u062D\u0641\u0638</button></div></div>');
    let montage = d.montage;
    let published = !!d.published;
    let image = d.image || null;
    const titleAdd = el.querySelector("#d-title-add");
    if (titleAdd) titleAdd.addEventListener("click", () => {
      const wrap = el.querySelector("#d-titles");
      const row = document.createElement("div");
      row.className = "title-row";
      row.innerHTML = '<input class="input" placeholder="\u0639\u0646\u0648\u0627\u0646 \u0628\u062F\u064A\u0644"><button type="button" class="icon-mini danger" data-title-del>' + ic("close", "xs") + "</button>";
      wrap.appendChild(row);
      row.querySelector("input").focus();
    });
    el.querySelectorAll("#d-titles").forEach((wrap) => wrap.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-title-del]");
      if (!b) return;
      if (wrap.querySelectorAll(".title-row").length > 1) b.closest(".title-row").remove();
      else b.closest(".title-row").querySelector("input").value = "";
    }));
    el.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => el.remove()));
    [["#d-desc-short", "#d-desc-count", 5e3], ["#d-tags", "#d-tags-count", 600]].forEach(([sel, outSel, max]) => {
      const box = el.querySelector(sel);
      const out = el.querySelector(outSel);
      if (!box || !out) return;
      const paint = () => {
        out.textContent = box.value.length + " / " + max;
        out.classList.toggle("full", box.value.length >= max);
      };
      box.addEventListener("input", paint);
      paint();
    });
    const vtypeEl = el.querySelector("#d-vtype");
    if (vtypeEl) vtypeEl.addEventListener("change", () => {
      const f = el.querySelector("#d-format");
      if (f) f.value = vtypeEl.value === "long" ? "16:9" : "9:16";
    });
    const imgPick = el.querySelector("#d-img-pick");
    if (imgPick) imgPick.addEventListener("click", async () => {
      try {
        const r = await api.pickPostImage();
        if (!r || r.canceled) return;
        image = r.image;
        el.querySelector("#d-image").innerHTML = '<img src="plogo://local/' + esc(image) + '" alt="">';
        imgPick.textContent = "\u063A\u064A\u0651\u0631 \u0627\u0644\u0635\u0648\u0631\u0629";
      } catch (e) {
        toast2(errText(e), "err");
      }
    });
    const imgClear = el.querySelector("#d-img-clear");
    if (imgClear) imgClear.addEventListener("click", async () => {
      try {
        await api.clearPostImage({ image });
      } catch (e) {
      }
      image = null;
      el.querySelector("#d-image").innerHTML = I.image;
      imgPick.textContent = "\u0627\u0631\u0641\u0639 \u0635\u0648\u0631\u0629";
      imgClear.remove();
    });
    el.querySelectorAll("#d-montage [data-v]").forEach((b) => b.addEventListener("click", () => {
      montage = b.dataset.v;
      el.querySelectorAll("#d-montage [data-v]").forEach((x) => x.classList.toggle("active", x === b));
      if (montage === "done") el.querySelector("#d-progress").value = 100, el.querySelector("#d-progress-v").textContent = "100%";
    }));
    el.querySelectorAll("#d-publish [data-v]").forEach((b) => b.addEventListener("click", () => {
      published = b.dataset.v === "true";
      el.querySelectorAll("#d-publish [data-v]").forEach((x) => x.classList.toggle("active", x === b));
      if (published) {
        montage = "done";
        el.querySelectorAll("#d-montage [data-v]").forEach((x) => x.classList.toggle("active", x.dataset.v === "done"));
        el.querySelector("#d-progress").value = 100;
        el.querySelector("#d-progress-v").textContent = "100%";
      }
    }));
    el.querySelector("#d-progress").addEventListener("input", (e) => {
      el.querySelector("#d-progress-v").textContent = e.target.value + "%";
    });
    el.querySelectorAll("#d-steps [data-k]").forEach((b) => b.addEventListener("click", () => b.classList.toggle("on")));
    if (!isNew) el.querySelector("#d-del").addEventListener("click", async () => {
      el.remove();
      const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0627\u0644\u064A\u0648\u0645", body: "\u0647\u062A\u0634\u064A\u0644 \u0645\u0648\u0636\u0648\u0639 \u0627\u0644\u064A\u0648\u0645 \u062F\u0647 \u0645\u0646 \u0627\u0644\u062E\u0637\u0629.", confirm: "\u0627\u062D\u0630\u0641" });
      if (ok) {
        await api.deleteDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, extraIndex });
        await refresh(true);
        toast2("\u0627\u062A\u062D\u0630\u0641");
      }
    });
    el.querySelector("#d-save").addEventListener("click", async () => {
      const topic = el.querySelector("#d-topic").value.trim();
      if (!topic) return toast2("\u0627\u0643\u062A\u0628 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0627\u0644\u0623\u0648\u0644", "err");
      const steps = {};
      el.querySelectorAll("#d-steps [data-k]").forEach((b) => {
        steps[b.dataset.k] = b.classList.contains("on");
      });
      const titles = Array.from(el.querySelectorAll("#d-titles input")).map((i) => i.value.trim()).filter(Boolean);
      const tags = el.querySelector("#d-tags").value.split(/[,،\n]/).map((x) => x.trim()).filter(Boolean);
      const copiesEl = el.querySelector("#d-copies");
      const mirrors = copiesEl ? Array.from(copiesEl.querySelectorAll("input[data-platform]")).filter((i) => i.checked).map((i) => i.dataset.platform) : d.mirrors || [];
      const dateVal = el.querySelector("#d-date").value;
      const patch = {
        topic,
        script: el.querySelector("#d-desc").value,
        titles,
        tags,
        mirrors,
        description: el.querySelector("#d-desc-short").value.trim(),
        date: dateVal,
        time: el.querySelector("#d-time").value || "20:30",
        image,
        montage,
        published,
        progress: Number(el.querySelector("#d-progress").value),
        steps
      };
      if (isVideo) {
        patch.videoType = el.querySelector("#d-vtype").value;
        patch.format = el.querySelector("#d-format").value;
      }
      try {
        await api.setDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, patch, extraIndex });
        el.remove();
        const picked = import_week2.default.parseYmd(dateVal);
        if (picked) {
          const wk = import_week2.default.weekKeyOf(picked);
          S.selectedDay = import_week2.default.dayIndex(picked);
          if (wk !== S.weekKey) {
            const off = Math.round((import_week2.default.parseYmd(wk) - import_week2.default.parseYmd(import_week2.default.weekKeyOf(/* @__PURE__ */ new Date()))) / 6048e5);
            S.weekOffset = off;
            S.weekKey = wk;
            api.setSettings({ weekOffset: off });
          }
        } else {
          S.selectedDay = index;
        }
        await refresh(true);
        toast2(isNew ? "\u0627\u062A\u0636\u0627\u0641 \u0627\u0644\u0645\u0648\u0636\u0648\u0639" : "\u0627\u062A\u062D\u0641\u0638", "ok");
      } catch (e) {
        toast2(errText(e) || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
      }
    });
  }
  function defaultVideoType(c) {
    const pid = c.platform && c.platform.id || "";
    if (pid === "facebook" || pid === "instagram") return "reels";
    return "shorts";
  }
  function openTypesManager(platformId) {
    const c = ctx();
    const platform = platformId && S.data.platforms.find((p) => p.id === platformId) || c.platform;
    const render = (types2) => {
      const body = types2.map((t, i) => '<div class="type-row"><input class="input" value="' + esc(t.name) + '" data-i="' + i + '"><button class="icon-mini danger" data-del="' + i + '">' + ic("delete", "xs") + "</button></div>").join("");
      return body + '<button class="ghost-btn" id="ty-add">' + ic("add-platform", "xs") + " \u0623\u0636\u0641 \u0646\u0648\u0639</button>";
    };
    let types = platform.types.map((t) => ({ id: t.id, name: t.name }));
    const el = mount2('<div class="modal" style="width:min(480px,100%)"><div class="modal-head"><h2>\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u2014 ' + esc(platform.name) + '</h2><button class="x" data-close>' + ic("close", "xs") + '</button></div><div class="modal-body"><div class="type-list" id="ty-list">' + render(types) + '</div><span class="help">\u0623\u064A \u062A\u0639\u062F\u064A\u0644 \u0647\u0646\u0627 \u0628\u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062A\u0627\u0628\u0627\u062A \u0627\u0644\u0644\u064A \u062A\u062D\u062A \u0627\u0644\u0645\u0646\u0635\u0629 \u062F\u064A. \u062D\u0630\u0641 \u0646\u0648\u0639 \u0628\u064A\u0634\u064A\u0644 \u062E\u0637\u0637\u0647.</span></div><div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>\u0625\u0644\u063A\u0627\u0621</button><button class="btn primary" id="ty-save">\u0627\u062D\u0641\u0638</button></div></div>');
    const wire = () => {
      el.querySelectorAll("#ty-list input[data-i]").forEach((inp) => inp.addEventListener("input", () => {
        types[Number(inp.dataset.i)].name = inp.value;
      }));
      el.querySelectorAll("#ty-list [data-del]").forEach((b) => b.addEventListener("click", () => {
        if (types.length <= 1) return toast2("\u0644\u0627\u0632\u0645 \u0646\u0648\u0639 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644", "err");
        types.splice(Number(b.dataset.del), 1);
        el.querySelector("#ty-list").innerHTML = render(types);
        wire();
      }));
      el.querySelector("#ty-add").addEventListener("click", () => {
        types.push({ id: "", name: "\u0646\u0648\u0639 \u062C\u062F\u064A\u062F" });
        el.querySelector("#ty-list").innerHTML = render(types);
        wire();
      });
    };
    wire();
    el.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => el.remove()));
    el.querySelector("#ty-save").addEventListener("click", async () => {
      const clean = types.map((t) => ({ id: t.id || void 0, name: t.name.trim() })).filter((t) => t.name);
      if (!clean.length) return toast2("\u0644\u0627\u0632\u0645 \u0646\u0648\u0639 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644", "err");
      try {
        await api.setTypes(platform.id, clean);
        el.remove();
        await refresh();
        toast2("\u0627\u062A\u062D\u0641\u0638\u062A \u0627\u0644\u0623\u0646\u0648\u0627\u0639", "ok");
      } catch (e) {
        toast2(errText(e) || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
      }
    });
  }
  function openPlatformsManager() {
    const el = mount2('<div class="modal" style="width:min(520px,100%)"><div class="modal-head"><h2>\u0627\u0644\u0645\u0646\u0635\u0627\u062A \u0648\u0627\u0644\u0623\u0646\u0648\u0627\u0639</h2><button class="x" data-close>' + ic("close", "xs") + '</button></div><div class="modal-body"><div class="type-list" id="pl-list"></div><div class="row" style="margin-top:6px"><input class="input" id="pl-new" placeholder="\u0627\u0633\u0645 \u0645\u0646\u0635\u0629 \u062C\u062F\u064A\u062F\u0629"><button class="btn" id="pl-add">' + ic("add-platform", "xs") + ' \u0623\u0636\u0641</button></div><span class="help">\u0643\u0644 \u0645\u0646\u0635\u0629 \u0644\u064A\u0647\u0627 \u0623\u0646\u0648\u0627\u0639 \u0645\u062D\u062A\u0648\u0649 \u062E\u0627\u0635\u0629 \u0628\u0647\u0627. \u062D\u0630\u0641 \u0645\u0646\u0635\u0629 \u0628\u064A\u062D\u0630\u0641 \u0642\u0646\u0648\u0627\u062A\u0647\u0627 \u0648\u062E\u0637\u0637\u0647\u0627.</span></div><div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>\u0625\u063A\u0644\u0627\u0642</button></div></div>');
    const draw = () => {
      el.querySelector("#pl-list").innerHTML = S.data.platforms.map((p) => {
        const chs = S.data.channels.filter((c) => c.platformId === p.id).length;
        return '<div class="type-row"><input class="input" value="' + esc(p.name) + '" data-pl="' + esc(p.id) + '"><button class="mini-btn plain" data-types="' + esc(p.id) + '">\u0627\u0644\u0623\u0646\u0648\u0627\u0639 (' + p.types.length + ')</button><button class="icon-mini danger" data-delpl="' + esc(p.id) + '" title="\u062D\u0630\u0641">' + ic("delete", "xs") + '</button></div><span class="help" style="margin:-2px 0 6px">' + chs + " \u0642\u0646\u0627\u0629</span>";
      }).join("");
      wire();
    };
    const wire = () => {
      el.querySelectorAll("[data-pl]").forEach((inp) => inp.addEventListener("change", async () => {
        try {
          await api.updatePlatform({ id: inp.dataset.pl, name: inp.value.trim() });
          await refresh();
        } catch (e) {
          toast2(errText(e) || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
        }
      }));
      el.querySelectorAll("[data-types]").forEach((b) => b.addEventListener("click", () => openTypesManager(b.dataset.types)));
      el.querySelectorAll("[data-delpl]").forEach((b) => b.addEventListener("click", async () => {
        const p = S.data.platforms.find((x) => x.id === b.dataset.delpl);
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0627\u0644\u0645\u0646\u0635\u0629", body: '\u0647\u062A\u062D\u0630\u0641 "' + esc(p.name) + '" \u0648\u0643\u0644 \u0642\u0646\u0648\u0627\u062A\u0647\u0627 \u0648\u062E\u0637\u0637\u0647\u0627.', confirm: "\u0627\u062D\u0630\u0641" });
        if (!ok) return;
        try {
          await api.deletePlatform(p.id);
          await refresh();
          draw();
          toast2("\u0627\u062A\u062D\u0630\u0641\u062A \u0627\u0644\u0645\u0646\u0635\u0629");
        } catch (e) {
          toast2(errText(e) || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
        }
      }));
      el.querySelector("#pl-add").addEventListener("click", async () => {
        const name = el.querySelector("#pl-new").value.trim();
        if (!name) return toast2("\u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u0635\u0629", "err");
        try {
          await api.addPlatform(name);
          el.querySelector("#pl-new").value = "";
          await refresh();
          draw();
          toast2("\u0627\u062A\u0636\u0627\u0641\u062A \u0627\u0644\u0645\u0646\u0635\u0629", "ok");
        } catch (e) {
          toast2(errText(e) || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
        }
      });
    };
    el.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => el.remove()));
    draw();
  }

  // src/renderer/views/assistant.js
  function providerName() {
    const a = S.ai || {};
    if (a.active) return a.active.kind === "gemini" ? "Gemini" : a.active.name || "\u0627\u0644\u0645\u0632\u0648\u062F";
    return "Gemini";
  }
  function activeModel() {
    const a = S.ai && S.ai.active || {};
    return a.model || "";
  }
  function modelLine(r) {
    const who = r && r.provider || providerName();
    const model = r && r.model || S.ai && S.ai.active && S.ai.active.model || "";
    return who + (model ? " \xB7 " + model : "");
  }
  function msgHtml(m, idx) {
    const cls = m.role === "user" ? "user" : m.error ? "err" : "bot";
    let extra = "";
    if (m.apply) {
      extra = '<div class="apply"><button class="mini-btn" data-act="apply-suggestion" data-idx="' + idx + '">\u0637\u0628\u0651\u0642\u0647 \u0639\u0644\u0649 \u0627\u0644\u062E\u0637\u0629</button><button class="mini-btn plain" data-act="dismiss-suggestion" data-idx="' + idx + '">\u0633\u064A\u0628\u0647\u0627</button></div>';
    }
    const text = String(m.content || "").replace(/\*\*(.+?)\*\*/g, "$1");
    const who = m.model ? '<div class="msg-model">\u0631\u062F \u0645\u0646 ' + esc(m.model) + "</div>" : "";
    return '<div class="msg ' + cls + '" dir="auto">' + esc(text) + who + extra + "</div>";
  }
  function renderAssistant() {
    const wrap = document.getElementById("assistant");
    const connected = !!(S.ai && S.ai.connected);
    const pname = providerName();
    const busy = !!S.busy.chat;
    const quick = connected ? [
      '<button class="qbtn" data-act="ai-quick" data-kind="topic">' + ic("another-idea", "xs") + "\u0641\u0643\u0631\u0629 \u0644\u064A\u0648\u0645 \u0641\u0627\u0636\u064A</button>",
      '<button class="qbtn" data-act="ai-quick" data-kind="week">' + ic("ai-distribute", "xs") + "\u0627\u0642\u062A\u0631\u062D \u062C\u062F\u0648\u0644 \u0627\u0644\u0623\u0633\u0628\u0648\u0639</button>",
      '<button class="qbtn" data-act="ai-quick" data-kind="times">' + ic("publish-time", "xs") + "\u0627\u0642\u062A\u0631\u062D \u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0646\u0634\u0631</button>"
    ].join("") : '<button class="qbtn" data-act="connect-ai">\u0627\u0631\u0628\u0637 \u0645\u0641\u062A\u0627\u062D ' + pname + "</button>";
    const log = S.chat.length ? S.chat.map(msgHtml).join("") : '<div class="msg bot" style="border-style:dashed;color:var(--muted)">\u0627\u0633\u0623\u0644\u0646\u064A \u0639\u0646 \u0623\u064A \u062D\u0627\u062C\u0629 \u0641\u064A \u0627\u0644\u062E\u0637\u0629: \u0641\u0643\u0631\u0629 \u0644\u064A\u0648\u0645 \u0641\u0627\u0636\u064A\u060C \u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u060C \u0623\u0648 \u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0646\u0634\u0631 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629.</div>';
    wrap.innerHTML = '<div class="panel asst"><div class="asst-head"><div class="asst-avatar">' + ic("assistant", "sm") + '</div><div><div class="asst-name">\u0627\u0644\u0645\u0633\u0627\u0639\u062F</div><div class="asst-status' + (connected ? "" : " off") + '"><span class="dot"></span>' + (connected ? pname + " \u0645\u062A\u0635\u0644" : "\u0645\u0634 \u0645\u062A\u0635\u0644") + "</div>" + (connected && activeModel() ? '<div class="asst-model" title="\u0627\u0644\u0645\u0648\u062F\u064A\u0644 \u0627\u0644\u0644\u064A \u0628\u064A\u0631\u062F">' + esc(activeModel()) + "</div>" : "") + '</div><button class="link" data-act="connect-ai">' + (connected ? ic("swap", "xs") + "\u062A\u063A\u064A\u064A\u0631" : "\u0627\u0631\u0628\u0637") + "</button></div>" + (connected ? '<div class="asst-note">\u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \xB7 \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0628\u062A\u0631\u0648\u062D \u0644\u0640 ' + esc(pname) + " \u0645\u0628\u0627\u0634\u0631\u0629</div>" : '<div class="asst-note">\u0645\u0646 \u063A\u064A\u0631 \u0645\u0641\u062A\u0627\u062D\u060C \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0648\u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u0634\u063A\u0627\u0644\u064A\u0646 \u0639\u0627\u062F\u064A \u2014 \u0628\u0633 \u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0645\u062A\u0648\u0642\u0641\u0629.</div>') + '<div class="asst-log">' + log + (busy ? '<div class="msg bot"><span class="typing"><i></i><i></i><i></i></span></div>' : "") + '</div><div class="asst-quick">' + quick + '</div><form class="asst-form" id="asst-form"><div class="asst-input"><textarea id="asst-text" rows="1" placeholder="\u0627\u0633\u0623\u0644 \u0639\u0646 \u0627\u0644\u062E\u0637\u0629..." ' + (connected ? "" : "disabled") + '></textarea><button class="send" type="submit" ' + (connected && !busy ? "" : "disabled") + ">" + I.send + "</button></div></form></div>";
    const form = document.getElementById("asst-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const t = document.getElementById("asst-text");
        const v = t.value.trim();
        if (v) {
          t.value = "";
          sendChat(v);
        }
      });
      const ta = document.getElementById("asst-text");
      ta.addEventListener("input", () => {
        ta.style.height = "auto";
        ta.style.height = Math.min(90, ta.scrollHeight) + "px";
      });
      ta.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          form.requestSubmit();
        }
      });
    }
    const logEl = wrap.querySelector(".asst-log");
    if (logEl) logEl.scrollTop = logEl.scrollHeight;
  }
  async function sendChat(text) {
    if (!S.ai || !S.ai.connected) return toast2("\u0627\u0631\u0628\u0637 \u0645\u0641\u062A\u0627\u062D \u0645\u0632\u0648\u062F \u0627\u0644\u0623\u0648\u0644", "err");
    S.chat.push({ role: "user", content: text });
    S.busy.chat = true;
    renderAssistant();
    try {
      const r = await api.ai.chat({ ctx: aiContext(), history: S.chat.map((m) => ({ role: m.role, content: m.content })) });
      S.chat.push({ role: "assistant", content: r.text, model: modelLine(r) });
    } catch (e) {
      S.chat.push({ role: "assistant", content: errText(e) || "\u062A\u0639\u0630\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0644\u0644\u0645\u0633\u0627\u0639\u062F.", error: true });
    }
    S.busy.chat = false;
    renderAssistant();
  }
  async function runQuick(kind) {
    if (!S.ai || !S.ai.connected) return toast2("\u0627\u0631\u0628\u0637 \u0645\u0641\u062A\u0627\u062D \u0645\u0632\u0648\u062F \u0627\u0644\u0623\u0648\u0644", "err");
    const c = ctx();
    if (!c.channel || !c.type) return toast2("\u0623\u0636\u0641 \u0642\u0646\u0627\u0629 \u0627\u0644\u0623\u0648\u0644", "err");
    S.busy.chat = true;
    renderAssistant();
    try {
      if (kind === "topic") {
        const emptyIdx = (() => {
          const days = daysFor(c.channel, c.type, S.weekKey);
          const i = days.findIndex((d) => !d || !d.topic);
          return i === -1 ? S.selectedDay : i;
        })();
        const r = await api.ai.suggest({ kind: "topic", ctx: aiContext({ targetDayName: import_week3.default.dayLabel(S.weekKey, emptyIdx) }) });
        S.chat.push({
          role: "assistant",
          content: "\u0641\u0643\u0631\u0629 \u0644\u064A\u0648\u0645 " + import_week3.default.shortDay(S.weekKey, emptyIdx).name + ":\n" + r.topic + (r.hook ? "\n\u0627\u0644\u062E\u0637\u0627\u0641: " + r.hook : "") + (r.description ? "\n" + r.description : "") + (r.why ? "\n\u0644\u064A\u0647 \u0644\u0644\u0642\u0646\u0627\u0629 \u062F\u064A: " + r.why : "") + (r.time ? "\n\u0645\u0648\u0639\u062F \u0645\u0642\u062A\u0631\u062D: " + import_week3.default.formatTime(r.time) : ""),
          model: modelLine(r),
          apply: { kind: "topic", index: emptyIdx, data: r }
        });
      } else if (kind === "week") {
        const r = await api.ai.suggest({ kind: "week", ctx: aiContext() });
        const lines = r.days.map((d) => import_week3.default.shortDay(S.weekKey, d.index).name + ": " + d.topic + (d.time ? " \u2014 " + import_week3.default.formatTime(d.time) : "")).join("\n");
        S.chat.push({ role: "assistant", content: "\u062E\u0637\u0629 \u0645\u0642\u062A\u0631\u062D\u0629 \u0644\u0644\u0623\u0633\u0628\u0648\u0639:\n" + lines, model: modelLine(r), apply: { kind: "week", data: r } });
      } else if (kind === "times") {
        const r = await api.ai.suggest({ kind: "times", ctx: aiContext() });
        const lines = r.times.map((t) => import_week3.default.shortDay(S.weekKey, t.index).name + ": " + import_week3.default.formatTime(t.time)).join("\n");
        S.chat.push({ role: "assistant", content: "\u0645\u0648\u0627\u0639\u064A\u062F \u0646\u0634\u0631 \u0645\u0642\u062A\u0631\u062D\u0629:\n" + lines, model: modelLine(r), apply: { kind: "times", data: r } });
      }
    } catch (e) {
      S.chat.push({ role: "assistant", content: errText(e) || "\u062A\u0639\u0630\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0644\u0644\u0645\u0633\u0627\u0639\u062F.", error: true });
    }
    S.busy.chat = false;
    renderAssistant();
  }
  async function applySuggestion(idx) {
    const m = S.chat[idx];
    if (!m || !m.apply) return;
    const c = ctx();
    if (!c.channel || !c.type) return toast2("\u0623\u0636\u0641 \u0642\u0646\u0627\u0629 \u0627\u0644\u0623\u0648\u0644", "err");
    const a = m.apply;
    try {
      if (a.kind === "topic") {
        const hook = a.data.hook ? "\u0627\u0644\u062E\u0637\u0627\u0641: " + a.data.hook + "\n" : "";
        await saveDay(a.index, { topic: a.data.topic, description: hook + (a.data.description || ""), duration: a.data.duration, time: a.data.time || void 0, materials: a.data.materials });
        S.selectedDay = a.index;
      } else if (a.kind === "week") {
        for (const d of a.data.days) {
          const existing = daysFor(c.channel, c.type, S.weekKey)[d.index];
          if (existing && existing.topic) continue;
          await saveDay(d.index, { topic: d.topic, description: (d.hook ? "\u0627\u0644\u062E\u0637\u0627\u0641: " + d.hook + "\n" : "") + (d.description || ""), duration: d.duration, time: d.time || void 0, materials: d.materials });
        }
      } else if (a.kind === "times") {
        for (const t of a.data.times) {
          const existing = daysFor(c.channel, c.type, S.weekKey)[t.index];
          if (!existing || !existing.topic) continue;
          await saveDay(t.index, { time: t.time });
        }
      }
      m.apply = null;
      m.content += "\n\n\u2713 \u0627\u062A\u0637\u0628\u0651\u0642 \u0639\u0644\u0649 \u0627\u0644\u062E\u0637\u0629";
      renderAssistant();
      toast2("\u0627\u062A\u0637\u0628\u0651\u0642 \u0639\u0644\u0649 \u0627\u0644\u062E\u0637\u0629");
    } catch (e) {
      toast2(errText(e) || "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u0637\u0628\u064A\u0642", "err");
    }
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    if (t.dataset.act === "ai-quick") runQuick(t.dataset.kind);
    if (t.dataset.act === "apply-suggestion") applySuggestion(Number(t.dataset.idx));
    if (t.dataset.act === "dismiss-suggestion") {
      const m = S.chat[Number(t.dataset.idx)];
      if (m) m.apply = null;
      renderAssistant();
    }
    if (t.dataset.act === "connect-ai") openSettings("ai");
    if (t.dataset.act === "ask-ai-topic") runQuick("topic");
  });

  // src/renderer/views/auth.js
  function mount3() {
    const root = document.getElementById("lock-root");
    root.innerHTML = "";
    const el = document.createElement("div");
    el.className = "lock-screen";
    root.appendChild(el);
    return el;
  }
  function shell(inner, note) {
    return '<div class="lock-card"><div class="lock-mark">' + MARK + '</div><h2 class="lock-title">Pathline</h2>' + (note ? '<p class="lock-note">' + note + "</p>" : "") + inner + "</div>";
  }
  function footer() {
    return '<div class="lock-foot">\u062A\u062E\u0637\u064A\u0637 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \xB7 \u0646\u0633\u062E\u0629 \u0645\u062D\u0644\u064A\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643</div>';
  }
  function renderAuth(mode) {
    if (mode === "setup") return renderSetup();
    return renderLock();
  }
  function renderSetup() {
    const el = mount3();
    el.innerHTML = shell(
      '<div class="lock-body"><div class="field"><label for="lk-user">\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645</label><input class="input" id="lk-user" autocomplete="username" placeholder="\u0627\u0633\u0645\u0643"></div><div class="field"><label for="lk-pass">\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631</label><input class="input" id="lk-pass" type="password" autocomplete="new-password" placeholder="\u0666 \u062D\u0631\u0648\u0641 \u0623\u0648 \u0623\u0631\u0642\u0627\u0645 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644"></div><div class="field"><label for="lk-pass2">\u062A\u0623\u0643\u064A\u062F \u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631</label><input class="input" id="lk-pass2" type="password" autocomplete="new-password"></div><div class="lock-err" id="lk-err"></div><button class="btn primary lock-btn" id="lk-go">\u0627\u0641\u062A\u062D \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C</button><p class="lock-help">\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631 \u0628\u062A\u062A\u062E\u0632\u0646 \u0645\u0634\u0641\u0631\u0629 (\u0647\u0627\u0634) \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643\u060C \u0648\u0645\u0641\u064A\u0634 \u062D\u062F \u064A\u0642\u062F\u0631 \u064A\u0642\u0631\u0627\u0647\u0627. \u0628\u064A\u0627\u0646\u0627\u062A \u062E\u0637\u062A\u0643 \u0645\u0634 \u0628\u062A\u062A\u0642\u0641\u0644 \u0628\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631\u060C \u0641\u0644\u0648 \u0646\u0633\u064A\u062A\u0647\u0627 \u0645\u0641\u064A\u0634 \u064A\u0648\u0645 \u0628\u064A\u0636\u064A\u0639.</p></div>',
      "\u0623\u0648\u0644 \u0645\u0631\u0629 \u062A\u0641\u062A\u062D \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C. \u0627\u0639\u0645\u0644 \u0627\u0633\u0645 \u0648\u0643\u0644\u0645\u0629 \u0633\u0631 \u0644\u0646\u0641\u0633\u0643."
    ) + footer();
    const err = el.querySelector("#lk-err");
    const go = async () => {
      const username = el.querySelector("#lk-user").value.trim();
      const password = el.querySelector("#lk-pass").value;
      const again = el.querySelector("#lk-pass2").value;
      err.textContent = "";
      if (password !== again) {
        err.textContent = "\u0643\u0644\u0645\u062A\u064A\u0646 \u0627\u0644\u0633\u0631 \u0645\u0634 \u0632\u064A \u0628\u0639\u0636.";
        return;
      }
      try {
        const r = await api.auth.setup({ username, password });
        showRecoveryCode(r.recoveryCode);
      } catch (e) {
        err.textContent = errText(e);
      }
    };
    el.querySelector("#lk-go").addEventListener("click", go);
    el.querySelectorAll("#lk-user,#lk-pass,#lk-pass2").forEach((i) => i.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go();
    }));
    el.querySelector("#lk-user").focus();
  }
  function showRecoveryCode(code) {
    const el = mount3();
    el.innerHTML = shell(
      '<div class="lock-body"><div class="lock-note-strong">\u0643\u0648\u062F \u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639</div><div class="recovery-code" id="rc-code">' + esc(code) + '</div><p class="lock-help">\u0627\u0643\u062A\u0628 \u0627\u0644\u0643\u0648\u062F \u062F\u0647 \u0641\u064A \u0645\u0643\u0627\u0646 \u0622\u0645\u0646 (\u0648\u0631\u0642\u0629 \u0623\u0648 \u0645\u062F\u064A\u0631 \u0643\u0644\u0645\u0627\u062A \u0633\u0631). \u0644\u0648 \u0646\u0633\u064A\u062A \u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631\u060C \u0627\u0644\u0643\u0648\u062F \u062F\u0647 \u0628\u064A\u0631\u062C\u0639\u0643 \u0644\u0644\u0628\u0631\u0646\u0627\u0645\u062C \u0645\u0646 \u063A\u064A\u0631 \u0645\u0627 \u062A\u0644\u0645\u0633 \u0623\u064A \u064A\u0648\u0645 \u0645\u0646 \u062E\u0637\u062A\u0643.</p><button class="btn" id="rc-copy">\u0627\u0646\u0633\u062E \u0627\u0644\u0643\u0648\u062F</button><button class="btn primary lock-btn" id="rc-done">\u062F\u062E\u0644\u0646\u064A \u0639\u0644\u0649 \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C</button></div>',
      "\u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u0623\u062E\u064A\u0631\u0629"
    ) + footer();
    el.querySelector("#rc-copy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code);
        el.querySelector("#rc-copy").textContent = "\u0627\u062A\u0646\u0633\u062E";
      } catch (e) {
      }
    });
    el.querySelector("#rc-done").addEventListener("click", () => startApp());
  }
  function renderLock(info) {
    const el = mount3();
    el.innerHTML = shell(
      '<div class="lock-body"><div class="field"><label for="lk-user">\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645</label><input class="input" id="lk-user" autocomplete="username" placeholder="\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645"></div><div class="field"><label for="lk-pass">\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631</label><input class="input" id="lk-pass" type="password" autocomplete="current-password" placeholder="\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631"></div><div class="lock-err" id="lk-err"></div><button class="btn primary lock-btn" id="lk-go">\u0627\u0641\u062A\u062D</button><button class="link-btn" id="lk-forgot">\u0646\u0633\u064A\u062A \u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631\u061F</button></div>',
      "\u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C \u0645\u0642\u0641\u0648\u0644. \u0627\u062F\u062E\u0644 \u0627\u0633\u0645\u0643 \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631."
    ) + footer();
    const err = el.querySelector("#lk-err");
    const go = async () => {
      err.textContent = "";
      try {
        await api.auth.unlock({ username: el.querySelector("#lk-user").value.trim(), password: el.querySelector("#lk-pass").value });
        startApp();
      } catch (e) {
        err.textContent = errText(e);
      }
    };
    el.querySelector("#lk-go").addEventListener("click", go);
    el.querySelectorAll("#lk-user,#lk-pass").forEach((i) => i.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go();
    }));
    el.querySelector("#lk-forgot").addEventListener("click", () => renderRecover());
    el.querySelector("#lk-pass").focus();
  }
  function renderRecover() {
    const el = mount3();
    el.innerHTML = shell(
      '<div class="lock-body"><div class="field"><label for="lk-code">\u0643\u0648\u062F \u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639</label><input class="input mono" id="lk-code" placeholder="XXXX-XXXX-XXXX-XXXX" spellcheck="false"></div><div class="field"><label for="lk-pass">\u0643\u0644\u0645\u0629 \u0633\u0631 \u062C\u062F\u064A\u062F\u0629</label><input class="input" id="lk-pass" type="password" autocomplete="new-password" placeholder="\u0666 \u062D\u0631\u0648\u0641 \u0623\u0648 \u0623\u0631\u0642\u0627\u0645 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644"></div><div class="field"><label for="lk-pass2">\u062A\u0623\u0643\u064A\u062F \u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631</label><input class="input" id="lk-pass2" type="password" autocomplete="new-password"></div><div class="lock-err" id="lk-err"></div><button class="btn primary lock-btn" id="lk-go">\u0631\u062C\u0651\u0639\u0646\u064A \u0644\u0644\u0628\u0631\u0646\u0627\u0645\u062C</button><button class="link-btn" id="lk-back">\u0631\u062C\u0648\u0639</button><p class="lock-help">\u0644\u0648 \u0627\u0644\u0643\u0648\u062F \u0646\u0641\u0633\u0647 \u0636\u0627\u0639 \u0645\u0646\u0643: \u0627\u0642\u0641\u0644 \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C\u060C \u0648\u0641\u064A \u0645\u062C\u0644\u062F \u0628\u064A\u0627\u0646\u0627\u062A\u0647 \u0627\u0645\u0633\u062D \u0645\u0644\u0641 <span class="mono">auth.json</span> \u0628\u0633\u060C \u0648\u0647\u064A\u0641\u062A\u062D\u0644\u0643 \u0634\u0627\u0634\u0629 \u0643\u0644\u0645\u0629 \u0633\u0631 \u062C\u062F\u064A\u062F\u0629. \u0645\u0644\u0641 \u062E\u0637\u062A\u0643 <span class="mono">pathline.json</span> \u0645\u0634 \u0628\u064A\u062A\u0644\u0645\u0633.</p></div>',
      "\u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0628\u0643\u0648\u062F \u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0644\u064A \u0623\u062E\u062F\u062A\u0647 \u0623\u0648\u0644 \u0645\u0631\u0629"
    ) + footer();
    const err = el.querySelector("#lk-err");
    const go = async () => {
      err.textContent = "";
      const password = el.querySelector("#lk-pass").value;
      if (password !== el.querySelector("#lk-pass2").value) {
        err.textContent = "\u0643\u0644\u0645\u062A\u064A\u0646 \u0627\u0644\u0633\u0631 \u0645\u0634 \u0632\u064A \u0628\u0639\u0636.";
        return;
      }
      try {
        await api.auth.recover({ code: el.querySelector("#lk-code").value, password });
        startApp();
      } catch (e) {
        err.textContent = errText(e);
      }
    };
    el.querySelector("#lk-go").addEventListener("click", go);
    el.querySelector("#lk-back").addEventListener("click", () => renderLock());
    el.querySelector("#lk-code").focus();
  }

  // src/renderer/app.js
  var api = window.pathline;
  var S = {
    data: null,
    ai: null,
    apiState: null,
    info: null,
    weekOffset: 0,
    weekKey: "",
    selectedDay: 0,
    busy: {},
    chat: []
  };
  var $ = (sel, root) => (root || document).querySelector(sel);
  var $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  function errText(e) {
    const m = e && e.message || String(e || "\u062D\u0635\u0644 \u062E\u0637\u0623");
    return m.replace(/^Error invoking remote method '[^']*':\s*/, "").replace(/^Error:\s*/, "");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function ctx() {
    const d = S.data;
    const platform = d.platforms.find((p) => p.id === d.settings.activePlatform) || d.platforms[0];
    const channels = d.channels.filter((c) => c.platformId === platform.id);
    const channel = channels.find((c) => c.id === d.settings.activeChannelId) || channels[0] || null;
    const types = platform.types || [];
    const type = types.find((t) => t.id === d.settings.activeTypeId) || types[0] || null;
    return { platform, channels, channel, types, type };
  }
  function dayKind(platform, type) {
    const pid = platform && platform.id || "";
    const tid = type && type.id || "";
    const tname = String(type && type.name || "");
    if (/بوست|post/i.test(tname) || tid === "posts" || tid === "community") return "post";
    return "video";
  }
  function kindTag(platform, type) {
    return dayKind(platform, type) === "post" ? "\u0628\u0648\u0633\u062A" : "\u0641\u064A\u062F\u064A\u0648";
  }
  function daysFor(channel, type, weekKey) {
    const week = channel && type && S.data.plans[channel.id] && S.data.plans[channel.id][type.id] && S.data.plans[channel.id][type.id][weekKey] || {};
    const out = [];
    for (let i = 0; i < 7; i++) out.push(week[String(i)] || null);
    return out;
  }
  function logoUrl(logo) {
    return logo ? "plogo://local/" + logo : "";
  }
  async function refresh(keepScroll) {
    const scrollers = {};
    $$(".week-list, .day-body, .asst-log").forEach((el, i) => {
      scrollers[i] = el.scrollTop;
    });
    const st = await api.getState();
    S.data = st;
    S.ai = st.ai;
    S.apiState = st.api;
    S.info = st.info;
    applyTheme();
    renderAll();
    if (keepScroll) $$(".week-list, .day-body, .asst-log").forEach((el, i) => {
      if (scrollers[i] != null) el.scrollTop = scrollers[i];
    });
  }
  function applyTheme() {
    const theme = S.data && S.data.settings.theme || "dark";
    document.documentElement.dataset.theme = theme;
    ["#tb-mark", "#brand-mark"].forEach((sel) => {
      const el = $(sel);
      if (el && !el.innerHTML) el.innerHTML = MARK;
    });
  }
  function renderPlatformTabs() {
    const d = S.data;
    const wrap = $("#platform-tabs");
    wrap.innerHTML = d.platforms.map((p) => {
      const n = d.channels.filter((c) => c.platformId === p.id).length;
      return '<button class="ptab' + (p.id === d.settings.activePlatform ? " active" : "") + '" data-act="platform" data-id="' + esc(p.id) + '">' + ic(platformIcon(p), "sm") + '<span class="ptab-name">' + esc(p.name) + "</span>" + (n ? '<span class="pcount">' + n + "</span>" : "") + "</button>";
    }).join("");
  }
  function renderToolbar() {
    const c = ctx();
    const chWrap = $("#channel-chips");
    chWrap.innerHTML = c.channels.map((ch) => {
      const logo = ch.logo ? '<img class="logo" src="' + logoUrl(ch.logo) + '" alt="">' : ic(platformIcon(c.platform), "xs");
      return '<button class="chip' + (c.channel && ch.id === c.channel.id ? " active" : "") + '" data-act="channel" data-id="' + esc(ch.id) + '">' + logo + "<span>" + esc(ch.name) + "</span></button>";
    }).join("") || '<span class="tb-label" style="color:var(--dim)">\u0645\u0641\u064A\u0634 \u0642\u0646\u0648\u0627\u062A \u0644\u0633\u0647</span>';
    const typeWrap = $("#type-chips");
    typeWrap.innerHTML = c.types.map(
      (t) => '<button class="chip' + (c.type && t.id === c.type.id ? " active" : "") + '" data-act="type" data-id="' + esc(t.id) + '">' + ic(typeIcon(t), "xs") + esc(t.name) + "</button>"
    ).join("");
    const sub = $("#brand-sub");
    if (sub) sub.textContent = c.channel ? c.channel.name + " \xB7 " + (c.type ? c.type.name : "") : "\u062E\u0637 \u0623\u0633\u0628\u0648\u0639\u064A \u0644\u0643\u0644 \u0642\u0646\u0627\u0629";
  }
  function renderWho() {
    const p = S.data && S.data.profile || {};
    const name = String(p.username || "");
    const who = $("#who-name");
    if (who) who.textContent = name || "\u2014";
    const img = $("#avatar-img");
    const ini = $("#avatar-initial");
    if (!img || !ini) return;
    if (p.photo) {
      img.src = "plogo://local/" + p.photo;
      img.style.display = "block";
      ini.style.display = "none";
    } else {
      img.removeAttribute("src");
      img.style.display = "none";
      ini.style.display = "grid";
      ini.textContent = name.trim().charAt(0) || "\u0648";
    }
  }
  function renderAll() {
    if (!S.data) return;
    renderWho();
    renderPlatformTabs();
    renderToolbar();
    const label = $("#week-label");
    label.textContent = import_week4.default.weekLabel(S.weekKey);
    renderWeek();
    renderDay();
    renderAssistant();
  }
  function selectPlatform(id) {
    const d = S.data;
    const ch = d.channels.find((c) => c.platformId === id);
    S.selectedDay = 0;
    api.setSettings({ activePlatform: id, activeChannelId: ch ? ch.id : null, activeTypeId: null }).then(() => refresh());
  }
  function selectChannel(id) {
    S.selectedDay = 0;
    api.setSettings({ activeChannelId: id }).then(() => refresh());
  }
  function selectType(id) {
    S.selectedDay = 0;
    api.setSettings({ activeTypeId: id }).then(() => refresh());
  }
  function selectDay(i) {
    S.selectedDay = i;
    renderWeek();
    renderDay();
  }
  function shiftWeek(delta) {
    S.weekOffset += delta;
    S.weekKey = import_week4.default.shiftWeek(S.weekKey, delta);
    api.setSettings({ weekOffset: S.weekOffset }).then(() => refresh());
    renderAll();
  }
  async function saveDay(index, patch, extraIndex) {
    const c = ctx();
    if (!c.channel || !c.type) return toast2("\u0623\u0636\u0641 \u0642\u0646\u0627\u0629 \u0627\u0644\u0623\u0648\u0644", "err");
    await api.setDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, patch, extraIndex });
    await refresh(true);
  }
  async function deleteDay(index, extraIndex) {
    const c = ctx();
    await api.deleteDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, extraIndex });
    await refresh(true);
  }
  async function moveDay(from, to) {
    const c = ctx();
    await api.moveDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, from, to });
    S.selectedDay = to;
    await refresh(true);
    toast2("\u0627\u062A\u0646\u0642\u0644 \u0644\u0640 " + import_week4.default.shortDay(S.weekKey, to).name);
  }
  function aiContext(extra) {
    const c = ctx();
    const days = daysFor(c.channel, c.type, S.weekKey);
    const prevKey = import_week4.default.shiftWeek(S.weekKey, -1);
    const prev = daysFor(c.channel, c.type, prevKey).filter(Boolean).map((d) => d.topic);
    return Object.assign({
      platform: c.platform ? c.platform.name : "",
      channel: c.channel ? c.channel.name : "",
      channelNiche: c.channel && c.channel.niche || "",
      channelAudience: c.channel && c.channel.audience || "",
      channelTone: c.channel && c.channel.tone || "",
      type: c.type ? c.type.name : "",
      weekLabel: import_week4.default.weekLabel(S.weekKey),
      weekKey: S.weekKey,
      days: days.map((d, i) => ({
        index: i,
        name: import_week4.default.dayLabel(S.weekKey, i),
        topic: d ? d.topic : "",
        time: d ? d.time : "",
        montage: d ? d.montage : "none"
      })),
      previous: prev
    }, extra || {});
  }
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const act = t.dataset.act;
    const id = t.dataset.id;
    const num = Number(t.dataset.num);
    try {
      if (act === "platform") return selectPlatform(id);
      if (act === "channel") return selectChannel(id);
      if (act === "type") return selectType(id);
      if (act === "day") return selectDay(num);
      if (act === "week-prev") return shiftWeek(-1);
      if (act === "week-next") return shiftWeek(1);
      if (act === "week-today") {
        S.weekOffset = 0;
        S.weekKey = import_week4.default.weekKeyOf(/* @__PURE__ */ new Date());
        renderAll();
        return api.setSettings({ weekOffset: 0 });
      }
      if (act === "add-channel") return openChannelDialog(null);
      if (act === "edit-channel") return openChannelDialog(ctx().channel);
      if (act === "delete-channel") {
        const c = ctx();
        if (!c.channel) return;
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0627\u0644\u0642\u0646\u0627\u0629", body: '\u0647\u062A\u062D\u0630\u0641 "' + esc(c.channel.name) + '" \u0648\u0643\u0644 \u062E\u0637\u0637\u0647\u0627. \u0645\u0641\u064A\u0634 \u0631\u062C\u0648\u0639.', confirm: "\u0627\u062D\u0630\u0641" });
        if (ok) {
          await api.deleteChannel(c.channel.id);
          await refresh();
          toast2("\u0627\u062A\u062D\u0630\u0641\u062A \u0627\u0644\u0642\u0646\u0627\u0629");
        }
        return;
      }
      if (act === "settings") return openSettings();
      if (act === "manage-types") return openPlatformsManager();
      if (act === "edit-day") return openDayEditor(num, false);
      if (act === "edit-extra") return openDayEditor(num, false, null, Number(t.dataset.extra));
      if (act === "del-extra") {
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0627\u0644\u0645\u0648\u0636\u0648\u0639", body: "\u0647\u062A\u0634\u064A\u0644 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0627\u0644\u0625\u0636\u0627\u0641\u064A \u062F\u0647 \u0645\u0646 \u0627\u0644\u064A\u0648\u0645.", confirm: "\u0627\u062D\u0630\u0641" });
        if (ok) {
          await deleteDay(num, Number(t.dataset.extra));
          toast2("\u0627\u062A\u062D\u0630\u0641");
        }
        return;
      }
      if (act === "toggle-extra-montage" || act === "toggle-extra-publish") {
        const c0 = ctx();
        const d0 = daysFor(c0.channel, c0.type, S.weekKey)[num];
        const ex = d0 && d0.more && d0.more[Number(t.dataset.extra)];
        if (!ex) return;
        const patch = act === "toggle-extra-montage" ? ex.montage === "done" ? { montage: "progress", progress: ex.progress } : { montage: "done", progress: 100 } : ex.published ? { published: false } : { published: true, montage: "done", progress: 100 };
        await saveDay(num, patch, Number(t.dataset.extra));
        return;
      }
      if (act === "add-day") return openDayEditor(num, true);
      if (act === "del-day") {
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0627\u0644\u064A\u0648\u0645", body: "\u0647\u062A\u0634\u064A\u0644 \u0645\u0648\u0636\u0648\u0639 \u0627\u0644\u064A\u0648\u0645 \u062F\u0647 \u0645\u0646 \u0627\u0644\u062E\u0637\u0629.", confirm: "\u0627\u062D\u0630\u0641" });
        if (ok) {
          await deleteDay(num);
          toast2("\u0627\u062A\u062D\u0630\u0641");
        }
        return;
      }
      if (act === "move-day") return openDayEditor(num, false, "move");
      if (act === "set-montage") {
        await saveDay(num, { montage: t.dataset.state });
        return;
      }
      if (act === "toggle-montage") {
        const c0 = ctx();
        const d0 = daysFor(c0.channel, c0.type, S.weekKey)[num];
        if (!d0) return;
        const done = d0.montage === "done";
        await saveDay(num, done ? { montage: "progress", progress: d0.progress } : { montage: "done", progress: 100 });
        return;
      }
      if (act === "toggle-publish" || act === "set-publish") {
        const c0 = ctx();
        const d0 = daysFor(c0.channel, c0.type, S.weekKey)[num];
        if (!d0) return;
        const on = act === "set-publish" ? t.dataset.state === "true" : !d0.published;
        await saveDay(num, on ? { published: true, montage: "done", progress: 100 } : { published: false });
        return;
      }
      if (act === "toggle-step") {
        const c = ctx();
        const d = daysFor(c.channel, c.type, S.weekKey)[num];
        if (!d) return;
        const steps = Object.assign({}, d.steps, { [t.dataset.step]: !d.steps[t.dataset.step] });
        const patch = { steps };
        if (t.dataset.step === "montage" && steps.montage && d.montage !== "done") {
          patch.montage = "done";
          patch.progress = 100;
        }
        await saveDay(num, patch);
        return;
      }
      if (act === "close-modal") {
        const b = t.closest(".backdrop");
        if (b) b.remove();
        return;
      }
      if (act === "lock-now") {
        await api.auth.lock();
        S.data = null;
        ["#week-panel", "#day-panel", "#assistant", "#channel-chips", "#type-chips", "#platform-tabs", "#overlay-root", "#lock-root"].forEach((sel) => {
          const el = document.querySelector(sel);
          if (el) el.innerHTML = "";
        });
        renderAuth("lock");
        return;
      }
    } catch (err) {
      toast2(err.message || "\u062D\u0635\u0644 \u062E\u0637\u0623", "err");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const b = $(".backdrop");
      if (b && !b.dataset.sticky) b.remove();
    }
    if (e.key === "ArrowLeft" && (e.ctrlKey || e.metaKey)) shiftWeek(1);
    if (e.key === "ArrowRight" && (e.ctrlKey || e.metaKey)) shiftWeek(-1);
  });
  var wired = false;
  function wireWindow() {
    if (wired) return;
    wired = true;
    $("#tb-min").onclick = () => api.win.minimize();
    $("#tb-max").onclick = () => api.win.maximize();
    $("#tb-close").onclick = () => api.win.close();
    $("#week-prev").onclick = () => shiftWeek(-1);
    $("#week-next").onclick = () => shiftWeek(1);
    $("#week-today").onclick = () => {
      S.weekOffset = 0;
      S.weekKey = import_week4.default.weekKeyOf(/* @__PURE__ */ new Date());
      renderAll();
      api.setSettings({ weekOffset: 0 });
    };
    $("#btn-add-channel").onclick = () => openChannelDialog(null);
    $("#btn-settings").onclick = () => openSettings();
    $("#btn-manage-types").onclick = () => openPlatformsManager();
    api.onDataChanged(() => refresh(true));
  }
  async function startApp() {
    const st = await api.getState();
    S.data = st;
    S.ai = st.ai;
    S.apiState = st.api;
    S.info = st.info;
    S.weekOffset = st.settings.weekOffset || 0;
    S.weekKey = S.weekOffset ? import_week4.default.shiftWeek(import_week4.default.weekKeyOf(/* @__PURE__ */ new Date()), S.weekOffset) : import_week4.default.weekKeyOf(/* @__PURE__ */ new Date());
    const lock = document.getElementById("lock-root");
    if (lock) lock.innerHTML = "";
    applyTheme();
    wireWindow();
    renderAll();
    if (!st.settings.onboardingDone) {
      if (st.ai && st.ai.connected) api.setSettings({ onboardingDone: true });
      else openFirstRun();
    }
  }
  async function boot() {
    const a = await api.auth.state();
    if (!a.configured || !a.unlocked) {
      renderAuth(a.configured ? "lock" : "setup");
      return;
    }
    await startApp();
  }
  boot().catch((e) => {
    document.body.innerHTML = '<pre style="color:#f88;padding:20px">' + esc(e.stack || e.message) + "</pre>";
  });
})();
