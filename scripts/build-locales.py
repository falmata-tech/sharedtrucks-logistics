#!/usr/bin/env python3
"""Build the four static broker pages, translated 404 and sitemap."""
import argparse
import hashlib
import json
from html import escape
from pathlib import Path
from string import Template

from public_files import ASSETS, PAGES

ROOT = Path(__file__).resolve().parents[1]
LANGUAGES = {"en": "English", "am": "አማርኛ", "om": "Afaan Oromoo", "so": "Soomaali"}
PATHS = {code: "/" if code == "en" else f"/{code}/" for code in LANGUAGES}
URLS = {code: "https://sharedtrucks.com" + path for code, path in PATHS.items()}
ALTERNATES = {**URLS, "x-default": URLS["en"]}
ERROR_KEYS = ("language.label", "error.title", "error.description", "error.home")


def asset_version(name):
    return hashlib.sha256((ROOT / "broker" / name).read_bytes()).hexdigest()[:10]


def sitemap():
    links = "".join(
        f'    <xhtml:link rel="alternate" hreflang="{code}" href="{url}"/>\n'
        for code, url in ALTERNATES.items()
    )
    entries = "".join(f"  <url>\n    <loc>{url}</loc>\n{links}  </url>\n" for url in URLS.values())
    return (
        "<?xml version='1.0' encoding='UTF-8'?>\n"
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + entries + "</urlset>\n"
    )


def manifest(lang, path, copy):
    return json.dumps({
        "id": "/", "scope": "/", "start_url": path, "lang": lang,
        "name": "SharedTrucks Freight Broker PLC", "short_name": "SharedTrucks",
        "description": copy["description"], "display": "standalone",
        "shortcuts": [
            {"name": copy[key], "url": path + "#" + section}
            for key, section in (("shortcut", "shipment"), ("nav_services", "services"),
                                 ("nav_offices", "offices"))
        ],
        "theme_color": "#fffaf0", "background_color": "#fffaf0",
        "icons": [
            {"src": f"/broker/assets/icon-{name}.png", "sizes": f"{size}x{size}",
             "type": "image/png", "purpose": purpose}
            for name, size, purpose in (("192", 192, "any"), ("512", 512, "any"),
                                        ("maskable-512", 512, "maskable"))
        ],
    }, ensure_ascii=False, indent=2) + "\n"


def worker(pages, shared):
    source = (ROOT / "scripts/worker-template.js").read_bytes()
    version = hashlib.sha256(source)
    assets = []
    for url in [*PAGES, *ASSETS]:
        if url == "/sw.js":
            continue
        name = PAGES.get(url, url[1:])
        data = pages[name].encode() if name in pages else (ROOT / name).read_bytes()
        version.update(url.encode())
        version.update(data)
        if url not in PAGES:
            if url == "/broker/styles.css":
                url += "?v=" + shared["styles_version"]
            elif url == "/broker/site.js":
                url += "?v=" + shared["script_version"]
            elif url == "/broker/assets/freight.svg":
                url += "?v=" + shared["truck_version"]
            assets.append(url)
    return Template(source.decode()).substitute(
        version=version.hexdigest()[:16], pages=json.dumps(list(PAGES)), assets=json.dumps(assets, indent=2)
    )


def render():
    template = Template((ROOT / "site-template.html").read_text(encoding="utf-8"))
    shared = {
        "styles_version": asset_version("styles.css"),
        "script_version": asset_version("site.js"),
        "truck_version": asset_version("assets/freight.svg"),
        "language_links": "".join(
            f'<a href="{PATHS[code]}" lang="{code}" hreflang="{code}">{name}</a>'
            for code, name in LANGUAGES.items()
        ),
        "alternates": "\n  ".join(
            f'<link rel="alternate" hreflang="{code}" href="{url}"/>'
            for code, url in ALTERNATES.items()
        ),
    }
    pages = {"sitemap.xml": sitemap()}
    errors = {}
    keys = None
    for lang, path in PATHS.items():
        copy = json.loads((ROOT / "locales" / f"{lang}.json").read_text(encoding="utf-8"))
        if keys is None:
            keys = set(copy)
        if keys != set(copy):
            raise ValueError(f"{lang}: missing {keys - set(copy)}, unexpected {set(copy) - keys}")
        for key, value in copy.items():
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f"{lang}: missing translation for {key}")
        errors[lang] = {key: copy[key] for key in ERROR_KEYS}
        options = "".join(
            f'<option lang="{code}" value="{PATHS[code]}"{" selected" if code == lang else ""}>{name}</option>'
            for code, name in LANGUAGES.items()
        )
        pages[path[1:] + "site.webmanifest"] = manifest(lang, path, copy)
        pages[path[1:] + "index.html"] = template.substitute(
            {key: escape(value) for key, value in copy.items()},
            **shared, path=path, lang=lang, lang_code=lang.upper(), canonical=URLS[lang], options=options,
        )
    error = Template((ROOT / "error-template.html").read_text(encoding="utf-8"))
    pages["404.html"] = error.substitute(copies=json.dumps(errors, ensure_ascii=False).replace("<", "\\u003c"))
    pages["sw.js"] = worker(pages, shared)
    return pages


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Report stale generated files without writing")
    args = parser.parse_args()
    pages = render()
    stale = []
    for name, page in pages.items():
        destination = ROOT / name
        if args.check:
            if not destination.exists() or destination.read_text(encoding="utf-8") != page:
                stale.append(name)
        else:
            destination.parent.mkdir(exist_ok=True)
            destination.write_text(page, encoding="utf-8")
    if stale:
        raise SystemExit("Rebuild with python3 scripts/build-locales.py. Out of date: " + ", ".join(stale))
    print(f'{"Checked" if args.check else "Built"} {len(LANGUAGES)} languages, manifests, service worker, 404 and sitemap.')


if __name__ == "__main__":
    main()
