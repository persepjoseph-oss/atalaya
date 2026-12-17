import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAlertas, getRol, getZonas, marcarRevisada, mensajeDeError } from '../services/alertasService';
import TablaAlertas from '../components/alertas/TablaAlertas';
import FormAlerta from '../components/alertas/FormAlerta';
import GraficosAlertas from '../components/alertas/GraficosAlertas';
import { descargarCSV, etiquetaNivel, ordenarNiveles, sinTildes, valoresDe } from '../components/alertas/helpers';
import '../components/alertas/alertas.css';

const REFRESCO_MS = 10000; // "tiempo real": consulta la BD cada 10 s
const POR_PAGINA = 20;
const VISTAS = [['todos', 'Todos'], ['pendiente', 'Pendientes'], ['revisada', 'Revisadas']];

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
  const [filtroTipo, setFiltroTipo] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [vista, setVista] = useState('todos');
  const [pagina, setPagina] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizado, setActualizado] = useState(null);
  const [atendiendo, setAtendiendo] = useState(null);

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

  const atender = async (id) => {
    setAtendiendo(id);
    try {
      await marcarRevisada(id);
      await cargar();
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setAtendiendo(null);
    }
  };

  const niveles = useMemo(() => ordenarNiveles(valoresDe(alertas, 'nivelRiesgo')), [alertas]);
  const tipos = useMemo(() => valoresDe(alertas, 'tipoAmenaza'), [alertas]);

  const filtradas = useMemo(() => {
    const q = sinTildes(busqueda);
    return alertas
      .filter((a) =>
        (!filtroNivel || a.nivelRiesgo === filtroNivel) &&
        (!filtroZona || String(a.zonaId) === filtroZona) &&
        (!filtroTipo || a.tipoAmenaza === filtroTipo) &&
        (vista === 'todos' || a.estado === vista) &&
        (!q || sinTildes(`${a.zonaNombre} ${a.tipoAmenaza} ${a.nivelRiesgo} ${a.estado}`).includes(q)))
      .sort((x, y) => tiempo(y) - tiempo(x));
  }, [alertas, filtroNivel, filtroZona, filtroTipo, busqueda, vista]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const visibles = filtradas.slice(paginaActual * POR_PAGINA, (paginaActual + 1) * POR_PAGINA);
  const hayFiltros = Boolean(filtroNivel || filtroZona || filtroTipo || busqueda || vista !== 'todos');

  const activas = alertas.filter((a) => a.estado === 'pendiente');
  const cuenta = (n) => activas.filter((a) => a.nivelRiesgo === n).length;
  const filtrar = (set) => (e) => { set(e.target.value); setPagina(0); };

  return (
    <main className="al-pagina">
      <div className="al-contenido">
        <header className="al-cabecera">
          <div>
            <h1>Monitoreo de alertas</h1>
            <p>{actualizado ? `Actualizado a las ${actualizado.toLocaleTimeString()} · se refresca automáticamente cada 10 s · live telemetry` : 'Conectando…'}</p>
          </div>
          <div className="al-cab-acciones">
            <div className="al-kpis">
              <span>Alertas activas: <b>{activas.length}</b></span>
              <span>Críticas: <b>{cuenta('critico')}</b></span>
              <span>Altas: <b>{cuenta('alto')}</b></span>
              <span>Revisadas: <b>{alertas.length - activas.length}</b></span>
            </div>
            <button type="button" className="al-btn" onClick={() => descargarCSV(filtradas)} disabled={filtradas.length === 0}>Exportar reporte</button>
            <button type="button" className="al-btn" onClick={cargar}>Forzar actualización</button>
          </div>
        </header>

        {error && <p className="al-errores" role="alert">{error}</p>}
        {rol !== null && !esOperador && (
          <p className="al-nota">Tu rol es Visitante: puedes consultar alertas y gráficos. Solo el Operador registra y atiende alertas.</p>
        )}

        <section className="al-bloque">
          <h2>Resumen de alertas</h2>
          <GraficosAlertas alertas={alertas} zonas={zonas} />
        </section>

        <section className="al-bloque">
          <div className="al-titulo-fila">
            <h2>Alertas detectadas</h2>
            <span className="al-suave">Mostrando {filtradas.length} de {alertas.length} alertas</span>
          </div>
          <div className="al-filtros">
            <label>Nivel de riesgo
              <select value={filtroNivel} onChange={filtrar(setFiltroNivel)}>
                <option value="">Todos</option>
                {niveles.map((n) => <option key={n} value={n}>{etiquetaNivel(n)}</option>)}
              </select>
            </label>
            <label>Zona
              <select value={filtroZona} onChange={filtrar(setFiltroZona)}>
                <option value="">Todas las zonas</option>
                {zonas.map((z) => <option key={z.id} value={String(z.id)}>{z.nombre}</option>)}
              </select>
            </label>
            <label>Tipo de amenaza
              <select value={filtroTipo} onChange={filtrar(setFiltroTipo)}>
                <option value="">Todas</option>
                {tipos.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="al-buscar">Buscar
              <input type="search" placeholder="Buscar alerta…" value={busqueda} onChange={filtrar(setBusqueda)} />
            </label>
            <div className="al-segmento" role="group" aria-label="Estado">
              {VISTAS.map(([k, t]) => (
                <button key={k} type="button" className={vista === k ? 'al-seg-on' : ''} onClick={() => { setVista(k); setPagina(0); }}>{t}</button>
              ))}
            </div>
          </div>

          {cargando ? <p className="al-vacio">Cargando alertas…</p> : (
            <TablaAlertas
              alertas={visibles}
              esOperador={esOperador}
              atendiendo={atendiendo}
              onAtender={atender}
              mensajeVacio={hayFiltros ? 'No hay alertas con estos filtros. Cambia los filtros o la búsqueda.' : 'Aún no hay alertas registradas.'}
            />
          )}

          {filtradas.length > POR_PAGINA && (
            <div className="al-pag">
              <button type="button" className="al-btn" onClick={() => setPagina(paginaActual - 1)} disabled={paginaActual === 0}>Anterior</button>
              <span>Página {paginaActual + 1} de {totalPaginas}</span>
              <button type="button" className="al-btn" onClick={() => setPagina(paginaActual + 1)} disabled={paginaActual >= totalPaginas - 1}>Siguiente</button>
            </div>
          )}
        </section>

        {esOperador && (
          <section className="al-bloque">
            <h2>Registrar nueva alerta</h2>
            <p className="al-suave">Ingreso manual de incidentes y anomalías detectadas en campo · Rol: Operador</p>
            <FormAlerta zonas={zonas} onCreada={cargar} />
            <p className="al-suave al-pie">La nueva alerta quedará registrada en el sistema y aparecerá en la tabla al actualizar.</p>
          </section>
        )}
      </div>
    </main>
  );
}
