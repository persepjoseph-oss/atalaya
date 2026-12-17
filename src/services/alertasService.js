// Servicio de alertas (Integrante 3).
// Usa la capa de datos ya implementada en src/database/queries.js (Supabase + roles + validador),
// así que los nombres de campos son los reales de la BD y no se necesitan mocks.
// Si el equipo pasa a usar la API Express, solo hay que cambiar este archivo.
import {
  obtenerAlertas,
  obtenerZonas,
  crearAlerta as crearAlertaDB,
  obtenerRolSesionActual,
  marcarAlertaRevisada,
} from '../database/queries';

// queries.js responde { ok, data, error, codigoError }. Aquí se convierte en datos o en un Error.
const desempaquetar = (r) => {
  if (!r?.ok) {
    const e = new Error(r?.error ?? 'Error desconocido');
    e.codigo = r?.codigoError;
    throw e;
  }
  return r.data;
};

// zonas_vigiladas: id_zonas, nombre_zona, latitud, longitud, activo
export const normalizarZona = (z) => ({
  id: z.id_zonas,
  nombre: z.nombre_zona ?? 'Sin nombre',
  latitud: z.latitud,
  longitud: z.longitud,
  activo: z.activo !== false,
});

// alertas_detectadas: id_alertas, id_zonas, tipo_amenaza, valor_medido, nivel_riesgo, revisado, detectado_en
// + zonas_vigiladas(nombre_zona, latitud, longitud) que viene unida en la consulta.
export const normalizarAlerta = (a) => {
  const z = a.zonas_vigiladas;
  const revisado = Boolean(a.revisado);
  return {
    id: a.id_alertas,
    zonaId: a.id_zonas,
    zonaNombre: z?.nombre_zona ?? 'Sin zona',
    latitud: z?.latitud,
    longitud: z?.longitud,
    coordenadas: z?.latitud != null && z?.longitud != null ? `${z.latitud}, ${z.longitud}` : '',
    tipoAmenaza: a.tipo_amenaza ?? '—',
    valorMedido: a.valor_medido,
    nivelRiesgo: String(a.nivel_riesgo ?? 'sin dato').toLowerCase(),
    estado: revisado ? 'revisada' : 'pendiente',
    fecha: a.detectado_en,
  };
};

// Solo Operador (lo valida queries.js). Marca la alerta como revisada.
export const marcarRevisada = async (id) => desempaquetar(await marcarAlertaRevisada(id, true));

export const getRol = () => obtenerRolSesionActual();

export const getZonas = async () => desempaquetar(await obtenerZonas()).map(normalizarZona);

export const getAlertas = async () =>
  desempaquetar(await obtenerAlertas({ limite: 500 })).map(normalizarAlerta);

// Valida permisos y rangos en queries.js (exigirOperador + validador). Lanza Error si algo falla.
export const crearAlerta = async (v) =>
  desempaquetar(
    await crearAlertaDB({
      id_zonas: Number(v.zonaId),
      tipo_amenaza: v.tipoAmenaza,
      valor_medido: v.valorMedido,
      nivel_riesgo: v.nivelRiesgo,
    }),
  );

export const mensajeDeError = (err) => {
  if (err?.codigo === 'ACCESO_DENEGADO') {
    return err.message || 'Tu rol no tiene permiso para esta acción. Solo el Operador puede registrar alertas.';
  }
  if (String(err?.codigo ?? '').startsWith('DB_')) return `Error de base de datos: ${err.message}`;
  return err?.message || 'Ocurrió un error inesperado.';
};