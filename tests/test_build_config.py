from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def read_repo_file(relative_path: str) -> str:
    return (ROOT / relative_path).read_text(encoding="utf-8")


def test_requirements_are_pinned_without_bootswatch() -> None:
    requirements = read_repo_file("requirements.txt").splitlines()
    assert "mkdocs==1.6.1" in requirements
    assert "mkdocs-material==9.8.2" in requirements
    assert all("bootswatch" not in line.lower() for line in requirements)


def test_pages_workflow_uses_pinned_build_configuration() -> None:
    workflow = read_repo_file(".github/workflows/deploy.yml")
    assert "python-version: '3.12'" in workflow
    assert "cache: pip" in workflow
    assert "pip install -r requirements.txt" in workflow
    assert "mkdocs build --strict" in workflow
    assert "mkdocs-bootswatch" not in workflow
    assert "echo > site/.nojekyll" in workflow
    assert "actions/upload-pages-artifact@v3" in workflow
    assert "actions/deploy-pages@v4" in workflow


def test_main_override_preloads_primary_fonts() -> None:
    override = read_repo_file("overrides/main.html")
    assert '{% extends "base.html" %}' in override
    for font in (
        "stylesheets/fonts/inter-latin-var.woff2",
        "stylesheets/fonts/jetbrains-mono-latin-var.woff2",
    ):
        assert font in override
        assert "woff2" in override
    assert override.count('rel="preload"') >= 2
    assert override.count('as="font"') >= 2
    assert override.count('type="font/woff2"') >= 2
    assert override.count("crossorigin") >= 2


def test_generated_directories_are_ignored() -> None:
    ignored = read_repo_file(".gitignore").splitlines()
    assert "site/" in ignored
    assert "__pycache__/" in ignored


def test_trace_font_assets_are_complete_and_valid() -> None:
    fonts_dir = ROOT / "docs" / "stylesheets" / "fonts"
    for filename in (
        "inter-latin-var.woff2",
        "inter-latin-var-italic.woff2",
        "jetbrains-mono-latin-var.woff2",
    ):
        contents = (fonts_dir / filename).read_bytes()
        assert len(contents) > 35_000, filename
        assert contents.startswith(b"wOF2"), filename

    for filename in ("OFL-Inter.txt", "OFL-JetBrains-Mono.txt"):
        license_text = (fonts_dir / filename).read_text(encoding="utf-8")
        assert "SIL OPEN FONT LICENSE VERSION 1.1" in license_text.upper()
