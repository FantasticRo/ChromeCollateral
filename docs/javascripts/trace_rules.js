"use strict";

function routingKey(title) {
  var stopWords = {
    A: true, AN: true, AND: true, THE: true, FOR: true, OF: true, TO: true,
    IN: true, ON: true, WITH: true, VS: true
  };
  var cleaned = String(title)
    .replace(/'/g, "")
    .replace(/\u2019/g, "")
    .toUpperCase();
  var parts = cleaned.split(/[^A-Z0-9.]+/).filter(function (p) {
    var token = p.replace(/\./g, "");
    return token.length > 0 && !stopWords[token];
  });
  var joined = parts.join("_");
  return joined.split(".").join("");
}

function splitSectionHeading(raw) {
  var str = String(raw);
  var m = str.match(/^\s*(\d{1,2})\.\s+/);
  var num = "";
  var srPrefix = "";
  var title;
  if (m) {
    num = m[1].length === 1 ? "0" + m[1] : m[1];
    srPrefix = m[1] + ". ";
    title = str.slice(m[0].length).trim();
  } else {
    num = "";
    srPrefix = "";
    title = str.trim();
  }
  return {
    num: num,
    srPrefix: srPrefix,
    title: title,
    key: routingKey(title)
  };
}

function direction(text) {
  var t = String(text).trim();
  var m = t.match(/^([+\-\u2212])\s?\$?([\d,]*\.?\d+)/);
  if (!m) return null;
  var signChar = m[1];
  var digits = m[2].replace(/,/g, "");
  var value = parseFloat(digits);
  if (value === 0) return "cc-flat";
  if (signChar === "+") return "cc-up";
  return "cc-down";
}

function parseQuoteHeading(text) {
  var t = String(text).replace(/\s+/g, " ").trim();
  var m = t.match(/^(.+?)\s*\(([A-Za-z0-9.\-]{1,12})\)\s*[\u00b7\u2022|]\s*(\$?[\d,]+(?:\.\d+)?)\s*\(\s*([+\-\u2212][\d,]*\.?\d+%)\s*([0-9]+\s?[a-zA-Z]+)?\s*\)$/);
  if (!m) return null;
  var dir = direction(m[4]) || "cc-flat";
  return {
    name: m[1],
    ticker: m[2],
    price: m[3],
    change: m[4],
    direction: dir,
    window: (m[5] || "").trim()
  };
}

function classifyCell(text, isFlagCol) {
  var txt = String(text).trim();
  var flag = Boolean(isFlagCol);
  var t = txt;
  var numericMatch = t.match(/^[+\-\u2212]\s?\$?[\d,]*\.?\d+\s?(%|bps|k|K|M|B|x)?$/);
  if (numericMatch) {
    var dir = direction(t);
    if (dir !== null) return dir;
  }
  if (/^(-|\u2014|n\/a)$/i.test(t)) return "cc-nil";
  if (flag && t.length > 0) return "cc-flag";
  return null;
}

function isSymbolToken(text) {
  var t = String(text).trim();
  return /^[A-Z0-9][A-Z0-9.\/\-]{1,9}$/.test(t);
}

function isStatusLine(text) {
  var t = String(text).trim();
  return /^[a-z][a-z0-9]*_[a-z0-9_]+:\s/.test(t);
}

function figureMeta(index, src) {
  var s = String(src || "");
  if (!/\.svg(\?|#|$)/i.test(s)) return null;
  var filename = s.split("/").pop();
  var stem = filename.replace(/\.svg.*$/i, "");
  var upper = stem.toUpperCase();
  var key = upper.replace(/[^A-Z0-9]+/g, "_");
  return { num: "FIG " + (index < 10 ? "0" + index : String(index)), key: key };
}

var api = {
  routingKey: routingKey,
  splitSectionHeading: splitSectionHeading,
  direction: direction,
  parseQuoteHeading: parseQuoteHeading,
  classifyCell: classifyCell,
  isSymbolToken: isSymbolToken,
  isStatusLine: isStatusLine,
  figureMeta: figureMeta
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = api;
}

if (typeof window !== "undefined") {
  window.CCTraceRules = api;
}
