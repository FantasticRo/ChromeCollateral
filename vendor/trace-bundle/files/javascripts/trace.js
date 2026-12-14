/* Chrome & Collateral (Trace): progressive enhancements for the generated posts.
   Runs on first load and after every instant navigation (Material's document$).
   Each step only reshapes markup that matches the weekly generator's patterns;
   anything that doesn't match is left exactly as written, and the trace itself
   is pure CSS, so the page reads fine with this script off. */
(function () {
  "use strict";

  // "+3.24%", "-35.17", "+14.0 bps": a whole cell that is one signed number
  var SIGNED = /^[+\-−]\s?\$?[\d,]*\.?\d+\s?(%|bps|k|K|M|B|x)?$/;
  // "Bitcoin (BTC) · $47,937 (+3.24% 7d)"
  var QUOTE = /^(.+?)\s*\(([A-Za-z0-9.\-]{1,12})\)\s*[·•|]\s*(\$?[\d,]+(?:\.\d+)?)\s*\(\s*([+\-−][\d,]*\.?\d+%)\s*([0-9]+\s?[a-zA-Z]+)?\s*\)$/;
  // "keeper_timing: uncalibrated": a status line from the pipeline
  var STATUS = /^[a-z][a-z0-9]*_[a-z0-9_]+:\s/;
  // words left out of routing keys
  var STOP = { A: 1, AN: 1, AND: 1, THE: 1, FOR: 1, OF: 1, TO: 1, IN: 1, ON: 1, WITH: 1, VS: 1 };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // Heading text without Material's permalink anchor
  function textOf(node) {
    var clone = node.cloneNode(true);
    clone.querySelectorAll(".headerlink").forEach(function (a) { a.remove(); });
    return clone.textContent.replace(/\s+/g, " ").trim();
  }

  // "Macro & Liquidity Tripwire" -> "MACRO_LIQUIDITY_TRIPWIRE"
  function routingKey(title) {
    return title.toUpperCase().replace(/['’]/g, "").split(/[^A-Z0-9.]+/)
      .filter(function (w) { return w && !STOP[w]; }).join("_").replace(/\./g, "");
  }

  // "// 02 KEY" micro-label: number, cyan slashes, key
  function tag(cls, num, key) {
    var t = el("span", "cc-tag" + (cls ? " " + cls : ""));
    t.setAttribute("aria-hidden", "true");
    if (num) t.appendChild(document.createTextNode(num + " "));
    t.appendChild(el("b", null, "//"));
    t.appendChild(document.createTextNode(" " + key));
    return t;
  }

  function direction(t) {
    var m = /^([+\-−])\s?\$?([\d,]*\.?\d+)/.exec(t.trim());
    if (!m) return null;
    if (parseFloat(m[2].replace(/,/g, "")) === 0) return "cc-flat";
    return m[1] === "+" ? "cc-up" : "cc-down";
  }

  function emOnly(p) {
    var first = p.firstElementChild;
    return p.children.length === 1 && first.tagName === "EM" &&
      p.textContent.trim() === first.textContent.trim();
  }

  // Title: telemetry line under it, and the issue tag above it on weekly posts
  function masthead(root) {
    var h1 = root.querySelector("h1");
    if (!h1 || h1.hasAttribute("data-cc")) return;
    h1.setAttribute("data-cc", "");
    var lead = h1.nextElementSibling;
    if (lead && lead.tagName === "P" && emOnly(lead)) {
      lead.classList.add("cc-telemetry");
      var date = /(\d{4}-\d{2}-\d{2})/.exec(lead.textContent);
      if (date) h1.parentNode.insertBefore(tag("cc-tag--mast", "", "WEEKLY_REVIEW · ISSUE " + date[1]), h1);
    }
  }

  // "2. Macro & Liquidity Tripwire" -> "02 // MACRO_LIQUIDITY_TRIPWIRE" over the title
  function sectionTags(root) {
    root.querySelectorAll("h2:not([data-cc])").forEach(function (h) {
      h.setAttribute("data-cc", "");
      var first = h.firstChild;
      var num = "";
      if (first && first.nodeType === 3) {
        var m = /^\s*(\d{1,2})\.\s+/.exec(first.nodeValue);
        if (m) {
          num = (m[1].length < 2 ? "0" : "") + m[1];
          first.nodeValue = first.nodeValue.slice(m[0].length);
          h.insertBefore(el("span", "cc-sr", m[1] + ". "), first);
        }
      }
      h.insertBefore(tag("", num, routingKey(textOf(h).replace(/^\d+\.\s*/, ""))), h.firstChild);
    });
  }

  // Asset h3 -> name, ticker, price, signed change
  function quoteHeads(root) {
    root.querySelectorAll("h3:not([data-cc])").forEach(function (h) {
      h.setAttribute("data-cc", "");
      var m = QUOTE.exec(textOf(h));
      if (!m) return;
      var link = h.querySelector(".headerlink");
      h.textContent = "";
      h.classList.add("cc-quote");
      h.appendChild(el("span", "cc-quote__name", m[1]));
      h.appendChild(el("span", "cc-tick", m[2]));
      h.appendChild(el("span", "cc-quote__px", m[3]));
      var chg = el("span", "cc-quote__chg " + (direction(m[4]) || "cc-flat"), m[4]);
      if (m[5]) chg.appendChild(el("span", "cc-quote__win", m[5]));
      h.appendChild(chg);
      if (link) h.appendChild(link);
    });
  }

  // Class notes under quote heads, pipeline status lines, closing fine print
  function notes(root) {
    root.querySelectorAll("p").forEach(function (p) {
      if (p.classList.contains("cc-telemetry")) return;
      if (STATUS.test(p.textContent.trim())) p.classList.add("cc-status");
      if (!emOnly(p)) return;
      var prev = p.previousElementSibling;
      if (prev && prev.tagName === "H3") p.classList.add("cc-note");
    });
    var last = root.lastElementChild;
    if (last && last.tagName === "P" && emOnly(last) && !last.classList.contains("cc-telemetry")) {
      last.classList.add("cc-fineprint");
    }
  }

  // Signed cells take direction colors; nil cells dim; a "flags" column becomes chips
  function readouts(root) {
    root.querySelectorAll("table:not([class]):not([data-cc])").forEach(function (t) {
      t.setAttribute("data-cc", "");
      var flagCol = -1;
      var head = t.tHead && t.tHead.rows[0];
      if (head) {
        Array.prototype.forEach.call(head.cells, function (c, i) {
          if (/^flags?$/i.test(c.textContent.trim())) flagCol = i;
        });
      }
      Array.prototype.forEach.call(t.tBodies, function (body) {
        Array.prototype.forEach.call(body.rows, function (r) {
          var sym = r.cells[0] && r.cells[0].querySelector(":scope > strong:only-child");
          if (sym && /^[A-Z0-9][A-Z0-9.\/\-]{1,9}$/.test(sym.textContent.trim())) sym.classList.add("cc-sym");
          Array.prototype.forEach.call(r.cells, function (c, i) {
            if (c.children.length) return;
            var txt = c.textContent.trim();
            var d = SIGNED.test(txt) ? direction(txt) : null;
            if (d) c.classList.add(d);
            else if (/^(-|—|n\/a)$/i.test(txt)) c.classList.add("cc-nil");
            else if (i === flagCol && txt) {
              c.textContent = "";
              c.appendChild(el("span", "cc-flag", txt));
            }
          });
        });
      });
    });
  }

  // Generated SVG charts -> numbered figures that open full size
  function figures(root) {
    var n = 0;
    root.querySelectorAll("img").forEach(function (img) {
      if (img.closest(".cc-fig, a")) return;
      var src = img.getAttribute("src") || "";
      if (!/\.svg(\?|#|$)/i.test(src)) return;
      n += 1;
      var file = (src.split("/").pop() || "").replace(/\.svg.*$/i, "");
      var fig = el("figure", "cc-fig");
      var a = el("a", "cc-screen");
      a.href = img.src;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "Open chart full size: " + (img.alt || file));
      var cap = el("figcaption");
      var label = el("span");
      label.appendChild(document.createTextNode("FIG " + (n < 10 ? "0" : "") + n + " "));
      label.appendChild(el("b", null, "//"));
      label.appendChild(document.createTextNode(" " + file.toUpperCase().replace(/[^A-Z0-9]+/g, "_")));
      cap.appendChild(label);
      if (img.alt) cap.appendChild(el("span", "cc-alt", img.alt));
      var holder = img.parentNode;
      var alone = holder.tagName === "P" && holder.children.length === 1 && !holder.textContent.trim();
      if (alone) holder.replaceWith(fig);
      else holder.insertBefore(fig, img);
      a.appendChild(img);
      fig.appendChild(a);
      fig.appendChild(cap);
    });
  }

  // The section being read lights its node green
  function lightCurrent() {
    var heads = document.querySelectorAll(".md-content__inner h2");
    if (!heads.length) return;
    var line = window.innerHeight * 0.3;
    var current = null;
    heads.forEach(function (h) { if (h.getBoundingClientRect().top <= line) current = h; });
    heads.forEach(function (h) {
      if (h === current) h.setAttribute("data-cc-active", "");
      else h.removeAttribute("data-cc-active");
    });
  }
  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () { queued = false; lightCurrent(); });
  }
  if (!window.__ccTraceScroll) {
    window.__ccTraceScroll = true;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  function enhance() {
    var root = document.querySelector(".md-content__inner");
    if (!root) return;
    [masthead, sectionTags, quoteHeads, notes, readouts, figures].forEach(function (step) {
      try { step(root); } catch (e) { /* leave the markup as written */ }
    });
    lightCurrent();
  }

  if (window.document$ && typeof window.document$.subscribe === "function") {
    window.document$.subscribe(enhance);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enhance);
  } else {
    enhance();
  }
})();
