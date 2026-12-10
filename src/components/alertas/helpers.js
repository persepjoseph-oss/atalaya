// Utilidades de presentación. No contienen datos de ejemplo: todo sale de la API.
export const sinTildes = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Solo para ordenar y colorear niveles conocidos. Cualquier otro valor que devuelva la API se muestra igual.
const ORDEN = ['baja', 'media', 'alta', 'critica'];

// Respaldo para el formulario cuando la API aún no tiene alertas.
// Reemplázalo por los valores que acepte src/security/validator.js.
export const NIVELES_POR_DEFECTO = ['baja', 'media', 'alta', 'critica'];
export const ESTADOS_POR_DEFECTO = ['activa', 'en revision', 'cerrada'];

export const valoresDe = (lista, campo) => [...new Set(lista.map((a) => a[campo]).filter(Boolean))];
export const unir = (a, b) => [...new Set([...a, ...b])];

export const ordenarNiveles = (niveles) =>
  [...niveles].sort((x, y) => {
    const ix = ORDEN.indexOf(sinTildes(x));
    const iy = ORDEN.indexOf(sinTildes(y));
    return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy) || String(x).localeCompare(String(y));
  });

export const claseSeveridad = (s) => {
  const k = sinTildes(s);
  return ORDEN.includes(k) ? `al-sev-${k}` : 'al-sev-otro';
};

export const formatearFecha = (f) => {
  if (!f) return '—';
  const d = new Date(f);
  return Number.isNaN(d.getTime()) ? String(f) : d.toLocaleString();
};