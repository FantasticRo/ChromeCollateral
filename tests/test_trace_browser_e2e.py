import contextlib
import functools
import re
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from playwright.sync_api import Browser, BrowserContext, Page, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
WEEKLY_PATH = "/weekly/2026-12-13/"
SECTION_FIVE = "5-robinhood-maxfi-tokenized-stock-pool-screener"
SECTION_LABELS = [
    "01 // MARKET_CAP_DOMINANCE_STABLECOIN_FLOWS",
    "02 // MACRO_LIQUIDITY_TRIPWIRE",
    "03 // MULTI_TIMEFRAME_WATCHLIST_COLLATERAL_LP_LEVELS",
    "04 // CORRELATED_LP_PAIRS_RANGE_STRATEGY",
    "05 // ROBINHOOD_MAXFI_TOKENIZED_STOCK_POOL_SCREENER",
    "06 // BOTTOM_LINE_WEEK_AHEAD",
]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


@pytest.fixture(scope="module")
def site_url(tmp_path_factory):
    site = tmp_path_factory.mktemp("trace-browser") / "site"
    build = subprocess.run(
        [
            "uv",
            "run",
            "--with",
            "mkdocs==1.6.1",
            "--with",
            "mkdocs-material==9.8.2",
            "mkdocs",
            "build",
            "--strict",
            "-d",
            str(site),
        ],
        cwd=ROOT,
        text=True,
        capture_output=True,
    )
    assert build.returncode == 0, build.stdout + build.stderr

    handler = functools.partial(QuietHandler, directory=str(site))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as playwright:
        with playwright.chromium.launch(headless=True) as launched:
            yield launched


def open_page(browser: Browser, url: str, color_scheme: str, viewport=None):
    context = browser.new_context(
        color_scheme=color_scheme,
        viewport=viewport or {"width": 1440, "height": 1000},
    )
    page = context.new_page()
    page_errors = []
    console_errors = []
    ignored_failure_urls = []
    page.on("pageerror", lambda error: page_errors.append(str(error)))
    page.on(
        "response",
        lambda response: ignored_failure_urls.append(response.url)
        if "api.github.com" in response.url and response.status >= 400
        else None,
    )

    def console_message(message):
        if message.type != "error":
            return
        if any("api.github.com" in url for url in ignored_failure_urls):
            return
        console_errors.append(message.text)

    page.on("console", console_message)
    page.goto(url, wait_until="networkidle")
    page.locator(".md-content__inner h1").wait_for(state="attached")
    page.wait_for_function("Boolean(window.CCTraceRules)")
    return context, page, page_errors, console_errors


@contextlib.contextmanager
def checked_page(browser: Browser, url: str, color_scheme="dark", viewport=None):
    context, page, page_errors, console_errors = open_page(
        browser, url, color_scheme, viewport
    )
    try:
        yield page
    finally:
        assert page_errors == [], page_errors
        assert console_errors == [], console_errors
        context.close()


def theme_state(page: Page):
    return page.evaluate(
        """() => ({
          scheme: document.body.getAttribute('data-md-color-scheme'),
          canvas: getComputedStyle(document.body).backgroundColor,
          label: getComputedStyle(
            document.querySelector('.md-header__option label.md-header__button:not([hidden])'),
            '::after'
          ).content
        })"""
    )


def test_theme_follows_os_and_persists(browser, site_url):
    expectations = (
        ("dark", "slate", "rgb(8, 10, 12)", '"Night"'),
        ("light", "default", "rgb(244, 246, 248)", '"Day"'),
    )
    for color_scheme, scheme, canvas, label in expectations:
        with checked_page(browser, site_url, color_scheme) as page:
            state = theme_state(page)
            assert state == {"scheme": scheme, "canvas": canvas, "label": label}

    with checked_page(browser, site_url, "dark") as page:
        toggle = page.locator(
            ".md-header__option label.md-header__button:not([hidden])"
        )
        assert toggle.is_visible()
        toggle.click()
        page.wait_for_function(
            "document.body.dataset.mdColorScheme === 'default'"
        )
        assert theme_state(page)["label"] == '"Day"'
        page.reload(wait_until="networkidle")
        page.locator(".md-header__option label:not([hidden])").wait_for()
        assert page.locator("body").get_attribute("data-md-color-scheme") == "default"
        assert theme_state(page)["canvas"] == "rgb(244, 246, 248)"


