import React, { useMemo } from 'react';
import { ESTADOS, ZONAS_MUNDIALES } from '../../data/datosMonitoreo';

const COLOR_ESTADO = {
  Activa: 'bg-red-500',
  'En Evaluación': 'bg-amber-500',
  Confirmada: 'bg-emerald-500',
  Descartada: 'bg-slate-500',
};

export default function GraficosAlertas({ alertas }) {
  const { porZona, porEstado, maxZona, maxEstado } = useMemo(() => {
    const zonas = ZONAS_MUNDIALES.map((zona) => ({
      zona,
      corta: zona.split(' - ')[1] || zona,
      total: alertas.filter((a) => a.zona === zona).length,
    }));

    const estados = ESTADOS.map((estado) => ({
      estado,
      total: alertas.filter((a) => a.estado === estado).length,
    }));

    return {
      porZona: zonas,
      porEstado: estados,
      maxZona: Math.max(...zonas.map((z) => z.total), 1),
      maxEstado: Math.max(...estados.map((e) => e.total), 1),
    };
  }, [alertas]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Alertas por Zona</h2>
        {porZona.map((item) => (
          <div key={item.zona} className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-300">
              <span className="truncate pr-2">{item.corta}</span>
              <span className="font-bold tabular-nums">{item.total}</span>
            </div>
            <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
              <div
                style={{ width: `${(item.total / maxZona) * 100}%` }}
                className="h-full bg-cyan-500 transition-all"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Alertas por Estado</h2>
        {porEstado.map((item) => (
          <div key={item.estado} className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>{item.estado}</span>
              <span className="font-bold tabular-nums">{item.total}</span>
            </div>
            <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
              <div
                style={{ width: `${(item.total / maxEstado) * 100}%` }}
                className={`h-full transition-all ${COLOR_ESTADO[item.estado]}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}