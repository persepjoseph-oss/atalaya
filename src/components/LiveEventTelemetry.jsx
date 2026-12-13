function TarjetasLET({ hora, situacion, lugar, profundidad, magnitud, idLET }) {
  return (
    <div className="card" id={idLET}>
      <span>
        {hora} UTC • M{magnitud}
      </span>
      <span>{situacion}</span>
      <span>{lugar}</span>
      <span>Depth: {profundidad} km</span>
    </div>
  );
}

function LiveEventTelemetry() {
  return (
    <>
      <span>LIVE EVENT TELEMETRY</span>
      <TarjetasLET
        idLET="TarjetaLET1"
        hora="03:42:10"
        situacion="CRITICAL"
        magnitud="6.8"
        lugar="Kuril Trench Subduction Slip"
        profundidad="18.2"
      />
      <TarjetasLET
        idLET="TarjetaLET2"
        hora="03:36:45"
        situacion="MONITORED"
        magnitud="6.2"
        lugar="Mariana Ridge Magmatic Burst"
        profundidad="41.0"
      />
      <TarjetasLET
        idLET="TarjetaLET3"
        hora="03:21:05"
        situacion="STABILIZED"
        magnitud="4.8"
        lugar="San Andreas Fault Creep Node 12"
        profundidad="8.5"
      />
    </>
  );
}

export default LiveEventTelemetry;
