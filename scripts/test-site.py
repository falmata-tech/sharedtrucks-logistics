#!/usr/bin/env python3
"""Smoke-test the generated site and its local preview without a network connection."""
import subprocess
import sys
import unittest
from html.parser import HTMLParser

from preview import ASSETS, PAGES, ROOT


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def select(self, name, **attrs):
        return [tag for key, tag in self.tags if name == key and attrs.items() <= tag.items()]


class BrokerSite(unittest.TestCase):
    def test_rebuild(self):
        subprocess.run([sys.executable, str(ROOT / "scripts/build-locales.py"), "--check"], check=True)

    def test_locales(self):
        paths = {"/": "en", "/am/": "am", "/om/": "om", "/so/": "so"}
        self.assertEqual(set(PAGES), set(paths))
        for path, lang in paths.items():
            with self.subTest(lang=lang):
                source = (ROOT / PAGES[path]).read_text(encoding="utf-8")
                page = Page(source)
                self.assertEqual(len(page.select("html", lang=lang)), 1)
                self.assertEqual(len(page.select("option", lang=lang, value=path, selected=None)), 1)
                canonical = "https://sharedtrucks.com" + path
                self.assertEqual(len(page.select("link", rel="canonical", href=canonical)), 1)
                self.assertNotIn("localhost", source)
                self.assertNotIn("/shippers?browse", source)
                self.assertNotIn("web3forms", source.lower())
                self.assertEqual(len(page.select("script", src="https://cargochatter.com/shipment-widget.js", defer=None)), 1)
                self.assertEqual(len(page.select("div", id="shipment", **{
                    "data-cargochatter": "sharedtrucks", "data-language": lang,
                })), 1)
                self.assertEqual(len(page.select("a", href="#shipment")), 1)
                fallback = "https://cargochatter.com/widget/sharedtrucks?lang=" + lang
                self.assertEqual(len(page.select("a", href=fallback)), 1)
                self.assertLess(source.index('id="shipment"'), source.index('id="journey"'))
                ids = [attrs["id"] for _, attrs in page.tags if "id" in attrs]
                self.assertEqual(len(ids), len(set(ids)))
                for link in page.select("a"):
                    if link["href"].startswith("#"):
                        self.assertIn(link["href"][1:], ids)
                for tag, attrs in page.tags:
                    asset = attrs.get("src") if tag in ("img", "script") else attrs.get("href") if tag == "link" else None
                    if asset and asset.startswith("/"):
                        self.assertIn(asset.split("?")[0], ASSETS)

    def test_assets(self):
        for mime in ASSETS.values():
            self.assertIn(mime, {"font/woff", "font/woff2", "image/svg+xml", "text/css", "text/javascript"})
        for path in [*ASSETS, *PAGES.values()]:
            file = (ROOT / path.lstrip("/")).resolve()
            self.assertTrue(file.is_file() and file.is_relative_to(ROOT), path)
            self.assertFalse(set(file.relative_to(ROOT).parts) & {".git", "qa", "scripts"})


if __name__ == "__main__":
    unittest.main()
