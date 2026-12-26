import axios from 'axios';
import { Report } from '../models/Report';

const cache = new Map<string, string>();
let lastCall = 0;

async function address(lat: number, lon: number) {
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  if (!cache.has(key)) {
    await new Promise((r) => setTimeout(r, Math.max(0, lastCall + 1100 - Date.now()))); // máx. 1 por segundo
    lastCall = Date.now();
    const { data } = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { format: 'jsonv2', lat, lon }, timeout: 8000,
      headers: { 'User-Agent': 'GeoReporte/1.0 (proyecto estudiantil)', 'Accept-Language': 'es' },
    });
    cache.set(key, data.display_name);
  }
  return cache.get(key);
}

export async function enrich(r: Report): Promise<Partial<Report>> {
  const { latitude, longitude } = r;
  if (latitude == null || longitude == null) return {};
  const out: Partial<Report> = {};
  if (!r.address) try { out.address = await address(latitude, longitude); } catch {}
  if (r.temperature == null) try {
    const hour = `${r.createdAt.slice(0, 13)}:00`;
    const { data } = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: { latitude, longitude, hourly: 'temperature_2m,weather_code', start_hour: hour, end_hour: hour, timezone: 'UTC' }, timeout: 8000,
    });
    out.temperature = data.hourly.temperature_2m[0] ?? undefined;
    out.weatherCode = data.hourly.weather_code[0] ?? undefined;
  } catch {}
  return out;
}
