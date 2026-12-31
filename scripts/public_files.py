"""Public broker routes available to the preview and offline installer."""
PAGES = {"/": "index.html", **{f"/{code}/": f"{code}/index.html" for code in ("am", "om", "so")}}
ASSETS = {
    "/broker/styles.css": "text/css",
    "/broker/site.js": "text/javascript",
    "/broker/assets/inter-variable.woff2": "font/woff2",
    "/assets/noto-sans-ethiopic.woff": "font/woff",
    "/sw.js": "text/javascript",
    "/site.webmanifest": "application/manifest+json",
    **{f"/{lang}/site.webmanifest": "application/manifest+json" for lang in ("am", "om", "so")},
    "/apple-touch-icon.png": "image/png",
    "/broker/assets/icon-192.png": "image/png",
    "/broker/assets/icon-512.png": "image/png",
    "/broker/assets/icon-maskable-512.png": "image/png",
    "/broker/assets/highlands.svg": "image/svg+xml",
    "/broker/assets/freight.svg": "image/svg+xml",
    "/broker/assets/favicon.svg": "image/svg+xml",
    "/broker/assets/sharedtrucks-broker-horizontal.svg": "image/svg+xml",
}
