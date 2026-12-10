import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext'; // Integrante 1: debe exponer { rol }
import { getAlertas, getZonas } from '../services/alertasService';
import TablaAlertas from '../components/alertas/TablaAlertas';
import FormAlerta from '../components/alertas/FormAlerta';
import GraficosAlertas from '../components/alertas/GraficosAlertas';
import {
  ESTADOS_POR_DEFECTO, NIVELES_POR_DEFECTO, ordenarNiveles, sinTildes, unir, valoresDe,
} from '../components/alertas/helpers';
import '../components/alertas/alertas.css';

const REFRESCO_MS = 10000; // "tiempo real": consulta la API cada 10 s
const POR_PAGINA = 20;

const claveZona = (a) => String(a.zonaId ?? a.zonaNombre);
const tiempo = (a) => {
  const t = new Date(a.fecha).getTime();
  return Number.isNaN(t) ? 0 : t;
};

export default function Alertas() {
  const { rol } = useAuth();
  const esOperador = sinTildes(rol) === 'operador';

  const [alertas, setAlertas] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [filtroSev, setFiltroSev] = useState('');
  const [filtroZona, setFiltroZona] = useState('');
  const [pagina, setPagina] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizado, setActualizado] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const z = await getZonas();
      const a = await getAlertas(z);
      setZonas(z);
      setAlertas(a);
      setError('');
      setActualizado(new Date());
    } catch (err) {
      const st = err?.response?.status;
      if (st === 401) setError('Tu sesión venció. Inicia sesión de nuevo.');
      else if (st === 403) setError('Tu rol no tiene permiso para ver las alertas.');
      else setError('No se pudieron cargar las alertas. Reintentando automáticamente.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
    const id = setInterval(cargar, REFRESCO_MS);
    return () => clearInterval(id);
  }, [cargar]);

  const nivelesVistos = useMemo(() => ordenarNiveles(valoresDe(alertas, 'severidad')), [alertas]);
  const nivelesForm = useMemo(() => ordenarNiveles(unir(valoresDe(alertas, 'severidad'), NIVELES_POR_DEFECTO)), [alertas]);
  const estadosForm = useMemo(() => unir(valoresDe(alertas, 'estado'), ESTADOS_POR_DEFECTO), [alertas]);

  const filtradas = useMemo(
    () =>
      alertas
        .filter((a) => (!filtroSev || a.severidad === filtroSev) && (!filtroZona || claveZona(a) === filtroZona))
        .sort((x, y) => tiempo(y) - tiempo(x)),
    [alertas, filtroSev, filtroZona],
  );

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const visibles = filtradas.slice(paginaActual * POR_PAGINA, (paginaActual + 1) * POR_PAGINA);
  const hayFiltros = Boolean(filtroSev || filtroZona);

  return (
    <main className="al-pagina">
      <div className="al-contenido">
        <header className="al-cabecera">
          <h1>Monitoreo de alertas sísmicas</h1>
          <p>
            {actualizado
              ? `Actualizado a las ${actualizado.toLocaleTimeString()} · se refresca cada 10 s`
              : 'Conectando…'}
          </p>
        </header>

        {error && <p className="al-errores" role="alert">{error}</p>}
        {!esOperador && (
          <p className="al-nota">Tu rol es Visitante: puedes consultar alertas y gráficos. Solo el Operador registra alertas nuevas.</p>
        )}

        <section className="al-bloque">
          <h2>Resumen</h2>
          <GraficosAlertas alertas={alertas} />
        </section>

        <section className="al-bloque">
          <h2>Alertas detectadas</h2>
          <div className="al-filtros">
            <label>Severidad
              <select value={filtroSev} onChange={(e) => { setFiltroSev(e.target.value); setPagina(0); }}>
                <option value="">Todas</option>
                {nivelesVistos.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Zona
              <select value={filtroZona} onChange={(e) => { setFiltroZona(e.target.value); setPagina(0); }}>
                <option value="">Todas</option>
                {zonas.map((z) => <option key={z.id} value={String(z.id)}>{z.nombre}</option>)}
              </select>
            </label>
            <span>{filtradas.length} de {alertas.length} alertas</span>
          </div>

          {cargando ? (
            <p className="al-vacio">Cargando alertas…</p>
          ) : (
            <TablaAlertas
              alertas={visibles}
              mensajeVacio={
                hayFiltros
                  ? 'No hay alertas con estos filtros. Cambia la severidad o la zona.'
                  : 'Aún no hay alertas registradas.'
              }
            />
          )}

          {filtradas.length > POR_PAGINA && (
            <div className="al-pag">
              <button type="button" onClick={() => setPagina(paginaActual - 1)} disabled={paginaActual === 0}>Anterior</button>
              <span>Página {paginaActual + 1} de {totalPaginas}</span>
              <button type="button" onClick={() => setPagina(paginaActual + 1)} disabled={paginaActual >= totalPaginas - 1}>Siguiente</button>
            </div>
          )}
        </section>

        {esOperador && (
          <section className="al-bloque">
            <h2>Registrar nueva alerta</h2>
            <FormAlerta zonas={zonas} niveles={nivelesForm} estados={estadosForm} onCreada={cargar} />
          </section>
        )}
      </div>
    </main>
  );
}
