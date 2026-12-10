// Servicio de API para alertas sísmicas (Integrante 3).
// Usa el cliente HTTP del Integrante 1 (envía el token automáticamente).
import api from './api';

// ===== ÚNICO lugar para alinear nombres de campos con el backend / BD =====
// LECTURA: alias que se prueban, en orden, al recibir datos de la API.
const ALIAS = {
  id: ['id', 'alerta_id', 'id_alerta'],
  zonaId: ['zona_id', 'zonaId', 'id_zona'],
  zonaNombre: ['zona_nombre', 'nombre_zona'],
  magnitud: ['magnitud', 'magnitude', 'lectura', 'valor'],
  profundidad: ['profundidad', 'profundidad_km', 'depth'],
  severidad: ['severidad', 'nivel_severidad', 'nivel', 'severity'],
  estado: ['estado', 'status'],
  fecha: ['fecha', 'fecha_deteccion', 'detectado_en', 'created_at', 'timestamp'],
};
// ESCRITURA: nombres con los que se envía el body de POST /api/alertas.
export const CAMPOS_ENVIO = {
  zonaId: 'zona_id',
  magnitud: 'magnitud',
  profundidad: 'profundidad',
  severidad: 'severidad',
  estado: 'estado',
};

const primero = (obj, claves) => {
  for (const k of claves) if (obj?.[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  return undefined;
};
const comoLista = (d) => (Array.isArray(d) ? d : d?.data ?? d?.alertas ?? d?.zonas ?? d?.items ?? []);
const numeroSiAplica = (x) => (x !== '' && !Number.isNaN(Number(x)) ? Number(x) : x);

export const normalizarZona = (z) => ({
  id: primero(z, ['id', 'zona_id']),
  nombre: primero(z, ['nombre', 'name']) ?? 'Sin nombre',
  ubicacion: z?.ubicacion ?? '',
  estado: z?.estado ?? '',
});

export const normalizarAlerta = (a, zonas, i) => {
  const zonaObj = a?.zona && typeof a.zona === 'object' ? a.zona : null;
  const zonaId = primero(a, ALIAS.zonaId) ?? zonaObj?.id;
  const zona = zonas.find((z) => String(z.id) === String(zonaId));
  return {
    id: primero(a, ALIAS.id) ?? `fila-${i}`,
    zonaId,
    zonaNombre:
      primero(a, ALIAS.zonaNombre) ?? zonaObj?.nombre ?? (typeof a?.zona === 'string' ? a.zona : undefined) ?? zona?.nombre ?? 'Sin zona',
    ubicacion: zona?.ubicacion ?? zonaObj?.ubicacion ?? '',
    magnitud: primero(a, ALIAS.magnitud),
    profundidad: primero(a, ALIAS.profundidad),
    severidad: String(primero(a, ALIAS.severidad) ?? 'sin dato').toLowerCase(),
    estado: String(primero(a, ALIAS.estado) ?? 'sin dato').toLowerCase(),
    fecha: primero(a, ALIAS.fecha),
  };
};

export const getZonas = async () => comoLista((await api.get('/zonas')).data).map(normalizarZona);

export const getAlertas = async (zonas = []) =>
  comoLista((await api.get('/alertas')).data).map((a, i) => normalizarAlerta(a, zonas, i));

export const crearAlerta = async (v) =>
  (
    await api.post('/alertas', {
      [CAMPOS_ENVIO.zonaId]: numeroSiAplica(v.zonaId),
      [CAMPOS_ENVIO.magnitud]: Number(v.magnitud),
      [CAMPOS_ENVIO.profundidad]: Number(v.profundidad),
      [CAMPOS_ENVIO.severidad]: v.severidad,
      [CAMPOS_ENVIO.estado]: v.estado,
    })
  ).data;

// Convierte errores del backend (validador, roles, sesión) en mensajes claros.
export function mensajesDeError(err) {
  const r = err?.response;
  if (!r) return ['No hay conexión con el servidor. Inténtalo de nuevo.'];
  const d = r.data;
  const lista = d?.errores ?? d?.errors ?? d?.detalles;
  if (Array.isArray(lista) && lista.length) {
    return lista.map((e) => (typeof e === 'string' ? e : e.mensaje ?? e.message ?? JSON.stringify(e)));
  }
  const texto = d?.mensaje ?? d?.message ?? d?.error;
  if (r.status === 401) return ['Tu sesión venció. Inicia sesión de nuevo.'];
  if (r.status === 403) return [texto ?? 'Tu rol no tiene permiso para esta acción. Solo el Operador puede registrar alertas.'];
  if (r.status >= 500) return ['El servidor falló. Inténtalo en unos minutos.'];
  return [texto ?? 'No se pudo completar la acción.'];
}