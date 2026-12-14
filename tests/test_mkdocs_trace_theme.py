import json
import re
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_trace_theme_contract(tmp_path):
    tokens = json.loads(
        (ROOT / "vendor/trace-bundle/tokens/tokens.json").read_text(encoding="utf-8")
    )
    css = (ROOT / "docs/stylesheets/trace.css").read_text(encoding="utf-8")
    vendored = (ROOT / "vendor/trace-bundle/files/stylesheets/trace.css").read_bytes()
    assert (ROOT / "docs/stylesheets/trace.css").read_bytes() == vendored

    matches = {}
    for theme, selector in (("night", "slate"), ("day", "default")):
        match = re.search(
            rf'\[data-md-color-scheme="{selector}"\]\s*\{{(?P<body>.*?)\n\}}', css, re.S
        )
        assert match is not None, selector
        matches[theme] = match.group("body")
    blocks = matches
    for name, values in tokens["color"].items():
        for theme, expected in (("night", values["night"]), ("day", values["day"])):
            assert re.search(
                rf"--{re.escape(name)}:\s*{re.escape(expected)};", blocks[theme], re.I
            ), (theme, name, expected)

    config = (ROOT / "mkdocs.yml").read_text(encoding="utf-8")
    expected_nav = """nav:
  - Home: index.md
  - Week in Review: Week in review.md
  - Weekly Archive:
      - Week of 2026-12-13: weekly/2026-12-13.md
  - Guides:
      - Week Ending 8-31: guides/Week Ending 8-31.md
  - KB:
      - ATR: KB/ATR.md"""
    assert config.endswith(expected_nav)

    syntax = subprocess.run(
        ["node", "--check", "docs/javascripts/trace.js"],
        cwd=ROOT,
        text=True,
        capture_output=True,
    )
    assert syntax.returncode == 0, syntax.stdout + syntax.stderr

    site = tmp_path / "site"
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

    page = (site / "weekly/2026-12-13/index.html").read_text(encoding="utf-8")
    for asset in (
        "stylesheets/trace.css",
        "javascripts/trace_rules.js",
        "javascripts/trace.js",
        "inter-latin-var.woff2",
        "jetbrains-mono-latin-var.woff2",
    ):
        assert asset in page
    assert "fonts.googleapis.com" not in page
