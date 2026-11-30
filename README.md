# Canadian VFR Circuit Explorer

Interactive training diagrams for visual arrivals and circuit entries at CYKF (Waterloo Region), CYSA (Stratford), CYGD (Goderich) and CYHS (Hanover / Saugeen). Runway headings and circuit directions were checked against the CFS edition effective from October 29 to December 24, 2026. Use current CFS, VTPC and NOTAMs for flight planning.

## Preview locally

Run this command from the repository root and open [the local explorer](http://localhost:8000/).

```sh
python3 -m http.server 8000 --directory docs
```

The site uses plain HTML, CSS, JavaScript and SVG. All assets needed to draw the diagrams are included in `docs/`.

The chart defaults to bundled Geospatial Ontario aerial imagery. Use **Background** to switch to the schematic. Each airport image loads on demand and covers the area's arrival diagrams at Fit. The chart shows the schematic beyond the image bounds. [Open Government Licence – Ontario](https://www.ontario.ca/page/open-government-licence-ontario)

Run `node --test` with Node.js 22 or newer to check the scenario catalogs and route regressions.

## Publish on GitHub Pages

Push the site to `main`. In the repository's **Settings → Pages**, set **Source** to **Deploy from a branch**, then select `main` and `/docs`. After the Pages deployment succeeds, use **Visit site** to get the public HTTPS URL. [GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Update an airport

Airport modules in `docs/airports/` supply runway and arrival choices, entry availability, diagram geometry and source notes to the shared explorer. CYKF uses its extracted scenario catalog. CYSA, CYGD and CYHS share a schematic arrival generator that uses runway positions estimated from Ontario aerial imagery and published CFS lengths. The display heuristics describe which illustrations are available.

See [AGENTS.md](AGENTS.md) for diagram rules, source handling, and verification steps.
