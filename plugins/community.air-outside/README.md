# Air Outside

Enter latitude and longitude. The card shows the PM2.5 forecast in micrograms per cubic metre (`UG/M3`) and the local hour it represents. Read the six tiles from left to right, starting at that hour:

| Tile | Forecast PM2.5 (µg/m³) |
| --- | --- |
| Green | Below 10 |
| Yellow | 10 to below 25 |
| Orange | 25 to below 50 |
| Red | 50 or above |
| White | Forecast unavailable |

These colours are display bands for the PM2.5 forecast. They are separate from the official air quality index. Values come from a forecast model and can differ from local monitoring stations.

The card refreshes every 30 minutes and uses [Open-Meteo's Air Quality API](https://open-meteo.com/en/docs/air-quality-api) with [CAMS](https://atmosphere.copernicus.eu/) forecast data. No key is needed.
