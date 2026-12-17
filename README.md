# Canadian VFR Circuit Explorer

Interactive training diagrams for visual arrivals and circuit entries at CYKF (Waterloo Region), CYSA (Stratford), CYGD (Goderich), CYHS (Hanover / Saugeen), CYTB (Tillsonburg) and CYVV (Wiarton). Runway headings and circuit directions were checked against the CFS edition effective from October 29 to December 24, 2026. Use current CFS, VTPC and NOTAMs for flight planning.

The runway selector and scenario heading identify grass and gravel surfaces. At [Tillsonburg](https://imageserver.fltplan.com/afd/Canada/29OCT2026/CYTB-2513.PDF), 02/20 and 14/32 are grass and 08/26 is asphalt. At [Wiarton](https://imageserver.fltplan.com/afd/Canada/29OCT2026/CYVV-2540.PDF), 11/29 is gravel and 05/23 is asphalt.

Wiarton examples assume an uncontrolled mandatory frequency (MF) area without airport advisory information. The diagrams start inside the MF area, after the initial report. See [TC AIM 2026-2, RAC 4.5.2 and 4.5.4–4.5.7](https://publications.gc.ca/collections/collection_2026/tc/T52-2-2-2026-2-eng.pdf), effective October 1, 2026 to March 18, 2027, and [CARs 602.97–602.103](https://laws-lois.justice.gc.ca/eng/Regulations/SOR-96-433/page-61.html).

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

Airport modules in `docs/airports/` supply runway and arrival choices, entry availability, diagram geometry and source notes to the shared explorer. CYKF uses its extracted scenario catalog. CYSA, CYGD, CYHS, CYTB and CYVV share a schematic arrival generator that uses runway positions estimated from Ontario aerial imagery and published CFS lengths. The display heuristics describe which illustrations are available.

See [AGENTS.md](AGENTS.md) for diagram rules, source handling, and verification steps.
