# Nurseries

A dataset of independent plant nurseries across the United States, automatically fetched and refreshed via GitHub Actions. Chain retailers (Home Depot, Lowe's, Walmart, etc.) are excluded — only independent nurseries are included.

## Dataset

The data lives in [`data/nurseries.json`](data/nurseries.json) and is refreshed on a schedule. Each entry includes name, address, city, state, zip, coordinates, website, phone, and OSM metadata.

**Current count: 0 nurseries** *(run `npm run fetch` to populate)*

## Usage

```bash
npm install
npm run fetch
```

## Data Sources

- [OpenStreetMap](https://www.openstreetmap.org/) — nursery location data queried via the [Overpass API](https://overpass-api.de/)
  - Mirrors: [overpass.kumi.systems](https://overpass.kumi.systems), [overpass.private.coffee](https://overpass.private.coffee), [overpass-api.de](https://overpass-api.de)
  - OSM data is © OpenStreetMap contributors, licensed under [ODbL](https://opendatacommons.org/licenses/odbl/)

## License

[MIT](LICENSE) © 2026 Loyal9 LLC
