# Dairy Weather Suggestion

A small experiment for the **Digital Dairy Management System**: it checks today's live weather and tells the dairy owner **which products to push today**, for example cold lassi on hot days and hot milk on cold days.

## 🔗 Links

| What | Link |
|---|---|
| 🌐 Live website | [dairy-weather-suggestion.vercel.app](https://dairy-weather-suggestion.vercel.app) |
| ⚙️ Live API endpoint | [dairy-weather-suggestion.vercel.app/api/weather](https://dairy-weather-suggestion.vercel.app/api/weather) |
| 💻 API code | [api/weather.js](api/weather.js) |
| 🥛 Main project | [Digital-Dairy-System](https://github.com/GurdevKaur24/Digital-Dairy-System) |

**External web API used:** [Open-Meteo](https://open-meteo.com/) (free, no API key, no account)

## Endpoints

| Endpoint | Type | What it does |
|---|---|---|
| `GET /api/weather` | **My endpoint** (Vercel serverless function) | Returns today's weather, the dairy product suggestion and a 3-day forecast |
| `GET https://api.open-meteo.com/v1/forecast` | **External endpoint** (Open-Meteo) | Called by my endpoint to get live temperature and forecast data |

## How it works

```mermaid
flowchart LR
  A[Suggestion page] -- "GET /api/weather" --> B[Vercel serverless function]
  B -- "GET api.open-meteo.com/v1/forecast" --> C[Open-Meteo API]
  C -- "temperature + 3-day forecast (JSON)" --> B
  B -- "weather + dairy suggestion (JSON)" --> A
```

1. The page calls my endpoint, `GET /api/weather`.
2. The serverless function asks Open-Meteo for Ludhiana's current weather and 3-day forecast.
3. It uses **today's high temperature** to decide the kind of day:

| Today's high | Day type | Suggest | Tip |
|---|---|---|---|
| 30°C or more | ☀️ Hot | Lassi, chaach, dahi, kulfi | Keep milk refrigerated, prepare extra curd |
| 20°C or less | ❄️ Cold | Hot milk, masala chai, haldi doodh, ghee, paneer | Keep extra full-cream milk |
| Between 20 and 30°C | ⛅ Mild | Toned milk, paneer, dahi | Regular stock |

4. The page shows the weather, today's suggestion and a 3-day stock-planning forecast.

## Why I chose this API

Dairy sales depend heavily on the weather. Summer brings more lassi, curd and chaach, while winter brings more hot milk and ghee. Knowing this ahead of time helps the owner **prepare the right stock and waste less milk**, which spoils faster in the heat.

Open-Meteo is free, needs **no API key or account**, and returns simple JSON, so it was easy to call from a Vercel serverless function. Because there is no key, there are no secrets to store or leak: this project has no `.env` file and no environment variables.

## API: `GET /api/weather`

Optional query: `?lat=30.90&lon=75.86` (default: Ludhiana)

**Example response (200)**: a real response from the live endpoint on 2 Dec 2026
```json
{
  "success": true,
  "location": "Ludhiana",
  "current": { "temperature": 21.3, "feelsLike": 21.2, "humidity": 53, "condition": "Partly cloudy", "time": "2026-12-02T15:45" },
  "today": { "max": 21.8, "min": 12.1, "dayType": "mild" },
  "suggestion": {
    "label": "Pleasant day",
    "emoji": "⛅",
    "products": ["Fresh toned milk", "Paneer", "Dahi (curd)", "Tea milk"],
    "tip": "Normal demand expected. Keep regular stock."
  },
  "forecast": [
    { "date": "2026-12-02", "max": 21.8, "min": 12.1, "condition": "Partly cloudy", "dayType": "mild" },
    { "date": "2026-12-03", "max": 21.6, "min": 12.6, "condition": "Partly cloudy", "dayType": "mild" },
    { "date": "2026-12-04", "max": 19.3, "min": 11.7, "condition": "Drizzle", "dayType": "cold" }
  ],
  "source": "Open-Meteo (open-meteo.com)"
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

## Project structure

```
dairy-weather-suggestion/
├── api/weather.js       my endpoint: calls Open-Meteo and builds the suggestion
├── public/index.html    the suggestion page
├── dev-server.js        local test server (npm run local)
└── package.json
```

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
