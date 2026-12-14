/* Chrome & Collateral (Trace): progressive enhancements for generated posts. */
(function () {
  "use strict";

  var rules = window.CCTraceRules;
  if (!rules) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function textOf(node) {
    var clone = node.cloneNode(true);
    clone.querySelectorAll(".headerlink").forEach(function (a) { a.remove(); });
    return clone.textContent.replace(/\s+/g, " ").trim();
  }

  function tag(cls, num, key) {
    var t = el("span", "cc-tag" + (cls ? " " + cls : ""));
    t.setAttribute("aria-hidden", "true");
    if (num) t.appendChild(document.createTextNode(num + " "));
    t.appendChild(el("b", null, "//"));
    t.appendChild(document.createTextNode(" " + key));
    return t;
  }

  function emOnly(p) {
    var first = p.firstElementChild;
    return p.children.length === 1 && first.tagName === "EM" &&
      p.textContent.trim() === first.textContent.trim();
  }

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

  function sectionTags(root) {
    root.querySelectorAll("h2:not([data-cc])").forEach(function (h) {
      h.setAttribute("data-cc", "");
      var parsed = rules.splitSectionHeading(textOf(h));
      var first = h.firstChild;
      if (parsed.srPrefix && first && first.nodeType === 3) {
        var prefix = /^\s*\d{1,2}\.\s+/.exec(first.nodeValue);
        if (prefix) {
          first.nodeValue = first.nodeValue.slice(prefix[0].length);
          h.insertBefore(el("span", "cc-sr", parsed.srPrefix), first);
        }
      }
      h.insertBefore(tag("", parsed.num, parsed.key), h.firstChild);
    });
  }

  function quoteHeads(root) {
    root.querySelectorAll("h3:not([data-cc])").forEach(function (h) {
      h.setAttribute("data-cc", "");
      var quote = rules.parseQuoteHeading(textOf(h));
      if (!quote) return;
      var link = h.querySelector(".headerlink");
      h.textContent = "";
      h.classList.add("cc-quote");
      h.appendChild(el("span", "cc-quote__name", quote.name));
      h.appendChild(el("span", "cc-tick", quote.ticker));
      h.appendChild(el("span", "cc-quote__px", quote.price));
      var chg = el("span", "cc-quote__chg " + quote.direction, quote.change);
      if (quote.window) chg.appendChild(el("span", "cc-quote__win", quote.window));
      h.appendChild(chg);
      if (link) h.appendChild(link);
    });
  }

  function notes(root) {
    root.querySelectorAll("p").forEach(function (p) {
      if (p.classList.contains("cc-telemetry")) return;
      if (rules.isStatusLine(p.textContent)) p.classList.add("cc-status");
      if (!emOnly(p)) return;
      var prev = p.previousElementSibling;
      if (prev && prev.tagName === "H3") p.classList.add("cc-note");
    });
    var last = root.lastElementChild;
    if (last && last.tagName === "P" && emOnly(last) && !last.classList.contains("cc-telemetry")) {
      last.classList.add("cc-fineprint");
    }
  }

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
          if (sym && rules.isSymbolToken(sym.textContent)) sym.classList.add("cc-sym");
          Array.prototype.forEach.call(r.cells, function (c, i) {
            if (c.children.length) return;
            var txt = c.textContent.trim();
            var classification = rules.classifyCell(txt, i === flagCol);
            if (classification === "cc-flag") {
              c.textContent = "";
              c.appendChild(el("span", "cc-flag", txt));
            } else if (classification) {
              c.classList.add(classification);
            }
          });
        });
      });
    });
  }

  function figures(root) {
    var n = 0;
    root.querySelectorAll("img").forEach(function (img) {
      if (img.closest(".cc-fig, a")) return;
      var src = img.getAttribute("src") || "";
      if (!/\.svg(\?|#|$)/i.test(src)) return;
      n += 1;
      var meta = rules.figureMeta(n, src);
      if (!meta) return;
      var fig = el("figure", "cc-fig");
      var a = el("a", "cc-screen");
      a.href = img.src;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "Open chart full size: " + (img.alt || meta.key));
      var cap = el("figcaption");
      var label = el("span");
      label.appendChild(document.createTextNode(meta.num + " "));
      label.appendChild(el("b", null, "//"));
      label.appendChild(document.createTextNode(" " + meta.key));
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
