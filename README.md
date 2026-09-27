# Dairy Weather Suggestion

A small experiment for the **Digital Dairy Management System**: it checks today's live weather and tells the dairy owner **which products to push today**, for example cold lassi on hot days and hot milk on cold days.

Web API used: **[Open-Meteo](https://open-meteo.com/)** (free, no API key, no account)

Main project: [Digital-Dairy-System](https://github.com/GurdevKaur24/Digital-Dairy-System)

## How it works

```mermaid
flowchart LR
  A[Suggestion page] -- "GET /api/weather" --> B[Vercel serverless function]
  B -- "GET api.open-meteo.com/v1/forecast" --> C[Open-Meteo API]
  C -- "temperature + 3-day forecast (JSON)" --> B
  B -- "weather + dairy suggestion (JSON)" --> A
```

1. The page calls our endpoint, `GET /api/weather`.
2. The serverless function asks Open-Meteo for Ludhiana's current weather and 3-day forecast.
3. It uses **today's high temperature** to decide the kind of day:

| Today's high | Day type | Suggest | Tip |
|---|---|---|---|
| ≥ 30°C | ☀️ Hot | Lassi, chaach, dahi, kulfi | Keep milk refrigerated, prepare extra curd |
| ≤ 20°C | ❄️ Cold | Hot milk, masala chai, haldi doodh, ghee, paneer | Keep extra full-cream milk |
| 21–29°C | ⛅ Mild | Toned milk, paneer, dahi | Regular stock |

4. The page shows the weather, today's suggestion and a 3-day stock-planning forecast.

## Why this fits the dairy product

Dairy sales depend heavily on the weather. Summer brings more lassi, curd and chaach, while winter brings more hot milk and ghee. Knowing this ahead of time helps the owner **prepare the right stock and waste less milk**, which spoils faster in the heat.

## API: `GET /api/weather`

Optional query: `?lat=30.90&lon=75.86` (default: Ludhiana)

**Success (200)**
```json
{
  "success": true,
  "location": "Ludhiana",
  "current": { "temperature": 27.9, "feelsLike": 30.1, "humidity": 62, "condition": "Partly cloudy" },
  "today": { "max": 30.4, "min": 22.9, "dayType": "hot" },
  "suggestion": {
    "label": "Hot day",
    "products": ["Sweet & salted lassi", "Chaach (buttermilk)", "Dahi (curd)", "Kulfi / ice cream"],
    "tip": "Milk spoils faster in the heat. Keep it refrigerated, and prepare extra curd and lassi."
  },
  "forecast": [ { "date": "2026-09-27", "max": 30.4, "min": 22.9, "condition": "Drizzle", "dayType": "hot" } ]
}
```

**Errors**

| Status | When |
|---|---|
| 400 | `lat` / `lon` out of range |
| 405 | Method other than GET |
| 502 | Open-Meteo is not responding |
| 500 | Unexpected error |

The response is cached on Vercel for 10 minutes, so the weather API isn't called on every page visit.

## Run locally

No keys needed.
```bash
npm run local
```
Open http://localhost:3002

## Deploy on Vercel

Import this repo on Vercel and click **Deploy**. No environment variables are needed.

## What would change for the real product

- Base suggestions on **real sales history** from Supabase (e.g. "last hot week you sold 40 L of lassi") instead of fixed temperature rules.
- Use the weekly forecast to suggest **how much** to prepare, not just what.
- Let the owner set the shop's exact location and their own temperature thresholds.
- Show the suggestion on the main dairy dashboard, next to today's milk entries.

## Tech
Vercel Serverless Functions (Node.js) · Open-Meteo API · HTML/CSS/JavaScript
