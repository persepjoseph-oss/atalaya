// Servicio de API para alertas sísmicas (Integrante 3).
// Usa el cliente HTTP del Integrante 1 (envía el token automáticamente).
import api from './api';

const lista = (d) => (Array.isArray(d) ? d : d?.alertas ?? d?.zonas ?? d?.data ?? []);

export const getAlertas = async () => lista((await api.get('/alertas')).data);
export const getZonas = async () => lista((await api.get('/zonas')).data);
export const crearAlerta = async (payload) => (await api.post('/alertas', payload)).data;

// Convierte la respuesta de error del backend (validador) en una lista de mensajes.
export const mensajesDeError = (err) => {
  const d = err?.response?.data;
  if (!err?.response) return ['No hay conexión con el servidor. Inténtalo de nuevo.'];
  if (Array.isArray(d?.errores)) return d.errores.map((e) => e.mensaje ?? e.message ?? String(e));
  if (Array.isArray(d?.errors)) return d.errors.map((e) => e.mensaje ?? e.message ?? String(e));
  if (err.response.status === 403) return ['Solo el Operador puede registrar alertas.'];
  return [d?.mensaje ?? d?.message ?? d?.error ?? 'No se pudo registrar la alerta.'];
};
