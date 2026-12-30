/*
 * NeuronProcess lightweight i18n (EN/ES/JA).
 *
 * - Swaps every [data-i18n="key"] element to the active language using the
 *   dictionary in translations.js (window.translations).
 * - Language selection priority:
 *     0) ?lang=en|es|ja in the address (counts as a manual choice)
 *     1) explicit manual choice (remembered forever)
 *     2) fast synchronous guess from browser language (no flash)
 *     3) geo-IP country refinement: English-speaking country -> EN, Japan -> JA,
 *        else -> ES. A Japanese browser stays in Japanese in any country.
 * - Exposes window.setLanguage('en'|'es'|'ja') for the header toggle.
 * - Japanese lives in translations-ja.js and is fetched only when it is needed.
 */
(function () {
  "use strict";

  var DEFAULT_LANG = "es";
  var SUPPORTED = ["en", "es", "ja"];
  var JA_SRC = "assets/js/translations-ja.js?v=20261229";
  var wanted = null; // the last language asked for, while Japanese is loading

  // Countries where English is the primary web language -> show English.
  // Everyone else falls through to Spanish (per business rule).
  var EN_COUNTRIES = {
    US: 1, GB: 1, CA: 1, AU: 1, NZ: 1, IE: 1, ZA: 1, IN: 1, SG: 1, PH: 1,
    NG: 1, GH: 1, KE: 1, JM: 1, TT: 1, BZ: 1, BS: 1, BB: 1, MT: 1, GY: 1,
    FJ: 1, PG: 1, ZW: 1, UG: 1, ZM: 1
  };

  function ls(get, key, val) {
    try {
      if (get) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) { /* storage unavailable (private mode) */ }
    return null;
  }

  function injectStyles() {
    if (document.getElementById("np-i18n-style")) return;
    var css =
      ".lang-switch{display:inline-flex;border:1px solid rgba(255,255,255,.45);" +
      "border-radius:20px;overflow:hidden;margin-left:1rem;vertical-align:middle}" +
      ".lang-switch button{background:transparent;border:0;color:#fff;opacity:.8;" +
      "font:600 0.8rem/1 'Space Grotesk','Inter',sans-serif;padding:.35rem .7rem;cursor:pointer;" +
      "transition:opacity .15s,background .15s}" +
      ".lang-switch button:hover{opacity:1}" +
      ".lang-switch button.active{background:#85CED1;color:#0A1628;opacity:1}" +
      // On mobile the BizLand header assigns order:1 to the logo, so an
      // unordered switcher (order:0) renders BEFORE the logo and overlaps it.
      // Pin it after the logo, next to the hamburger.
      "@media (max-width:1200px){.header .lang-switch{order:2;margin-left:0;" +
      "margin-right:.5rem}}" +
      "@media (max-width:480px){.header .lang-switch{flex-shrink:0;margin-right:.3rem}" +
      ".header .lang-switch button{padding:.45rem .42rem;font-size:.72rem;white-space:nowrap}" +
      ".header .logo img{max-height:28px}.header .logo .sitename{font-size:20px!important}}" +
      "html[lang=ja]{--default-font:'Inter','Noto Sans JP','Hiragino Sans','Yu Gothic',sans-serif;" +
      "--heading-font:'Space Grotesk','Noto Sans JP','Hiragino Sans','Yu Gothic',sans-serif;" +
      "--nav-font:'Space Grotesk','Noto Sans JP','Hiragino Sans','Yu Gothic',sans-serif;" +
      "--mono-font:'JetBrains Mono','Noto Sans JP',monospace}" +
      "html[lang=ja] :is(h1,h2,h3,h4,h5,h6){word-break:auto-phrase;overflow-wrap:anywhere;letter-spacing:0}" +
      "html[lang=ja] main :is(h2,h3,h4,h5,h6){line-height:1.4}" +
      "html[lang=ja] .section-title p{text-wrap:balance}" +
      "html[lang=ja] .ns-title{line-height:1.2}";
    var s = document.createElement("style");
    s.id = "np-i18n-style";
    s.appendChild(document.createTextNode(css));
    document.head.appendChild(s);
  }

  function loadJapanese(done) {
    var font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;600&display=swap";
    document.head.appendChild(font);
    var s = document.createElement("script");
    s.src = JA_SRC;
    s.onload = done;
    s.onerror = function () { s.remove(); font.remove(); if (wanted === "ja") applyLang("en"); };
    document.head.appendChild(s);
  }

  function applyLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = DEFAULT_LANG;
    wanted = lang;
    if (lang === "ja" && !(window.translations && window.translations.ja)) {
      loadJapanese(function () { if (wanted === "ja" && window.translations.ja) applyLang("ja"); });
      return;
    }
    var dict = (window.translations &&
      (window.translations[lang] || window.translations[DEFAULT_LANG])) || {};

    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var t = dict[el.getAttribute("data-i18n")];
      if (t == null) continue;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        el.placeholder = t;
      } else if (t.indexOf("<") !== -1) {
        el.innerHTML = t;
      } else {
        el.textContent = t;
      }
    }

    // Translatable attributes, e.g. <meta data-i18n-content="meta_desc">
    var metas = document.querySelectorAll("[data-i18n-content]");
    for (var j = 0; j < metas.length; j++) {
      var m = metas[j];
      var mt = dict[m.getAttribute("data-i18n-content")];
      if (mt != null) m.setAttribute("content", mt);
    }

    document.documentElement.lang = lang;
    // Browser tab title: only Japanese has its own, the rest keep the page's.
    if (!applyLang.title) applyLang.title = document.title;
    var page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
    document.title = (dict.page_titles && dict.page_titles[page]) || applyLang.title;
    syncSwitcher(lang);
    try { window.dispatchEvent(new CustomEvent("np:lang", { detail: lang })); } catch (e) {}
  }

  function syncSwitcher(lang) {
    var btns = document.querySelectorAll("[data-lang-btn]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("active", btns[i].getAttribute("data-lang-btn") === lang);
    }
  }

  function guessFromBrowser() {
    var langs = (navigator.languages && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || ""];
    for (var i = 0; i < langs.length; i++) {
      var l = (langs[i] || "").toLowerCase();
      if (l.indexOf("en") === 0) return "en";
      if (l.indexOf("es") === 0) return "es";
      if (l.indexOf("ja") === 0) return "ja";
    }
    return null;
  }

  function detectByCountry() {
    if (!window.fetch) return Promise.resolve(null);
    return fetch("https://api.country.is/", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        var c = d && d.country ? String(d.country).toUpperCase() : "";
        return c === "JP" ? "ja" : EN_COUNTRIES[c] ? "en" : "es";
      })
      .catch(function () { return null; });
  }

  function setLanguage(lang, manual) {
    if (SUPPORTED.indexOf(lang) === -1) return;
    applyLang(lang);
    ls(false, "user_lang", lang);
    if (manual) ls(false, "user_lang_manual", "1");
  }

  function init() {
    injectStyles();

    // 0) A link can carry the language, e.g. from the Japanese factory page.
    var asked = /[?&]lang=(en|es|ja)\b/.exec(location.search);
    if (asked) { setLanguage(asked[1], true); return; }

    var stored = ls(true, "user_lang");
    var manual = ls(true, "user_lang_manual");

    // 1) Respect an explicit manual choice forever.
    if (manual && SUPPORTED.indexOf(stored) !== -1) {
      applyLang(stored);
      return;
    }

    // 2) Fast synchronous guess so there is no flash of the wrong language.
    var fast = (SUPPORTED.indexOf(stored) !== -1) ? stored
      : (guessFromBrowser() || DEFAULT_LANG);
    applyLang(fast);

    // 3) Refine by country once, then cache.
    if (fast !== "ja" && !ls(true, "user_lang_geo")) {
      detectByCountry().then(function (lang) {
        ls(false, "user_lang_geo", "1");
        if (!lang || ls(true, "user_lang_manual")) return; // user chose meanwhile
        if (lang !== document.documentElement.lang) applyLang(lang);
        ls(false, "user_lang", lang);
      });
    }
  }

  window.setLanguage = function (lang) { setLanguage(lang, true); };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
