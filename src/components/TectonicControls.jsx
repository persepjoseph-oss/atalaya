function TectonicControls() {
  return (
    <>
      <span>TECTONIC CONTROLS</span>
      <div id="controls">
        <button type="auto" class="btn btn-primary">
          AUTO
        </button>
        <button type="manual" class="btn btn-primary">
          MANUAL
        </button>
        <button type="safe" class="btn btn-primary">
          SAFE
        </button>
      </div>
      <div id="range">
        <label for="thermalThresholdTarget" class="form-label">
          Thermal Threshold Target
        </label>
        <input
          type="range"
          class="form-range"
          id="thermalThresholdTarget"
        ></input>
        <label for="deepVentDampening" class="form-label">
          Deep Vent Dampening
        </label>
        <input type="range" class="form-range" id="deepVentDampening"></input>
      </div>
    </>
  );
}

export default TectonicControls;
