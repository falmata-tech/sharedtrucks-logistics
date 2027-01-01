#!/usr/bin/env python3
"""Smoke-test the generated site and its local preview without a network connection."""
import json
import re
import struct
import subprocess
import sys
import unittest
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urlsplit

from preview import ASSETS, PAGES, ROOT, preview_page


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def select(self, tag_name, **attrs):
        return [tag for key, tag in self.tags if tag_name == key and attrs.items() <= tag.items()]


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
                self.assertEqual(len(page.select("link", rel="manifest", href=path + "site.webmanifest")), 1)
                self.assertEqual(len(page.select("link", rel="apple-touch-icon", href="/apple-touch-icon.png")), 1)
                self.assertEqual(len(page.select("dialog", id="install-guide")), 1)
                self.assertEqual(len(page.select("aside", id="offline", hidden=None)), 1)
                self.assertNotIn('id="update"', source)
                self.assertLess(source.index('id="shipment"'), source.index('id="vision"'))
                self.assertNotIn("localhost", source)
                self.assertNotIn("/shippers?browse", source)
                self.assertNotIn("web3forms", source.lower())
                self.assertEqual(len(page.select("script", src="https://cargochatter.com/shipment-widget.js", defer=None)), 1)
                self.assertEqual(len(page.select("div", id="shipment", **{
                    "data-cargochatter": "sharedtrucksfreight", "data-language": lang,
                })), 1)
                self.assertNotIn('data-cargochatter="sharedtrucks"', source)
                local = preview_page(path).decode()
                self.assertNotIn("sharedtrucksfreight", local)
                self.assertIn("http://localhost:3000/shipment-widget.js", local)
                self.assertEqual(len(Page(local).select("div", id="shipment", **{
                    "data-cargochatter": "sharedtrucks", "data-language": lang,
                })), 1)
                self.assertNotRegex(source.lower(), r"mailto:|[\w.+-]+@[\w.-]+\.[a-z]+")
                for tag in ("nav", "footer"):
                    part = source.split("<" + tag, 1)[1].split("</" + tag + ">", 1)[0]
                    self.assertEqual(len(Page(part).select("a", href="#shipment")), 1)
                self.assertEqual(len(page.select("button", **{"data-cc-retry": None})), 1)
                for link in page.select("a"):
                    self.assertNotRegex(link["href"], r"cargochatter|loadgistic")
                self.assertNotIn("loadgistic", source.lower())
                self.assertNotIn('id="network"', source)
                self.assertEqual(len(page.select("section")), 4)
                self.assertEqual(len(page.select("button", id="playRoute")), 1)
                self.assertLess(source.index('id="playRoute"'), source.index('id="shipment"'))
                animation = page.select("svg", id="transfer")[0]
                for town in ("bishoftu", "mojo", "adama", "addis"):
                    self.assertTrue(animation["data-" + town])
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

    def test_services_and_sharing(self):
        for path, file in PAGES.items():
            lang = path.strip("/") or "en"
            with self.subTest(lang=lang):
                copy = json.loads((ROOT / "locales" / f"{lang}.json").read_text(encoding="utf-8"))
                source = (ROOT / file).read_text(encoding="utf-8")
                page = Page(source)
                preview = {tag["property"]: tag["content"] for tag in page.select("meta") if "property" in tag}
                self.assertEqual(preview["og:url"], page.select("link", rel="canonical")[0]["href"])
                self.assertEqual(preview["og:title"], copy["title"])
                self.assertEqual(preview["og:description"], page.select("meta", name="description")[0]["content"])
                manifest = json.loads((ROOT / path[1:] / "site.webmanifest").read_text(encoding="utf-8"))
                self.assertEqual(preview["og:description"], manifest["description"])
                image = urlsplit(preview["og:image"])
                self.assertEqual((image.scheme, image.netloc), ("https", "sharedtrucks.com"))
                self.assertEqual(ASSETS[image.path], "image/png")
                vision, below = unescape(source).split('<section id="vision"')[1].split('<section id="services">')
                services, faq = below.split('<section id="faq">')
                for field in ("nav_vision", "vision_title", "business", "transporter", "service_context", "region_goal"):
                    self.assertIn(copy[field], vision)
                for field in ("nav_services", "shared_title", "shared_body", "full_title", "full_body",
                              "start_intro", "start_chat", "start_quote", "start_record", "start_track"):
                    self.assertIn(copy[field], services)
                self.assertIn(f'href="#shipment">{copy["start_link"]}', services)
                self.assertEqual(manifest["shortcuts"][1]["name"], copy["nav_services"])
                self.assertIn('href="#shipment"', faq)
                contact = services.split('<div class="start">')[1]
                self.assertEqual(contact.count('<svg aria-hidden="true"'), 4)
                for label in ("chat_label", "quote_label", "record_label", "track_label"):
                    self.assertIn(f'<strong>{copy[label]}</strong>', contact)
                for question in ("choice", "quote", "terms", "transfer", "tracking", "support"):
                    self.assertIn(f'<summary>{copy[question + "_question"]}</summary>', faq)
                    self.assertIn(copy[question + "_answer"], faq)

    def test_manifest(self):
        for path in PAGES:
            lang = path.strip("/") or "en"
            with self.subTest(lang=lang):
                manifest = json.loads((ROOT / path[1:] / "site.webmanifest").read_text(encoding="utf-8"))
                self.assertEqual(manifest["id"], "/")
                self.assertEqual(manifest["scope"], "/")
                self.assertEqual(manifest["start_url"], path)
                actions = manifest["shortcuts"]
                self.assertEqual([action["url"] for action in actions],
                                 [path + "#" + part for part in ("shipment", "services", "faq")])
                markup = (ROOT / PAGES[path]).read_text(encoding="utf-8")
                for action in actions:
                    self.assertTrue(action["name"].strip())
                    self.assertIn('id="' + action["url"].split("#")[1] + '"', markup)
                self.assertEqual(manifest["lang"], lang)
                self.assertEqual(manifest["display"], "standalone")
                self.assertEqual({(icon["purpose"], icon["sizes"]) for icon in manifest["icons"]}, {
                    ("any", "192x192"), ("any", "512x512"), ("maskable", "512x512"),
                })
                for icon in manifest["icons"] + [{"src": "/apple-touch-icon.png", "sizes": "180x180"}]:
                    self.assertEqual(ASSETS[icon["src"]], "image/png")
                    data = (ROOT / icon["src"][1:]).read_bytes()
                    self.assertEqual(data[:8], b"\x89PNG\r\n\x1a\n")
                    width, height = struct.unpack(">II", data[16:24])
                    self.assertEqual(f"{width}x{height}", icon["sizes"])

    def test_offline_files(self):
        worker = (ROOT / "sw.js").read_text(encoding="utf-8")
        pages, assets = [json.loads(data) for data in re.findall(r"new Set\((\[[^)]*\])\)", worker)]
        self.assertEqual(set(pages), set(PAGES))
        self.assertEqual({path.split("?")[0] for path in assets}, set(ASSETS) - {"/sw.js"})
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        for path in assets:
            self.assertTrue(path.startswith("/") and not path.startswith("//"))
            self.assertNotRegex(path, r"widget|auth|account|session|api/|cargochatter")
            if "?" in path:
                self.assertRegex(path, r"^/broker/(styles\.css|site\.js|assets/freight\.svg)\?v=[0-9a-f]{10}$")
                self.assertIn(path, home)
        self.assertEqual(ASSETS["/sw.js"], "text/javascript")
        self.assertEqual(ASSETS["/site.webmanifest"], "application/manifest+json")

    def test_assets(self):
        for mime in ASSETS.values():
            self.assertIn(mime, {"font/woff", "font/woff2", "image/svg+xml", "image/png",
                                 "text/css", "text/javascript", "application/manifest+json"})
        for path in [*ASSETS, *PAGES.values()]:
            file = (ROOT / path.lstrip("/")).resolve()
            self.assertTrue(file.is_file() and file.is_relative_to(ROOT), path)
            self.assertFalse(set(file.relative_to(ROOT).parts) & {".git", "qa", "scripts"})


if __name__ == "__main__":
    unittest.main()
