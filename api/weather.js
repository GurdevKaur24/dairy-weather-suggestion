// GET /api/weather
// Gets today's weather from the free Open-Meteo API and suggests which dairy
// products to push today: cold lassi on hot days, hot milk on cold days.
//
// Optional query: /api/weather?lat=30.90&lon=75.86  (default: Ludhiana)
// Open-Meteo needs no API key: https://open-meteo.com/

const DEFAULT_LOCATION = { name: 'Ludhiana', lat: 30.90, lon: 75.86 };

// Temperature rules, based on today's HIGH temperature (°C)
const HOT_FROM = 30;
const COLD_UPTO = 20;

// What to suggest for each kind of day
const SUGGESTIONS = {
  hot: {
    label: 'Hot day',
    emoji: '☀️',
    products: ['Sweet & salted lassi', 'Chaach (buttermilk)', 'Dahi (curd)', 'Kulfi / ice cream'],
    tip: 'Milk spoils faster in the heat. Keep it refrigerated, and prepare extra curd and lassi.',
  },
  cold: {
    label: 'Cold day',
    emoji: '❄️',
    products: ['Hot full-cream milk', 'Masala chai', 'Haldi doodh', 'Desi ghee', 'Paneer'],
    tip: 'Demand for hot milk and ghee goes up. Keep extra full-cream milk ready.',
  },
  mild: {
    label: 'Pleasant day',
    emoji: '⛅',
    products: ['Fresh toned milk', 'Paneer', 'Dahi (curd)', 'Tea milk'],
    tip: 'Normal demand expected. Keep regular stock.',
  },
};

// Open-Meteo returns a "weather code" number. Turn it into words.
function describe(code) {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  return 'Thunderstorm';
}

function dayType(maxTemp) {
  if (maxTemp >= HOT_FROM) return 'hot';
  if (maxTemp <= COLD_UPTO) return 'cold';
  return 'mild';
}

export default async function handler(req, res) {
  // 1. Only allow GET
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed. Use GET.' });
  }

  // 2. Read the location (or use Ludhiana)
  const url = new URL(req.url, 'http://localhost');
  const lat = Number(url.searchParams.get('lat') ?? DEFAULT_LOCATION.lat);
  const lon = Number(url.searchParams.get('lon') ?? DEFAULT_LOCATION.lon);
  const isDefault = !url.searchParams.has('lat');

  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) {
    return res.status(400).json({ success: false, error: 'lat must be -90..90 and lon -180..180.' });
  }

  try {
    // 3. Call the Open-Meteo API: current weather + 3-day forecast
    const apiUrl =
      'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${lat}&longitude=${lon}` +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code' +
      '&daily=temperature_2m_max,temperature_2m_min,weather_code' +
      '&forecast_days=3&timezone=Asia%2FKolkata';

    const response = await fetch(apiUrl);
    if (!response.ok) {
      console.error('Open-Meteo error:', response.status, await response.text());
      return res.status(502).json({ success: false, error: 'Weather service is not responding. Try again later.' });
    }
    const w = await response.json();

    // 4. Decide today's suggestion from today's high temperature
    const todayMax = w.daily.temperature_2m_max[0];
    const type = dayType(todayMax);

    // 5. Build a simple 3-day forecast, each day with its own suggestion
    const forecast = w.daily.time.map((date, i) => ({
      date,
      max: w.daily.temperature_2m_max[i],
      min: w.daily.temperature_2m_min[i],
      condition: describe(w.daily.weather_code[i]),
      dayType: dayType(w.daily.temperature_2m_max[i]),
    }));

    // Cache the answer on Vercel for 10 minutes, so we don't call the API on every visit
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=300');

    // 6. Send everything back as JSON
    return res.status(200).json({
      success: true,
      location: isDefault ? DEFAULT_LOCATION.name : `${lat}, ${lon}`,
      current: {
        temperature: w.current.temperature_2m,
        feelsLike: w.current.apparent_temperature,
        humidity: w.current.relative_humidity_2m,
        condition: describe(w.current.weather_code),
        time: w.current.time,
      },
      today: { max: todayMax, min: w.daily.temperature_2m_min[0], dayType: type },
      suggestion: SUGGESTIONS[type],
      forecast,
      source: 'Open-Meteo (open-meteo.com)',
    });
  } catch (err) {
    // Network failure, unexpected data shape, etc.
    console.error('Unexpected error:', err);
    return res.status(500).json({ success: false, error: 'Something went wrong while getting the weather.' });
  }
}
