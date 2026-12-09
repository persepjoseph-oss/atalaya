import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext'; // Integrante 1: debe exponer { rol }
import { getAlertas, getZonas } from '../services/alertasService';
import TablaAlertas from '../components/alertas/TablaAlertas';
import FormAlerta, { SEVERIDADES } from '../components/alertas/FormAlerta';
import GraficosAlertas from '../components/alertas/GraficosAlertas';
import '../components/alertas/alertas.css';

const REFRESCO_MS = 10000; // "tiempo real": consulta la API cada 10 s

export default function Alertas() {
  const { rol } = useAuth();
  const [alertas, setAlertas] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [filtroSev, setFiltroSev] = useState('');
  const [filtroZona, setFiltroZona] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizado, setActualizado] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const [a, z] = await Promise.all([getAlertas(), getZonas()]);
      setAlertas(a);
      setZonas(z);
      setError('');
      setActualizado(new Date());
    } catch {
      setError('No se pudieron cargar las alertas. Reintentando automáticamente.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
    const id = setInterval(cargar, REFRESCO_MS);
    return () => clearInterval(id);
  }, [cargar]);

  // Normaliza el nombre de la zona sin importar si la API manda zona, zona_nombre o zona_id.
  const normalizadas = useMemo(() => alertas.map((a) => ({
    ...a,
    zonaNombre: a.zona_nombre ?? a.zona ?? zonas.find((z) => z.id === a.zona_id)?.nombre ?? 'Sin zona',
  })), [alertas, zonas]);

  const filtradas = normalizadas.filter((a) =>
    (!filtroSev || a.severidad === filtroSev) && (!filtroZona || a.zonaNombre === filtroZona));

  return (
    <main className="al-pagina">
      <header className="al-cabecera">
        <h1>Monitoreo de alertas sísmicas</h1>
        <p>{actualizado ? `Actualizado a las ${actualizado.toLocaleTimeString('es-PE')} · se refresca cada 10 s` : 'Conectando…'}</p>
      </header>

      {error && <p className="al-errores" role="alert">{error}</p>}

      <section className="al-bloque">
        <h2>Resumen</h2>
        <GraficosAlertas alertas={normalizadas} />
      </section>

      <section className="al-bloque">
        <h2>Alertas detectadas</h2>
        <div className="al-filtros">
          <label>Severidad
            <select value={filtroSev} onChange={(e) => setFiltroSev(e.target.value)}>
              <option value="">Todas</option>
              {SEVERIDADES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Zona
            <select value={filtroZona} onChange={(e) => setFiltroZona(e.target.value)}>
              <option value="">Todas</option>
              {zonas.map((z) => <option key={z.id}>{z.nombre}</option>)}
            </select>
          </label>
          <span>{filtradas.length} de {normalizadas.length} alertas</span>
        </div>
        {cargando ? <p className="al-vacio">Cargando alertas…</p> : <TablaAlertas alertas={filtradas} />}
      </section>

      {rol === 'operador' && (
        <section className="al-bloque">
          <h2>Registrar nueva alerta</h2>
          <FormAlerta zonas={zonas} onCreada={cargar} />
        </section>
      )}
    </main>
  );
}
