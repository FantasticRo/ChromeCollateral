# Chrome & Collateral Trace Contracts

Pure-value JavaScript contracts for `chrome-collateral-trace`. Every row below was executed against the reference implementation and a 14-mutant harness on 2026-12-13 (`14 of 14 mutants killed`). No em dashes in prose; Unicode minus (`\u2212`) and literal table nil tokens (`\u2014`) appear only inside regex/sample code spans where required by the weekly report parser.

## trace_rules

Module `docs/javascripts/trace_rules.js` (pure ES5/CommonJS + browser script, no DOM writes, no npm imports, safe in both `node` and the browser).

Exports (attached to `window.CCTraceRules` when `typeof window !== "undefined"`, and exported via `module.exports` when `typeof module !== "undefined" && module.exports`):
- `routingKey(title)`
- `splitSectionHeading(raw)`
- `direction(text)`
- `parseQuoteHeading(text)`
- `classifyCell(text, isFlagCol)`
- `isSymbolToken(text)`
- `isStatusLine(text)`
- `figureMeta(index, src)`

Rules:
- R1 (`routingKey`): Convert `String(title)` to uppercase, strip ASCII `'` and right single quote `\u2019`, split on `/[^A-Z0-9.]+/`, filter out empty tokens and stop-words (`A`, `AN`, `AND`, `THE`, `FOR`, `OF`, `TO`, `IN`, `ON`, `WITH`, `VS`), join with `"_"`, and strip `"."`.
- R2 (`splitSectionHeading`): Match leading `/^\s*(\d{1,2})\.\s+/` on `String(raw)`. When matched, `num` is 2-digit zero-padded (`"02"`, `"10"`), `srPrefix` is `m[1] + ". "`, and `title` is the trimmed remainder; when unmatched, `num` is `""`, `srPrefix` is `""`, and `title` is `String(raw).trim()`. Return `{ num, srPrefix, title, key: routingKey(title) }`.
- R3 (`direction`): Trim `String(text)` and match `/^([+\-\u2212])\s?\$?([\d,]*\.?\d+)/`. Return `null` when unmatched; return `"cc-flat"` when `parseFloat(digitsWithoutCommas) === 0`; return `"cc-up"` when sign is `"+"`, else `"cc-down"` (covering `"-"` and Unicode minus `"\u2212"`).
- R4 (`parseQuoteHeading`): Normalize internal whitespace in `String(text)` to single spaces and trim, then match `/^(.+?)\s*\(([A-Za-z0-9.\-]{1,12})\)\s*[\u00b7\u2022|]\s*(\$?[\d,]+(?:\.\d+)?)\s*\(\s*([+\-\u2212][\d,]*\.?\d+%)\s*([0-9]+\s?[a-zA-Z]+)?\s*\)$/`. Return `null` when unmatched; otherwise return `{ name: m[1], ticker: m[2], price: m[3], change: m[4], direction: direction(m[4]) || "cc-flat", window: m[5] || "" }`.
- R5 (`classifyCell`): Trim `String(text)`. If `/^[+\-\u2212]\s?\$?[\d,]*\.?\d+\s?(%|bps|k|K|M|B|x)?$/` matches and `direction(txt)` is non-null, return that direction (`"cc-up"`, `"cc-down"`, or `"cc-flat"`). Else if `/^(-|\u2014|n\/a)$/i` matches, return `"cc-nil"` (even when `isFlagCol` is `true`). Else if `Boolean(isFlagCol)` and `txt.length > 0`, return `"cc-flag"`. Otherwise return `null`.
- R6 (`isSymbolToken` and `isStatusLine`): `isSymbolToken(text)` trims `String(text)` and tests `/^[A-Z0-9][A-Z0-9.\/\-]{1,9}$/` (2 to 10 chars total). `isStatusLine(text)` trims `String(text)` and tests `/^[a-z][a-z0-9]*_[a-z0-9_]+:\s/` (case-sensitive lowercase snake_case key followed by colon and whitespace).
- R7 (`figureMeta`): Convert `src` to `String(src || "")`; if `!/\.svg(\?|#|$)/i.test(s)` return `null`. Extract the filename after the last `"/"`, strip `/\.svg.*$/i`, uppercase it, and replace `/[^A-Z0-9]+/g` with `"_"`. Return `{ num: "FIG " + (index < 10 ? "0" : "") + index, key }`.

