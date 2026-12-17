// Utilidades de presentación. No contienen datos de ejemplo: todo sale de la BD.
export const sinTildes = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Debe coincidir con NIVELES_RIESGO_VALIDOS de src/database/queries.js.
export const NIVELES_RIESGO = ['bajo', 'medio', 'alto', 'critico'];
const ETIQUETA = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto', critico: 'Crítico' };
export const etiquetaNivel = (n) => ETIQUETA[sinTildes(n)] ?? String(n);
export const claseNivel = (n) => (NIVELES_RIESGO.includes(sinTildes(n)) ? `al-sev-${sinTildes(n)}` : 'al-sev-otro');

// Unidad según la amenaza (misma lógica de RANGOS_FISICOS del validador).
export const formatearValor = (tipo, v) => {
  if (v == null) return '—';
  const t = sinTildes(tipo);
  if (t === 'sismo' || t === 'terremoto') return `M ${v}`;
  if (t === 'temperatura') return `${v} °C`;
  if (t === 'tormenta' || t === 'huracan') return `${v} km/h`;
  return String(v);
};

export const valoresDe = (lista, campo) => [...new Set(lista.map((a) => a[campo]).filter(Boolean))];

export const ordenarNiveles = (niveles) =>
  [...niveles].sort((x, y) => {
    const ix = NIVELES_RIESGO.indexOf(sinTildes(x));
    const iy = NIVELES_RIESGO.indexOf(sinTildes(y));
    return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy) || String(x).localeCompare(String(y));
  });

export const formatearFecha = (f) => {
  if (!f) return '—';
  const d = new Date(f);
  return Number.isNaN(d.getTime()) ? String(f) : d.toLocaleString();
};

export const haceCuanto = (f) => {
  const m = Math.floor((Date.now() - new Date(f).getTime()) / 60000);
  if (Number.isNaN(m) || m < 0) return '—';
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.floor(m / 60)} h`;
  return `${Math.floor(m / 1440)} d`;
};

export const nivelPromedio = (alertas) => {
  const n = alertas.map((a) => NIVELES_RIESGO.indexOf(sinTildes(a.nivelRiesgo)) + 1).filter((x) => x > 0);
  if (!n.length) return null;
  return NIVELES_RIESGO[Math.min(3, Math.round(n.reduce((s, x) => s + x, 0) / n.length) - 1)];
};

export const descargarCSV = (alertas) => {
  const cab = ['fecha', 'zona', 'latitud', 'longitud', 'amenaza', 'valor_medido', 'nivel_riesgo', 'estado'];
  const filas = alertas.map((a) => [a.fecha, a.zonaNombre, a.latitud, a.longitud, a.tipoAmenaza, a.valorMedido, a.nivelRiesgo, a.estado]);
  const csv = [cab, ...filas].map((f) => f.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'alertas.csv';
  a.click();
  URL.revokeObjectURL(url);
};