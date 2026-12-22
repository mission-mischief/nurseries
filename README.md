# nurseries

Standalone data repo for [Mission Mischief](https://missionmischief.online) — a community discovery game that sends players on real-world missions at real nearby locations.

Independent plant nurseries across the USA. Chain retailers (Home Depot, Lowe's, Walmart, etc.) are excluded.

**Live data:** https://mission-mischief.github.io/nurseries/data/nurseries.json

**Records:** <!-- RECORD_COUNT_START -->3090<!-- RECORD_COUNT_END -->

---

## Schema

```json
{
  "id": "nursery_ar_rogers_westwood_gardens_463106",
  "name": "Westwood Gardens",
  "type": "nursery",
  "subtype": "nursery",
  "address": "3112 West New Hope Road",
  "city": "Rogers",
  "state": "AR",
  "zip": "72758",
  "lat": 36.3125778,
  "lng": -94.1693984,
  "phone": null,
  "website": null,
  "hasEvents": false,
  "osmId": "node/1127463106",
  "lastUpdated": "2025-01-06"
}
```

| Field | Type | Notes |
|---|---|---|
| `id` | string | `nursery_{state}_{city}_{name}_{osmSuffix}` |
| `name` | string | |
| `type` | string | Always `nursery` |
| `subtype` | string | Always `nursery` |
| `address` | string\|null | |
| `city` | string\|null | |
| `state` | string\|null | |
| `zip` | string\|null | |
| `lat` | number | |
| `lng` | number | |
| `phone` | string\|null | |
| `website` | string\|null | |
| `hasEvents` | boolean | Always `false` |
| `osmId` | string | e.g. `node/1127463106` |
| `lastUpdated` | string | ISO date |

---

## Refresh schedule

GitHub Action runs monthly on the 1st at 4AM UTC. Validates ≥ 2,500 records before committing.

---

## Data source

All data sourced from **OpenStreetMap** via the **Overpass API**.

> © OpenStreetMap contributors — [ODbL](https://opendatacommons.org/licenses/odbl/)

---

## License

Code: [MIT](LICENSE) — Data: [ODbL](https://opendatacommons.org/licenses/odbl/)
