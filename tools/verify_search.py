#!/usr/bin/env python3
"""Check sitemaps, canonical URLs, and retired-page indexing directives.

Use `python3 tools/verify_search.py` from any directory; requires only Python 3.
This checks repository content. It cannot test Google Search Console processing.
"""

from __future__ import annotations

import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASE_URL = "https://guptaaryanr.github.io/"
PUBLIC_HTML = ("index.html", "research.html", "work.html", "cv.html")
SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"


class HeadMetadata(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.canonicals: list[str] = []
        self.robots: list[str] = []
        self.in_head = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "head":
            self.in_head = True
        if not self.in_head:
            return
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag == "link" and "canonical" in a.get("rel", "").lower().split():
            self.canonicals.append(a.get("href", ""))
        elif tag == "meta" and a.get("name", "").lower() in {"robots", "googlebot"}:
            self.robots.append(a.get("content", ""))

    def handle_endtag(self, tag: str) -> None:
        if tag == "head":
            self.in_head = False


def metadata(path: Path) -> HeadMetadata:
    parser = HeadMetadata()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def has_noindex(meta: HeadMetadata) -> bool:
    return any("noindex" in {v.strip().lower() for v in content.split(",")}
               for content in meta.robots)


def validate() -> list[str]:
    errors: list[str] = []
    xml_path = ROOT / "sitemap.xml"
    txt_path = ROOT / "sitemap.txt"
    robots_path = ROOT / "robots.txt"

    try:
        tree = ET.parse(xml_path)
    except (ET.ParseError, OSError) as exc:
        return [f"sitemap.xml: cannot parse: {exc}"]
    root = tree.getroot()
    if root.tag != f"{{{SITEMAP_NS}}}urlset":
        errors.append("sitemap.xml: expected standard sitemap urlset namespace")

    xml_urls: list[str] = []
    for url_element in root.findall(f"{{{SITEMAP_NS}}}url"):
        loc_elements = url_element.findall(f"{{{SITEMAP_NS}}}loc")
        if len(loc_elements) != 1 or not (loc_elements[0].text or "").strip():
            errors.append("sitemap.xml: each <url> needs exactly one nonempty <loc>")
            continue
        xml_urls.append((loc_elements[0].text or "").strip())

    if len(root.findall(f"{{{SITEMAP_NS}}}url")) != len(root):
        errors.append("sitemap.xml: unexpected element inside <urlset>")
    if not xml_urls:
        errors.append("sitemap.xml: no URLs found")
    if len(xml_urls) != len(set(xml_urls)):
        errors.append("sitemap.xml: duplicate URLs")

    expected_html = [BASE_URL if p == "index.html" else BASE_URL + p for p in PUBLIC_HTML]
    xml_html: set[str] = set()
    for url in xml_urls:
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.netloc != "guptaaryanr.github.io":
            errors.append(f"sitemap.xml: wrong origin: {url}")
            continue
        if parsed.query or parsed.fragment or parsed.username or parsed.password:
            errors.append(f"sitemap.xml: use clean canonical URL, no query or fragment: {url}")
            continue
        relative = unquote(parsed.path.lstrip("/"))
        if relative.startswith("/") or ".." in Path(relative).parts or "\\" in relative:
            errors.append(f"sitemap.xml: unsafe path: {url}")
            continue
        file_path = ROOT / (relative or "index.html")
        if not file_path.is_file():
            errors.append(f"sitemap.xml: referenced file does not exist: {relative or 'index.html'}")
        if relative == "" or relative.endswith(".html"):
            xml_html.add(url)
            if url not in expected_html:
                errors.append(f"sitemap.xml: retired or unapproved HTML URL: {url}")
        elif not relative.lower().endswith(".pdf"):
            errors.append(f"sitemap.xml: unexpected non-HTML/non-PDF URL: {url}")

    if xml_html != set(expected_html):
        errors.append(f"sitemap.xml: main HTML URLs differ from expected set: {sorted(xml_html ^ set(expected_html))}")

    # A text sitemap is a separate fallback for Search Console, deliberately
    # restricted to the four core HTML pages. The PDF URLs remain in sitemap.xml.
    try:
        txt_urls = [line.strip() for line in txt_path.read_text(encoding="utf-8-sig").splitlines()]
    except OSError as exc:
        errors.append(f"sitemap.txt: cannot read: {exc}")
        txt_urls = []
    if txt_urls != expected_html:
        errors.append("sitemap.txt: should contain exactly the four public HTML canonical URLs, one per line")

    for page, url in zip(PUBLIC_HTML, expected_html):
        try:
            meta = metadata(ROOT / page)
        except OSError as exc:
            errors.append(f"{page}: cannot read: {exc}")
            continue
        if meta.canonicals != [url]:
            errors.append(f"{page}: expected one canonical URL {url}; got {meta.canonicals}")
        if has_noindex(meta):
            errors.append(f"{page}: public page is marked noindex")

    retired = [ROOT / "ongoing.html", ROOT / "notes.html"]
    retired += sorted((ROOT / "notes").glob("*.html"))
    for file_path in retired:
        if not file_path.is_file():
            continue  # Removed archives are fine; present archives must be noindex.
        if not has_noindex(metadata(file_path)):
            errors.append(f"{file_path.relative_to(ROOT)}: archived page lacks noindex")

    try:
        robots = robots_path.read_text(encoding="utf-8").splitlines()
    except OSError as exc:
        errors.append(f"robots.txt: cannot read: {exc}")
        robots = []
    entries = [line.strip() for line in robots if line.strip() and not line.lstrip().startswith("#")]
    for suffix in ("sitemap.xml", "sitemap.txt"):
        if f"Sitemap: {BASE_URL}{suffix}" not in entries:
            errors.append(f"robots.txt: missing declaration for {suffix}")
    if any(line.lower().startswith("disallow:") and line.split(":", 1)[1].strip()
           for line in entries):
        errors.append("robots.txt: a Disallow rule may hide noindex from crawlers; review manually")

    return errors


def main() -> int:
    issues = validate()
    if issues:
        for issue in issues:
            print("ERROR:", issue)
        print(f"Search metadata checks failed: {len(issues)} issue(s)")
        return 1
    print("Search metadata checks passed: 4 public pages, XML sitemap, text fallback, archived noindex.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
