function TectonicControls({ modo, onModo }) {
  return (
    <>
      <span>TECTONIC CONTROLS</span>
      <div id="controls">
        {["AUTO", "MANUAL", "SAFE"].map((nombre) => (
          <button
            key={nombre}
            type="button"
            className={`btn ${modo === nombre ? "btn-primary" : "btn-outline-primary"}`}
            onClick={() => onModo(nombre)}
          >
            {nombre}
          </button>
        ))}
      </div>
      <div id="range">
        <label htmlFor="thermalThresholdTarget" className="form-label">
          Thermal Threshold (próximamente)
        </label>
        <input type="range" className="form-range" id="thermalThresholdTarget" disabled />
        <label htmlFor="deepVentDampening" className="form-label">
          Deep Vent Dampening (próximamente)
        </label>
        <input type="range" className="form-range" id="deepVentDampening" disabled />
      </div>
    </>
  );
}

export default TectonicControls;