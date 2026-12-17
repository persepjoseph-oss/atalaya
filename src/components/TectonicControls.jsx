const MODOS = [
  { valor: "AUTO", texto: "AUTO" },
  { valor: "MANUAL", texto: "MANUAL" },
  { valor: "SAFE", texto: "SEGURO" },
];

function TectonicControls({ modo, onModo }) {
  return (
    <>
      <h2 className="at-titulo">Controles tectónicos</h2>
      <div className="at-segmentado" role="group" aria-label="Modo de monitoreo">
        {MODOS.map((m) => (
          <button
            key={m.valor}
            type="button"
            className={"at-segmento" + (modo === m.valor ? " at-activo" : "")}
            aria-pressed={modo === m.valor}
            onClick={() => onModo(m.valor)}
          >
            {m.texto}
          </button>
        ))}
      </div>

      <div className="at-barra">
        <div className="at-barra-cab">
          <label htmlFor="thermalThresholdTarget">Thermal Threshold</label>
          <span className="at-etiqueta at-etiqueta-gris">Próximamente</span>
        </div>
        <input type="range" className="form-range" id="thermalThresholdTarget" disabled />
      </div>

      <div className="at-barra">
        <div className="at-barra-cab">
          <label htmlFor="deepVentDampening">Deep Vent Dampening</label>
          <span className="at-etiqueta at-etiqueta-gris">Próximamente</span>
        </div>
        <input type="range" className="form-range" id="deepVentDampening" disabled />
      </div>
    </>
  );
}

export default TectonicControls;