def test_weekly_trace_sections_and_toc(browser, site_url):
    for color_scheme, active_color in (
        ("dark", "rgb(0, 255, 157)"),
        ("light", "rgb(0, 122, 74)"),
    ):
        with checked_page(browser, site_url + WEEKLY_PATH, color_scheme) as page:
            assert page.locator(".cc-tag--mast").inner_text() == (
                "// WEEKLY_REVIEW · ISSUE 2026-12-13"
            )
            labels = page.locator("h2 .cc-tag").all_inner_texts()
            assert labels == SECTION_LABELS

            section = page.locator(f"h2[id='{SECTION_FIVE}']")
            section.evaluate(
                """element => {
                  const top = element.getBoundingClientRect().top + window.scrollY;
                  window.scrollTo(0, top - window.innerHeight * 0.2);
                }"""
            )
            page.wait_for_function(
                f"document.querySelector('h2[id=\\\"{SECTION_FIVE}\\\"]').hasAttribute('data-cc-active')"
            )
            assert section.evaluate(
                "element => getComputedStyle(element, '::before').backgroundColor"
            ) == active_color

            toc_links = page.locator(
                ".md-nav--secondary .md-nav__link[href*='#']"
            )
            hrefs = toc_links.evaluate_all(
                "links => links.map(link => new URL(link.href).hash)"
            )
            passed = toc_links.evaluate_all(
                "links => links.filter(link => link.classList.contains('md-nav__link--passed')).map(link => new URL(link.href).hash)"
            )
            section_hrefs = [f"#{heading}" for heading in page.locator("h2").evaluate_all(
                "heads => heads.map(head => head.id)"
            )]
            rendered_section_hrefs = list(
                dict.fromkeys(href for href in hrefs if href in section_hrefs)
            )
            rendered_passed_hrefs = list(
                dict.fromkeys(href for href in passed if href in section_hrefs)
            )
            assert rendered_section_hrefs == section_hrefs
            assert rendered_passed_hrefs[:4] == section_hrefs[:4]


def test_weekly_components_and_figures(browser, site_url):
    with checked_page(browser, site_url + WEEKLY_PATH) as page:
        quotes = page.locator("h3.cc-quote")
        assert quotes.count() == 10
        for quote in quotes.all():
            assert quote.locator(".cc-quote__px").count() == 1
            change = quote.locator(".cc-quote__chg")
            assert change.count() == 1
            assert change.evaluate(
                "element => element.classList.contains('cc-up') || element.classList.contains('cc-down')"
            )

        assert page.locator("table .cc-up").count() > 0
        assert page.locator("table .cc-down").count() > 0
        assert page.locator("table .cc-nil").count() > 0
        assert page.locator("table .cc-flag").all_text_contents() == ["thin", "1wk"]
        assert page.locator(".cc-status").inner_text() == (
            "keeper_timing: uncalibrated\n"
            "G1 fee ratio: n/a (no real fees in window); G2 placement: hit_pct 95.32, misses 1646 (pass)"
        )

        calls = page.locator("h2 + ol > li")
        assert calls.count() == 3
        assert calls.evaluate_all(
            "items => items.map(item => getComputedStyle(item, '::before').content)"
        ) == ["counter(cc-step, decimal-leading-zero)",] * 3
        assert "Not financial advice" in page.locator(".cc-fineprint").inner_text()

        figures = page.locator("figure.cc-fig")
        assert figures.count() == 4
        for index, figure in enumerate(figures.all(), start=1):
            screen = figure.locator("a.cc-screen")
            assert screen.get_attribute("target") == "_blank"
            assert screen.locator("img").count() == 1
            assert figure.locator("figcaption").inner_text().startswith(
                f"FIG {index:02d} //"
            )


def test_phone_trace_and_table_overflow(browser, site_url):
    with checked_page(
        browser,
        site_url + WEEKLY_PATH,
        viewport={"width": 390, "height": 844},
    ) as page:
        values = page.evaluate(
            """() => {
              const root = getComputedStyle(document.documentElement);
              const tables = [...document.querySelectorAll('.md-typeset__table')];
              return {
                tx: root.getPropertyValue('--cc-tx').trim(),
                pad: root.getPropertyValue('--cc-pad').trim(),
                scrolling: tables.some(table => table.scrollWidth > table.clientWidth),
                pageWidth: document.documentElement.scrollWidth,
                viewportWidth: window.innerWidth
              };
            }"""
        )
        assert values["tx"] == "6px"
        assert values["pad"] == "30px"
        assert values["scrolling"]
        assert values["pageWidth"] <= values["viewportWidth"]


def test_home_and_kb_keep_trace_labels(browser, site_url):
    for path in ("/", "/KB/ATR/"):
        with checked_page(browser, site_url + path) as page:
            assert page.locator("blockquote").count() > 0
            assert page.locator("blockquote").first.evaluate(
                "element => getComputedStyle(element.firstElementChild, '::before').content"
            ) == '"// "'
            if path == "/KB/ATR/":
                assert page.locator(".md-content h2 .cc-tag").count() > 0
