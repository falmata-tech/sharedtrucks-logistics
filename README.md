# SharedTrucks Freight Broker PLC

The site serves English at `/`, Amharic at `/am/`, Afaan Oromoo at `/om/`, and Somali at `/so/`. Each page is static HTML with a canonical URL and alternate language links. The language picker keeps the current section. The hero animation uses the current language and honors reduced motion. The crew unloads cartons in Bishoftu, picks up produce in Mojo and delivers two orders in Adama. They then load the whole truck for a single delivery to Addis Ababa. The vision for Ethiopian businesses and transporters leads into the shared and full truckload services. Both use the same shipment workspace. Existing services links and app shortcuts still reach the two offers.

## Shipment requests

The first section embeds CargoChatter for the **sharedtrucksfreight** installation. Only the loopback preview uses the **sharedtrucks** development fixture. The page supplies the public installation handle and language. CargoChatter owns the shipment form, conversations, authentication and storage. No account token, customer details or private key belongs in the static site.

If the external script fails, the site retries it once and keeps a local retry button available. The CargoChatter loader owns frame recovery after it mounts. It emits `cc-unavailable` if it cannot recover. The site keeps the customer on the same page and never replaces a healthy frame. All contact links open the company widget, including the help link in the FAQ. The old office shortcut also lands there.

Before publishing, verify that CargoChatter serves the loader and full-page workspace, and that the installation is approved for the deployed website origin and assigned to the correct company. Serving the HTML alone does not register an installation.

## Install and work offline

The header’s download button opens an install guide. A supported browser can offer a native install prompt. On iPhone or iPad, open the site in Safari, choose **Share → Add to Home Screen**, enable **Open as Web App** if offered, and tap **Add**. All four manifests share the app ID `/` and open the locale used at installation. On supported devices, the installed icon also offers shortcuts to chat and quotes, services and FAQs in that language. Save guest conversations before changing browsers or opening a new app context.

After a successful online visit, the service worker provides the four public homepages and their static assets offline. Chat, quotes, sign-in and shipment information require a connection. The host never queues work. The worker uses an explicit list from `scripts/public_files.py`, with versioned URLs for CSS, JavaScript and the truck illustration. It caches only the initial anonymous requests. It never stores responses from browsing, the widget, APIs, or private and signed URLs. Keep the public URLs free of personalized responses.

New public builds use a new cache name based on the page, asset and worker contents. The browser installs an update in the background. The new worker takes over once the last tab or installed window using the previous version closes. There is no refresh prompt or automatic page reload.

Serve `/sw.js` as JavaScript at the root and `*.webmanifest` as `application/manifest+json`. Use HTTPS outside loopback. The local preview permits microphone delegation to the development widget. If a production proxy adds a restrictive Permissions-Policy, allow only the intended origin in addition to self, e.g. `microphone=(self "https://cargochatter.com")`. The iframe also needs its own permission delegation and the user’s browser permission.

## Edit and preview

Use Python 3.9 or later. No dependencies need to be installed.

1. Edit shared markup in `site-template.html`, page copy in `locales/{en,am,om,so}.json` and missing-page markup in `error-template.html`. Keep translation keys consistent. The builder escapes page copy as text.
2. Edit styling and interactions in `broker/styles.css` and `broker/site.js`. These include the navigation, route captions and illustrations. The old root-level `styles.css`, `script.js`, `languages.js` and `site-config.js` are unused by the broker homepages.
3. Rebuild and test. The builder versions the broker stylesheet, script, truck illustration and worker based on their contents. Edit the worker in `scripts/worker-template.js`. Commit the generated HTML, manifests, `sw.js` and sitemap alongside the inputs.

```sh
python3 scripts/build-locales.py
python3 scripts/test-site.py
python3 scripts/preview.py
```

Visit [localhost:4187](http://localhost:4187/) or [127.0.0.1:4187](http://127.0.0.1:4187/) for a cross-site check. The preview serves only the four homepages and their assets on loopback. It points the loader to `http://localhost:3000`, where a development CargoChatter installation can allow `http://localhost:4187`. Without that app, the retry button stays on the client site. The generated files themselves use the production CargoChatter origin.

Run `python3 scripts/build-locales.py --check` to compare the generated files without writing. In a browser, verify both widget actions on narrow screens in all four languages, block the loader to check the retry control, then allow it and ensure the panel opens without navigation. Test the language picker, mobile menu, animation play/pause and FAQ. Check the install guide with the keyboard. After the worker activates, switch offline, reload each locale, verify that services and FAQs are readable, then reconnect. Verify that the only cache entries on this origin are the four homepages and listed public assets.

Run `node --test scripts/test-worker.cjs` with Node 20+ to exercise request filtering and worker update behavior without a server.

## Brand and assets

The broker logos, app icons, illustrated highlands, freight truck, favicon and Inter font are in `broker/assets/`. Amharic uses the self-hosted Noto Sans Ethiopic font in `assets/`. The fonts ship with their licenses. The vector truck illustrations show how freight sharing works and do not represent an owned fleet.

## GitHub Pages

1. Push the contents of this folder to the repository’s `main` branch.
2. Open **Settings → Pages**.
3. Choose **Deploy from a branch**, select **main** and **/(root)**, then save.
4. Wait for the Pages deployment to complete. GitHub shows the published address in the Pages settings.

Reference: [GitHub’s publishing-source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Custom domain

`sharedtrucks.com` is configured in the repository’s GitHub Pages settings, and the root `CNAME` file contains this domain. The website DNS records in GoDaddy are:

| Host | Type | Value |
| --- | --- | --- |
| `@` | `A` | `185.199.108.153` |
| `@` | `A` | `185.199.109.153` |
| `@` | `A` | `185.199.110.153` |
| `@` | `A` | `185.199.111.153` |
| `@` | `AAAA` | `2606:50c0:8000::153` |
| `@` | `AAAA` | `2606:50c0:8001::153` |
| `@` | `AAAA` | `2606:50c0:8002::153` |
| `@` | `AAAA` | `2606:50c0:8003::153` |
| `www` | `CNAME` | `falmata-tech.github.io` |

The original nameservers and existing email records remain unchanged. Preserve them when updating website DNS, and keep the root `CNAME` file in future deployments.

GitHub provisions the TLS certificate automatically after DNS validation. HTTPS is enabled for this site. Keep **Enforce HTTPS** selected in the repository’s **Settings → Pages**.

References: [GitHub’s custom-domain documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [HTTPS setup](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https).
