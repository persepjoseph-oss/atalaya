import React, { useState } from 'react';
import { ESTADOS, SEVERIDADES, ZONAS_MUNDIALES } from '../../data/datosMonitoreo';
import './diseño.css';

export default function FormularioAlerta() {
  const [formData, setFormData] = useState({
    estacion_codigo: '',
    zona: ZONAS_MUNDIALES[0],
    magnitud_mw: '',
    profundidad_km: '',
    pga_g: '',
    severidad: SEVERIDADES[0],
    estado: ESTADOS[0],
    epicentro: '',
    observaciones: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    const val = name === 'estacion_codigo' ? value.toUpperCase() : value;
    setFormData((prev) => ({ ...prev, [name]: val }));
  };

  return (
    <div className="formulario-card">
      <h2 className="formulario-titulo">
        Registrar Alerta
      </h2>
      <p className="formulario-subtitulo">
        Ingresa los parámetros sísmicos detectados.
      </p>

      <div className="formulario-form">
        <div className="formulario-grid-2-responsive">
          <div>
            <label className="formulario-label">Estación</label>
            <input
              type="text"
              name="estacion_codigo"
              value={formData.estacion_codigo}
              onChange={handleChange}
              placeholder="GSN-JAP-03"
              className="formulario-input formulario-input--mono"
            />
          </div>

          <div>
            <label className="formulario-label">Zona</label>
            <select
              name="zona"
              value={formData.zona}
              onChange={handleChange}
              className="formulario-select"
            >
              {ZONAS_MUNDIALES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="formulario-grid-3">
          <div>
            <label className="formulario-label">Magnitud (Mw)</label>
            <input
              type="number"
              step="0.1"
              name="magnitud_mw"
              value={formData.magnitud_mw}
              onChange={handleChange}
              placeholder="5.4"
              className="formulario-input formulario-input--compacto"
            />
          </div>

          <div>
            <label className="formulario-label">Profundidad (km) </label>
            <input
              type="number"
              step="0.1"
              name="profundidad_km"
              value={formData.profundidad_km}
              onChange={handleChange}
              placeholder="24.0"
              className="formulario-input formulario-input--compacto"
            />
          </div>

          <div>
            <label className="formulario-label">PGA (g) </label>
            <input
              type="number"
              step="0.001"
              name="pga_g"
              value={formData.pga_g}
              onChange={handleChange}
              placeholder="0.145"
              className="formulario-input formulario-input--compacto"
            />
          </div>
        </div>

        <div className="formulario-grid-2">
          <div>
            <label className="formulario-label">Severidad</label>
            <select
              name="severidad"
              value={formData.severidad}
              onChange={handleChange}
              className="formulario-select"
            >
              {SEVERIDADES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="formulario-label">Estado</label>
            <select
              name="estado"
              value={formData.estado}
              onChange={handleChange}
              className="formulario-select"
            >
              {ESTADOS.map((est) => (
                <option key={est} value={est}>
                  {est}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="formulario-label">Epicentro</label>
          <input
            type="text"
            name="epicentro"
            value={formData.epicentro}
            onChange={handleChange}
            placeholder="Ej. 35 km al O de Valparaíso, Chile"
            className="formulario-input"
          />
        </div>

        <div>
          <label className="formulario-label">Observaciones</label>
          <input
            type="text"
            name="observaciones"
            value={formData.observaciones}
            onChange={handleChange}
            placeholder="Notas adicionales de monitoreo"
            className="formulario-input"
          />
        </div>

        <button type="button" className="formulario-boton">
          Registrar
        </button>
      </div>
    </div>
  );
}