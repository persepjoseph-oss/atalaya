function ActiveSensorGrid() {
  return (
    <>
      <span>ACTIVE SENSOR LAYERS</span>
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id="seismicSensorGrid"
          checked
        />
        <label className="form-check-label" htmlFor="seismicSensorGrid">
          Seismic Sensor Grid
        </label>
      </div>
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id="geothermalFlow"
          checked
        />
        <label className="form-check-label" htmlFor="geothermalFlow">
          Geothermal Flow
        </label>
      </div>
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id="tectonicFaultLines"
          checked
        />
        <label className="form-check-label" htmlFor="tectonicFaultLines">
          Tectonic Fault Lines
        </label>
      </div>
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id="plateVectors"
          checked
        />
        <label className="form-check-label" htmlFor="plateVectors">
          Plate Vectors
        </label>
      </div>
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id="thermalAnomalyHeatmap"
        />
        <label className="form-check-label" htmlFor="thermalAnomalyHeatmap">
          Thermal Anomaly Heatmap
        </label>
      </div>
    </>
  );
}

export default ActiveSensorGrid;
