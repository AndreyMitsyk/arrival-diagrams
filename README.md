# Canadian VFR Circuit Explorer

Interactive training diagrams for visual arrivals and circuit entries at CYKF (Waterloo Region) and CYSA (Stratford). The drawings and local procedure references come from historical prototypes. Use current CFS, VTPC and NOTAMs for flight planning.

## Preview locally

Run this command from the repository root and open [the local explorer](http://localhost:8000/).

```sh
python3 -m http.server 8000 --directory docs
```

The site uses plain HTML, CSS, JavaScript and SVG. All assets needed to draw the diagrams are included in `docs/`.

Run `node --test` with Node.js 22 or newer to check the scenario catalogs and route regressions.

## Publish on GitHub Pages

Push the site to `main`. In the repository's **Settings → Pages**, set **Source** to **Deploy from a branch**, then select `main` and `/docs`. After the Pages deployment succeeds, use **Visit site** to get the public HTTPS URL. [GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Update an airport

Airport modules in `docs/airports/` supply runway and arrival choices, entry availability, diagram geometry and source notes to the shared explorer. CYKF reads the extracted v3 catalog. CYSA uses the original v2 sector geometry and display heuristics. Those heuristics describe which illustrations are available.
