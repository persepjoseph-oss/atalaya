
import {
  obtenerAlertas,
  obtenerZonas,
  crearAlerta as crearAlertaDB,
  obtenerRolSesionActual,
} from '../database/queries';


const desempaquetar = (r) => {
  if (!r?.ok) {
    const e = new Error(r?.error ?? 'Error desconocido');
    e.codigo = r?.codigoError;
    throw e;
  }
  return r.data;
};


export const normalizarZona = (z) => ({
  id: z.id_zonas,
  nombre: z.nombre_zona ?? 'Sin nombre',
  latitud: z.latitud,
  longitud: z.longitud,
  activo: z.activo !== false,
});


export const normalizarAlerta = (a) => {
  const z = a.zonas_vigiladas;
  const revisado = Boolean(a.revisado);
  return {
    id: a.id_alertas,
    zonaId: a.id_zonas,
    zonaNombre: z?.nombre_zona ?? 'Sin zona',
    coordenadas: z?.latitud != null && z?.longitud != null ? `${z.latitud}, ${z.longitud}` : '',
    tipoAmenaza: a.tipo_amenaza ?? '—',
    valorMedido: a.valor_medido,
    nivelRiesgo: String(a.nivel_riesgo ?? 'sin dato').toLowerCase(),
    estado: revisado ? 'revisada' : 'pendiente',
    fecha: a.detectado_en,
  };
};

export const getRol = () => obtenerRolSesionActual();

export const getZonas = async () => desempaquetar(await obtenerZonas()).map(normalizarZona);

export const getAlertas = async () =>
  desempaquetar(await obtenerAlertas({ limite: 500 })).map(normalizarAlerta);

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