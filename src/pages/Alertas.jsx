import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAlertas, getRol, getZonas, mensajeDeError } from '../services/alertasService';
import TablaAlertas from '../components/alertas/TablaAlertas';
import FormAlerta from '../components/alertas/FormAlerta';
import GraficosAlertas from '../components/alertas/GraficosAlertas';
import { ordenarNiveles, sinTildes, valoresDe } from '../components/alertas/helpers';
import '../components/alertas/alertas.css';

const REFRESCO_MS = 10000; // "tiempo real": consulta la BD cada 10 s
const POR_PAGINA = 20;

const tiempo = (a) => {
  const t = new Date(a.fecha).getTime();
  return Number.isNaN(t) ? 0 : t;
};

export default function Alertas() {
  const [rol, setRol] = useState(null);
  const esOperador = sinTildes(rol) === 'operador';

  const [alertas, setAlertas] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [filtroNivel, setFiltroNivel] = useState('');
  const [filtroZona, setFiltroZona] = useState('');
  const [pagina, setPagina] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizado, setActualizado] = useState(null);

  useEffect(() => {
    getRol().then(setRol).catch(() => setRol('Visitante'));
  }, []);

  const cargar = useCallback(async () => {
    try {
      const [z, a] = await Promise.all([getZonas(), getAlertas()]);
      setZonas(z);
      setAlertas(a);
      setError('');
      setActualizado(new Date());
    } catch (err) {
      setError(`No se pudieron cargar las alertas. ${mensajeDeError(err)} Se reintentará automáticamente.`);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
  const inicio = setTimeout(cargar, 0);
  const id = setInterval(cargar, REFRESCO_MS);
  return () => {
    clearTimeout(inicio);
    clearInterval(id);
  };
}, [cargar]);

  const nivelesVistos = useMemo(() => ordenarNiveles(valoresDe(alertas, 'nivelRiesgo')), [alertas]);

  const filtradas = useMemo(
    () =>
      alertas
        .filter((a) => (!filtroNivel || a.nivelRiesgo === filtroNivel) && (!filtroZona || String(a.zonaId) === filtroZona))
        .sort((x, y) => tiempo(y) - tiempo(x)),
    [alertas, filtroNivel, filtroZona],
  );

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const visibles = filtradas.slice(paginaActual * POR_PAGINA, (paginaActual + 1) * POR_PAGINA);
  const hayFiltros = Boolean(filtroNivel || filtroZona);

  return (
    <main className="al-pagina">
      <div className="al-contenido">
        <header className="al-cabecera">
          <h1>Monitoreo de alertas</h1>
          <p>
            {actualizado
              ? `Actualizado a las ${actualizado.toLocaleTimeString()} · se refresca cada 10 s`
              : 'Conectando…'}
          </p>
        </header>

        {error && <p className="al-errores" role="alert">{error}</p>}
        {rol !== null && !esOperador && (
          <p className="al-nota">Tu rol es Visitante: puedes consultar alertas y gráficos. Solo el Operador registra alertas nuevas.</p>
        )}

        <section className="al-bloque">
          <h2>Resumen</h2>
          <GraficosAlertas alertas={alertas} />
        </section>

        <section className="al-bloque">
          <h2>Alertas detectadas</h2>
          <div className="al-filtros">
            <label>Nivel de riesgo
              <select value={filtroNivel} onChange={(e) => { setFiltroNivel(e.target.value); setPagina(0); }}>
                <option value="">Todos</option>
                {nivelesVistos.map((n) => <option key={n}>{n}</option>)}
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
                  ? 'No hay alertas con estos filtros. Cambia el nivel de riesgo o la zona.'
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
            <FormAlerta zonas={zonas} onCreada={cargar} />
          </section>
        )}
      </div>
    </main>
  );
}
