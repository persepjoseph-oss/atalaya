import React from 'react';
import { SEVERIDADES, ZONAS_MUNDIALES } from '../../data/datosMonitoreo';

export default function FiltrosMonitoreo({
  filtroSeveridad,
  setFiltroSeveridad,
  filtroZona,
  setFiltroZona,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs">
      <div>
        <label className="block text-slate-400 mb-1">Filtrar por Severidad</label>
        <select
          value={filtroSeveridad}
          onChange={(e) => setFiltroSeveridad(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
        >
          <option value="Todas">Todas las severidades</option>
          {SEVERIDADES.map((sev) => (
            <option key={sev} value={sev}>
              {sev}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-slate-400 mb-1">Filtrar por Zona Sísmica</label>
        <select
          value={filtroZona}
          onChange={(e) => setFiltroZona(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
        >
          <option value="Todas">Todas las zonas</option>
          {ZONAS_MUNDIALES.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}