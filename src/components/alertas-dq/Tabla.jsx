import React from 'react';
import './diseño.css';

const COLOR_SEVERIDAD = {
  Crítica: 'tabla-severidad--critica',
  Alta: 'tabla-severidad--alta',
  Media: 'tabla-severidad--media',
  Baja: 'tabla-severidad--baja',
};

export default function TablaAlertas({ alertas }) {
  return (
    <div className="tabla-card">
      <h2 className="tabla-titulo">Alertas Detectadas</h2>
      <div className="tabla-contenedor">
        <table className="tabla-elemento">
          <thead>
            <tr className="tabla-cabecera">
              <th className="tabla-celda-encabezado">Estación / Epicentro</th>
              <th className="tabla-celda-encabezado">Lectura</th>
              <th className="tabla-celda-encabezado">Severidad</th>
              <th className="tabla-celda-encabezado">Estado</th>
            </tr>
          </thead>
          <tbody className="tabla-cuerpo">
            {alertas.length === 0 ? (
              <tr>
                <td colSpan="4" className="tabla-vacia">
                  No hay alertas para los filtros seleccionados.
                </td>
              </tr>
            ) : (
              alertas.map((alerta) => (
                <tr key={alerta.id} className="tabla-fila">
                  <td className="tabla-celda">
                    <div className="tabla-estacion">
                      {alerta.estacion_codigo}
                    </div>
                    <div className="tabla-epicentro">{alerta.epicentro}</div>
                    <div className="tabla-zona">{alerta.zona}</div>
                  </td>
                  <td className="tabla-celda tabla-celda--numerica">
                    <div className="tabla-magnitud">{alerta.magnitud_mw.toFixed(1)} Mw</div>
                    <div className="tabla-detalle">
                      {alerta.profundidad_km} km • {alerta.pga_g} g
                    </div>
                  </td>
                  <td className="tabla-celda">
                    <span className={`tabla-severidad ${COLOR_SEVERIDAD[alerta.severidad] || ''}`}>
                      {alerta.severidad}
                    </span>
                  </td>
                  <td className="tabla-celda tabla-estado">{alerta.estado}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}