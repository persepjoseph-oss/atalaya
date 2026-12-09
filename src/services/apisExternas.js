import { registrarEventoSeguridad } from '../security/logger';
import {
  AMENAZAS_VALIDAS,
  RANGOS_FISICOS,
  esNumeroValido,
} from '../security/validator';

const USGS_ENDPOINT = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
const OPEN_METEO_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_DEFAULT_MS = 8000;

// Un sismo solo cuenta para una zona si ocurre a esta distancia o menos.
const RADIO_ALERTA_KM_DEFECTO = 300;
// No se repite una alerta igual dentro de esta ventana.
const VENTANA_DEDUP_HORAS = 24;
// Texto que viene de internet: se recorta antes de usarlo.
const MAX_LUGAR = 200;
const MAX_ID_EXTERNO = 50;

function respuestaOk(data) {
  return { ok: true, data, error: null, codigoError: null };
}

function respuestaError(error, codigoError = 'ERROR_API', data = null) {
  return { ok: false, data, error, codigoError };
}

// Convierte a número solo si es de verdad un número (null, '' y booleanos dan null).
function aNumero(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor === 'string' && valor.trim() !== '') {
    const n = Number(valor);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function clasificarRiesgoSismo(magnitud) {
  if (magnitud >= 7.0) return 'critico';
  if (magnitud >= 5.5) return 'alto';
  if (magnitud >= 4.0) return 'medio';
  return 'bajo';
}

function clasificarRiesgoTemperatura(temp) {
  if (temp <= -25 || temp >= 45) return 'critico';
  if (temp <= -10 || temp >= 38) return 'alto';
  if (temp <= 0 || temp >= 32) return 'medio';
  return 'bajo';
}

function clasificarRiesgoViento(vientoKmh) {
  if (vientoKmh >= 150) return 'critico';
  if (vientoKmh >= 90) return 'alto';
  if (vientoKmh >= 50) return 'medio';
  return 'bajo';
}

// Distancia entre dos puntos de la Tierra (fórmula de Haversine), en km.
export function distanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

async function fetchConTimeout(url, timeoutMs = TIMEOUT_DEFAULT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} al consultar API externa`);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Consulta sismos recientes en la API GeoJSON de USGS y normaliza los eventos.
 * Consejo: pasa minMagnitud = la mag_minima más baja de tus zonas, para no traer sismos que no sirven.
 */
export async function obtenerSismosUSGS(
  { minMagnitud = 2.5, limite = 200, horasAtras = 24 } = {},
  rolUsuario = 'Visitante'
) {
  const magSegura = esNumeroValido(minMagnitud)
    ? Math.min(Math.max(Number(minMagnitud), 0), RANGOS_FISICOS.mag_minima.max)
    : 2.5;
  const limiteSeguro = esNumeroValido(limite)
    ? Math.min(Math.max(Math.trunc(Number(limite)), 1), 500)
    : 200;
  const horasSeguras = esNumeroValido(horasAtras)
    ? Math.min(Math.max(Math.trunc(Number(horasAtras)), 1), 168)
    : 24;

  const fechaInicio = new Date(Date.now() - horasSeguras * 3600 * 1000).toISOString();

  const params = new URLSearchParams({
    format: 'geojson',
    starttime: fechaInicio,
    minmagnitude: String(magSegura),
    limit: String(limiteSeguro),
    orderby: 'time',
  });

  const url = `${USGS_ENDPOINT}?${params.toString()}`;

  try {
    const json = await fetchConTimeout(url);
    const features = Array.isArray(json?.features) ? json.features : [];

    const eventosNormalizados = [];

    for (const item of features) {
      const coords = item?.geometry?.coordinates;
      const props = item?.properties;

      if (!Array.isArray(coords) || coords.length < 2) continue;

      const longitud = aNumero(coords[0]);
      const latitud = aNumero(coords[1]);
      const profundidadKm = aNumero(coords[2]);
      const magnitud = aNumero(props?.mag);

      if (longitud === null || latitud === null || magnitud === null) continue;

      if (
        latitud < RANGOS_FISICOS.latitud.min ||
        latitud > RANGOS_FISICOS.latitud.max ||
        longitud < RANGOS_FISICOS.longitud.min ||
        longitud > RANGOS_FISICOS.longitud.max
      ) {
        continue;
      }

      const tipoAmenaza = magnitud >= 6.5 ? 'terremoto' : 'sismo';
      if (!AMENAZAS_VALIDAS.includes(tipoAmenaza)) continue;

      const lugar =
        typeof props?.place === 'string' && props.place.trim()
          ? props.place.trim().slice(0, MAX_LUGAR)
          : 'Ubicación sin especificar';

      const tiempo = aNumero(props?.time);

      eventosNormalizados.push({
        idExterno: String(item.id ?? '').slice(0, MAX_ID_EXTERNO),
        tipo_amenaza: tipoAmenaza,
        valor_medido: Number(magnitud.toFixed(1)),
        nivel_riesgo: clasificarRiesgoSismo(magnitud),
        latitud,
        longitud,
        profundidad_km: profundidadKm !== null ? Number(profundidadKm.toFixed(1)) : null,
        lugar, // Texto externo: mostrarlo solo como texto, nunca con dangerouslySetInnerHTML.
        ocurrido_en: tiempo !== null ? new Date(tiempo).toISOString() : new Date().toISOString(),
        fuente: 'USGS',
      });
    }

    return respuestaOk(eventosNormalizados);
  } catch (err) {
    const detalle =
      err?.name === 'AbortError'
        ? `Timeout al consultar USGS (${TIMEOUT_DEFAULT_MS} ms)`
        : `Fallo en API USGS: ${err?.message ?? 'Error desconocido'}`;

    registrarEventoSeguridad(rolUsuario, 'ERROR_API', detalle);
    return respuestaError('No se pudo consultar USGS.', 'ERROR_API_USGS');
  }
}

/**
 * Consulta temperatura actual y velocidad del viento en Open-Meteo para unas coordenadas.
 */
export async function obtenerClimaOpenMeteo(
  { latitud, longitud } = {},
  rolUsuario = 'Visitante'
) {
  if (!esNumeroValido(latitud) || !esNumeroValido(longitud)) {
    const msg = 'Coordenadas inválidas para consultar Open-Meteo.';
    registrarEventoSeguridad(rolUsuario, 'INPUT_INVALIDO', msg);
    return respuestaError(msg, 'COORDENADAS_INVALIDAS');
  }

  const lat = Number(latitud);
  const lng = Number(longitud);

  if (
    lat < RANGOS_FISICOS.latitud.min ||
    lat > RANGOS_FISICOS.latitud.max ||
    lng < RANGOS_FISICOS.longitud.min ||
    lng > RANGOS_FISICOS.longitud.max
  ) {
    const msg = `Coordenadas fuera de rango físico (${lat}, ${lng}).`;
    registrarEventoSeguridad(rolUsuario, 'RANGO_INVALIDO', msg);
    return respuestaError(msg, 'RANGO_INVALIDO');
  }

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'temperature_2m,wind_speed_10m',
    wind_speed_unit: 'kmh',
  });

  const url = `${OPEN_METEO_ENDPOINT}?${params.toString()}`;

  try {
    const json = await fetchConTimeout(url);
    const current = json?.current;

    // aNumero evita que un null de la API se convierta en 0 °C y dispare una falsa alerta.
    const temperatura = aNumero(current?.temperature_2m);
    const vientoKmh = aNumero(current?.wind_speed_10m);

    if (temperatura === null) {
      throw new Error('Respuesta de Open-Meteo sin temperatura válida');
    }

    return respuestaOk({
      latitud: lat,
      longitud: lng,
      temperatura_c: Number(temperatura.toFixed(1)),
      viento_kmh: vientoKmh !== null ? Number(vientoKmh.toFixed(1)) : null,
      consultado_en:
        typeof current?.time === 'string' ? current.time : new Date().toISOString(),
      fuente: 'Open-Meteo',
    });
  } catch (err) {
    const detalle =
      err?.name === 'AbortError'
        ? `Timeout al consultar Open-Meteo (${TIMEOUT_DEFAULT_MS} ms)`
        : `Fallo en API Open-Meteo: ${err?.message ?? 'Error desconocido'}`;

    registrarEventoSeguridad(rolUsuario, 'ERROR_API', detalle);
    return respuestaError('No se pudo consultar Open-Meteo.', 'ERROR_API_OPEN_METEO');
  }
}

/**
 * Consulta el clima de todas las zonas activas en paralelo.
 * Devuelve el arreglo [{ zona, clima }] que espera evaluarAlertasContraZonas.
 * Si una consulta falla, esa zona simplemente no aparece.
 */
export async function obtenerClimaDeZonas(zonas = [], rolUsuario = 'Visitante') {
  const activas = zonas.filter((z) => z && z.activo !== false);

  const resultados = await Promise.allSettled(
    activas.map((zona) =>
      obtenerClimaOpenMeteo({ latitud: zona.latitud, longitud: zona.longitud }, rolUsuario)
    )
  );

  return resultados
    .map((r, i) => ({
      zona: activas[i],
      clima: r.status === 'fulfilled' && r.value.ok ? r.value.data : null,
    }))
    .filter((item) => item.clima !== null);
}

/**
 * Compara sismos y clima con los umbrales de cada zona y arma alertas candidatas.
 * Un sismo solo cuenta si ocurre a radioKm o menos de la zona.
 * Si una zona no tiene un umbral válido, ese tipo de alerta se omite (nunca se asume 0).
 * Las alertas candidatas se guardan después con crearAlerta(...) de queries.js.
 */
export function evaluarAlertasContraZonas({
  zonas = [],
  sismos = [],
  climasPorZona = [],
  radioKm = RADIO_ALERTA_KM_DEFECTO,
} = {}) {
  const alertasCandidatas = [];

  for (const zona of zonas) {
    if (!zona || zona.activo === false) continue;

    const idZona = zona.id_zonas ?? null;
    const latZona = aNumero(zona.latitud);
    const lngZona = aNumero(zona.longitud);
    const magMinima = aNumero(zona.mag_minima);
    const temMinima = aNumero(zona.tem_minima);
    const vientoMaximo = aNumero(zona.viento_maximo);

    // 1. Sismos cercanos que superen la magnitud mínima de la zona
    if (magMinima !== null && latZona !== null && lngZona !== null) {
      for (const sismo of sismos) {
        if (sismo.valor_medido < magMinima) continue;

        const distancia = distanciaKm(latZona, lngZona, sismo.latitud, sismo.longitud);
        if (distancia > radioKm) continue;

        alertasCandidatas.push({
          id_zonas: idZona,
          tipo_amenaza: sismo.tipo_amenaza,
          valor_medido: sismo.valor_medido,
          nivel_riesgo: clasificarRiesgoSismo(sismo.valor_medido),
          meta: {
            nombre_zona: zona.nombre_zona,
            lugar: sismo.lugar,
            fuente: sismo.fuente,
            distancia_km: Math.round(distancia),
          },
        });
      }
    }

    // 2. Clima de la zona (temperatura y viento)
    const entradaClima = climasPorZona.find((item) => item?.zona?.id_zonas === zona.id_zonas);
    const clima = entradaClima?.clima;

    if (clima) {
      if (temMinima !== null && Number.isFinite(clima.temperatura_c) && clima.temperatura_c <= temMinima) {
        alertasCandidatas.push({
          id_zonas: idZona,
          tipo_amenaza: 'temperatura',
          valor_medido: clima.temperatura_c,
          nivel_riesgo: clasificarRiesgoTemperatura(clima.temperatura_c),
          meta: { nombre_zona: zona.nombre_zona, fuente: clima.fuente },
        });
      }

      if (vientoMaximo !== null && Number.isFinite(clima.viento_kmh) && clima.viento_kmh >= vientoMaximo) {
        alertasCandidatas.push({
          id_zonas: idZona,
          tipo_amenaza: 'tormenta',
          valor_medido: clima.viento_kmh,
          nivel_riesgo: clasificarRiesgoViento(clima.viento_kmh),
          meta: { nombre_zona: zona.nombre_zona, fuente: clima.fuente },
        });
      }
    }
  }

  return alertasCandidatas;
}

function claveAlerta(alerta) {
  const esSismo = alerta.tipo_amenaza === 'sismo' || alerta.tipo_amenaza === 'terremoto';
  // Sismos: misma zona + tipo + magnitud. Clima: misma zona + tipo (el valor cambia en cada consulta).
  return esSismo
    ? `${alerta.id_zonas}|${alerta.tipo_amenaza}|${Number(alerta.valor_medido)}`
    : `${alerta.id_zonas}|${alerta.tipo_amenaza}`;
}

/**
 * Quita las candidatas que ya existen (últimas 24 h) para no duplicar alertas
 * cada vez que se vuelve a consultar. `existentes` es lo que devuelve obtenerAlertas().
 */
export function filtrarAlertasNuevas(candidatas = [], existentes = []) {
  const desde = Date.now() - VENTANA_DEDUP_HORAS * 3600 * 1000;

  const clavesExistentes = new Set(
    existentes
      .filter((a) => {
        const t = Date.parse(a?.detectado_en);
        return Number.isFinite(t) && t >= desde;
      })
      .map(claveAlerta)
  );

  const vistas = new Set();

  return candidatas.filter((alerta) => {
    const clave = claveAlerta(alerta);
    if (clavesExistentes.has(clave) || vistas.has(clave)) return false;
    vistas.add(clave);
    return true;
  });
}