### Executable rules

- `routingKey("Macro & Liquidity Tripwire") == "MACRO_LIQUIDITY_TRIPWIRE"`
- `routingKey("Multi-Timeframe Watchlist & Collateral / LP Levels") == "MULTI_TIMEFRAME_WATCHLIST_COLLATERAL_LP_LEVELS"`
- `routingKey("Bottom Line for the Week Ahead") == "BOTTOM_LINE_WEEK_AHEAD"`
- `routingKey("What's Next in v2.0") == "WHATS_NEXT_V20"`
- `routingKey("A vs B on the Curve") == "B_CURVE"`
- `splitSectionHeading("2. Macro & Liquidity Tripwire") == {"num": "02", "srPrefix": "2. ", "title": "Macro & Liquidity Tripwire", "key": "MACRO_LIQUIDITY_TRIPWIRE"}`
- `splitSectionHeading("10. Closing Notes") == {"num": "10", "srPrefix": "10. ", "title": "Closing Notes", "key": "CLOSING_NOTES"}`
- `splitSectionHeading("Overview") == {"num": "", "srPrefix": "", "title": "Overview", "key": "OVERVIEW"}`
- `direction("+3.24%") == "cc-up"`
- `direction("-5.54%") == "cc-down"`
- `direction("\u221214.0 bps") == "cc-down"`
- `direction("+$1,200.50") == "cc-up"`
- `direction("+0.0 bps") == "cc-flat"`
- `direction("-0.00%") == "cc-flat"`
- `direction("$47,937") == null`
- `parseQuoteHeading("Bitcoin (BTC) \u00b7 $47,937 (+3.24% 7d)") == {"name": "Bitcoin", "ticker": "BTC", "price": "$47,937", "change": "+3.24%", "direction": "cc-up", "window": "7d"}`
- `parseQuoteHeading("Solana (SOL) \u00b7 $57.82 (-5.54% 7d)") == {"name": "Solana", "ticker": "SOL", "price": "$57.82", "change": "-5.54%", "direction": "cc-down", "window": "7d"}`
- `parseQuoteHeading("Stable (USDC) | $1.00 (+0.00%)") == {"name": "Stable", "ticker": "USDC", "price": "$1.00", "change": "+0.00%", "direction": "cc-flat", "window": ""}`
- `parseQuoteHeading("1. Volatility Zones") == null`
- `classifyCell("+6.17", false) == "cc-up"`
- `classifyCell("-35.17", false) == "cc-down"`
- `classifyCell("+0.0 bps", false) == "cc-flat"`
- `classifyCell("-", true) == "cc-nil"`
- `classifyCell("n/a", false) == "cc-nil"`
- `classifyCell("thin", true) == "cc-flag"`
- `classifyCell("1wk", true) == "cc-flag"`
- `classifyCell("thin", false) == null`
- `classifyCell("", true) == null`
- `isSymbolToken("BTC") == true`
- `isSymbolToken("RBLX/30") == true`
- `isSymbolToken("A") == false`
- `isSymbolToken("TOO_LONG_TICKER") == false`
- `isStatusLine("keeper_timing: uncalibrated") == true`
- `isStatusLine("Keeper_timing: uncalibrated") == false`
- `isStatusLine("Deposit $1,000") == false`
- `figureMeta(2, "../assets/2026-12-13/btc_structure.svg") == {"num": "FIG 02", "key": "BTC_STRUCTURE"}`
- `figureMeta(10, "assets/rh-pool.screen.svg?v=1") == {"num": "FIG 10", "key": "RH_POOL_SCREEN"}`
- `figureMeta(1, "../assets/photo.png") == null`
