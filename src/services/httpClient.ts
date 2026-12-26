import axios, { AxiosError } from 'axios';
import { supabase } from './supabase';
import { useAuth } from '../stores/authStore';

export const isTransient = (e: unknown) =>
  axios.isAxiosError(e) && !axios.isCancel(e) && (!e.response || e.response.status === 429 || e.response.status >= 500);

const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
export const http = axios.create({
  baseURL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  timeout: 10000,
  headers: { apikey: KEY },
});

type Meta = { start?: number; retries?: number; authRetried?: boolean };
http.interceptors.request.use((config) => {
  (config as Meta).start = Date.now();
  config.headers.Authorization = `Bearer ${useAuth.getState().session?.access_token ?? KEY}`;
  return config;
});
http.interceptors.response.use(
  (res) => {
    console.log(`[HTTP] ${res.status} ${res.config.url} ${Date.now() - (res.config as Meta).start!} ms`);
    return res;
  },
  async (error: AxiosError) => {
    const config = error.config as (NonNullable<AxiosError['config']> & Meta) | undefined;
    console.log(
      `[HTTP] ${error.response?.status ?? 'sin respuesta'} ${config?.method?.toUpperCase()} ${config?.url}`,
      JSON.stringify(error.response?.data ?? error.message),
    );
    // Token vencido: se renueva una vez y se repite la solicitud
    if (error.response?.status === 401 && config && !config.authRetried) {
      config.authRetried = true;
      const { data } = await supabase.auth.refreshSession();
      if (data.session) {
        useAuth.setState({ session: data.session });
        return http(config);
      }
    }
    if (config && isTransient(error) && (config.retries ?? 0) < 3) {
      config.retries = (config.retries ?? 0) + 1;
      await new Promise((r) => setTimeout(r, 500 * 2 ** config.retries!));
      return http(config);
    }
    throw error;
  },
);

export function errorMessage(e: unknown) {
  const status = axios.isAxiosError(e) ? e.response?.status : undefined;
  if (status === 400 || status === 422) return 'El servidor rechazó los datos del reporte.';
  if (status === 401 || status === 403) return 'Sin permisos para esta acción.';
  if (status === 404) return 'No se encontró el recurso en el servidor.';
  return 'No se pudo enviar el cambio.';
}
