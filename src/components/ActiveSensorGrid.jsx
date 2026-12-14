function Interruptor({ id, texto, activo = false, onChange }) {
  return (
    <div className="form-check form-switch">
      <input
        className="form-check-input"
        type="checkbox"
        role="switch"
        id={id}
        checked={activo}
        onChange={onChange}
        disabled={!onChange}
        readOnly={!onChange}
      />
      <label className="form-check-label" htmlFor={id}>
        {texto}
      </label>
    </div>
  );
}

function ActiveSensorGrid({ capas, onCambiar }) {
  return (
    <>
      <span>ACTIVE SENSOR LAYERS</span>
      <Interruptor
        id="seismicSensorGrid"
        texto="Seismic Sensor Grid"
        activo={capas.sismos}
        onChange={() => onCambiar("sismos")}
      />
      <Interruptor id="geothermalFlow" texto="Geothermal Flow (próximamente)" />
      <Interruptor
        id="tectonicFaultLines"
        texto="Tectonic Fault Lines"
        activo={capas.fallas}
        onChange={() => onCambiar("fallas")}
      />
      <Interruptor id="plateVectors" texto="Plate Vectors (próximamente)" />
      <Interruptor id="thermalAnomalyHeatmap" texto="Thermal Heatmap (próximamente)" />
    </>
  );
}

export default ActiveSensorGrid;