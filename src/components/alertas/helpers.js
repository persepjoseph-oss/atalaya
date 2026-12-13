// Utilidades de presentación. No contienen datos de ejemplo: todo sale de la BD.
export const sinTildes = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Niveles de riesgo válidos. Deben coincidir con NIVELES_RIESGO_VALIDOS de src/database/queries.js.
export const NIVELES_RIESGO = ['bajo', 'medio', 'alto', 'critico'];

export const valoresDe = (lista, campo) => [...new Set(lista.map((a) => a[campo]).filter(Boolean))];

export const ordenarNiveles = (niveles) =>
  [...niveles].sort((x, y) => {
    const ix = NIVELES_RIESGO.indexOf(sinTildes(x));
    const iy = NIVELES_RIESGO.indexOf(sinTildes(y));
    return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy) || String(x).localeCompare(String(y));
  });

export const claseNivel = (s) => {
  const k = sinTildes(s);
  return NIVELES_RIESGO.includes(k) ? `al-sev-${k}` : 'al-sev-otro';
};

export const formatearFecha = (f) => {
  if (!f) return '—';
  const d = new Date(f);
  return Number.isNaN(d.getTime()) ? String(f) : d.toLocaleString();
};