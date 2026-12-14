"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

test("smoke harness ready", () => {
  assert.equal(true, true);
});

test("R1 routingKey", () => {
  const { routingKey } = require(path.resolve(__dirname, "../../docs/javascripts", "trace_rules.js"));

  assert.equal(routingKey("Macro & Liquidity Tripwire"), "MACRO_LIQUIDITY_TRIPWIRE");
  assert.equal(routingKey("Multi-Timeframe Watchlist & Collateral / LP Levels"), "MULTI_TIMEFRAME_WATCHLIST_COLLATERAL_LP_LEVELS");
  assert.equal(routingKey("Bottom Line for the Week Ahead"), "BOTTOM_LINE_WEEK_AHEAD");
  assert.equal(routingKey("What's Next in v2.0"), "WHATS_NEXT_V20");
  assert.equal(routingKey("A vs B on the Curve"), "B_CURVE");
});

test("R2 splitSectionHeading", () => {
  const { splitSectionHeading } = require(path.resolve(__dirname, "../../docs/javascripts", "trace_rules.js"));

  assert.deepEqual(splitSectionHeading("2. Macro & Liquidity Tripwire"), {
    num: "02",
    srPrefix: "2. ",
    title: "Macro & Liquidity Tripwire",
    key: "MACRO_LIQUIDITY_TRIPWIRE",
  });
  assert.deepEqual(splitSectionHeading("10. Closing Notes"), {
    num: "10",
    srPrefix: "10. ",
    title: "Closing Notes",
    key: "CLOSING_NOTES",
  });
  assert.deepEqual(splitSectionHeading("Overview"), {
    num: "",
    srPrefix: "",
    title: "Overview",
    key: "OVERVIEW",
  });
});

test("R3 direction", () => {
  const { direction } = require(path.resolve(__dirname, "../../docs/javascripts", "trace_rules.js"));

  assert.equal(direction("+3.24%"), "cc-up");
  assert.equal(direction("-5.54%"), "cc-down");
  assert.equal(direction("−14.0 bps"), "cc-down");
  assert.equal(direction("+$1,200.50"), "cc-up");
  assert.equal(direction("+0.0 bps"), "cc-flat");
  assert.equal(direction("-0.00%"), "cc-flat");
  assert.equal(direction("$47,937"), null);
});

test("R4 parseQuoteHeading", () => {
  const { parseQuoteHeading } = require(path.resolve(__dirname, "../../docs/javascripts", "trace_rules.js"));

  assert.deepEqual(parseQuoteHeading("Bitcoin (BTC) · $47,937 (+3.24% 7d)"), {
    name: "Bitcoin",
    ticker: "BTC",
    price: "$47,937",
    change: "+3.24%",
    direction: "cc-up",
    window: "7d",
  });
  assert.deepEqual(parseQuoteHeading("Solana (SOL) · $57.82 (-5.54% 7d)"), {
    name: "Solana",
    ticker: "SOL",
    price: "$57.82",
    change: "-5.54%",
    direction: "cc-down",
    window: "7d",
  });
  assert.deepEqual(parseQuoteHeading("Stable (USDC) | $1.00 (+0.00%)"), {
    name: "Stable",
    ticker: "USDC",
    price: "$1.00",
    change: "+0.00%",
    direction: "cc-flat",
    window: "",
  });
  assert.equal(parseQuoteHeading("1. Volatility Zones"), null);
});

test("R5 classifyCell", () => {
  const { classifyCell } = require(path.resolve(__dirname, "../../docs/javascripts", "trace_rules.js"));

  assert.equal(classifyCell("+6.17", false), "cc-up");
  assert.equal(classifyCell("-35.17", false), "cc-down");
  assert.equal(classifyCell("+0.0 bps", false), "cc-flat");
  assert.equal(classifyCell("-", true), "cc-nil");
  assert.equal(classifyCell("n/a", false), "cc-nil");
  assert.equal(classifyCell("thin", true), "cc-flag");
  assert.equal(classifyCell("1wk", true), "cc-flag");
  assert.equal(classifyCell("thin", false), null);
  assert.equal(classifyCell("", true), null);
});

test("R6 isSymbolToken and isStatusLine", () => {
  const { isSymbolToken, isStatusLine } = require(path.resolve(__dirname, "../../docs/javascripts", "trace_rules.js"));

  assert.equal(isSymbolToken("BTC"), true);
  assert.equal(isSymbolToken("RBLX/30"), true);
  assert.equal(isSymbolToken("A"), false);
  assert.equal(isSymbolToken("TOO_LONG_TICKER"), false);
  assert.equal(isStatusLine("keeper_timing: uncalibrated"), true);
  assert.equal(isStatusLine("Keeper_timing: uncalibrated"), false);
  assert.equal(isStatusLine("Deposit $1,000"), false);
});

test("R7 figureMeta", () => {
  const { figureMeta } = require(path.resolve(__dirname, "../../docs/javascripts", "trace_rules.js"));

  assert.deepEqual(figureMeta(2, "../assets/2026-12-13/btc_structure.svg"), {
    num: "FIG 02",
    key: "BTC_STRUCTURE",
  });
  assert.deepEqual(figureMeta(10, "assets/rh-pool.screen.svg?v=1"), {
    num: "FIG 10",
    key: "RH_POOL_SCREEN",
  });
  assert.equal(figureMeta(1, "../assets/photo.png"), null);
});
