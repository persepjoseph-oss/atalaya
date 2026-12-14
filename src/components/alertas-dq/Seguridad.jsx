import React, { useMemo, useState } from 'react';
import { ALERTAS_INICIALES } from '../../data/datosMonitoreo';
import FiltrosMonitoreo from './FiltrosMonitoreo';
import GraficosMonitoreo from './GraficosMonitoreo';
import Formulario from './Formulario';
import Tabla from './Tabla';

export function Seguridad() {
  const [alertas] = useState(ALERTAS_INICIALES);
  const [filtroSeveridad, setFiltroSeveridad] = useState('Todas');
  const [filtroZona, setFiltroZona] = useState('Todas');

  const alertasFiltradas = useMemo(() => {
    return alertas.filter((item) => {
      const matchSev = filtroSeveridad === 'Todas' || item.severidad === filtroSeveridad;
      const matchZona = filtroZona === 'Todas' || item.zona === filtroZona;
      return matchSev && matchZona;
    });
  }, [alertas, filtroSeveridad, filtroZona]);

  return (
    <div className="space-y-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div>
          <h1 className="text-xl font-bold text-white">Monitoreo de Alertas</h1>
        </div>
      </div>

      <FiltrosMonitoreo
        filtroSeveridad={filtroSeveridad}
        setFiltroSeveridad={setFiltroSeveridad}
        filtroZona={filtroZona}
        setFiltroZona={setFiltroZona}
      />

      <GraficosMonitoreo alertas={alertasFiltradas} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5">
          <Formulario />
        </div>
        <div className="xl:col-span-7">
          <Tabla alertas={alertasFiltradas} />
        </div>
      </div>
    </div>
  );
}

export default Seguridad;