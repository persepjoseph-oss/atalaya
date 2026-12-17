const normalizar = (t) =>
  String(t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// Forma de onda decorativa: su amplitud crece con la magnitud real del sismo.
const PATRON = [0, 0.15, -0.2, 0.35, -0.6, 1, -0.85, 0.5, -0.3, 0.15, -0.05, 0.05, 0, 0];

function Onda({ magnitud }) {
  const m = Math.min(Math.max(Number(magnitud) || 0, 0), 9);
  const amplitud = 4 + (m / 9) * 14;
  const paso = 60 / (PATRON.length - 1);
  const puntos = PATRON.map(
    (v, i) => `${(i * paso).toFixed(1)},${(20 - v * amplitud).toFixed(1)}`
  ).join(" ");
  return (
    <svg className="at-onda" viewBox="0 0 60 40" aria-hidden="true">
      <polyline points={puntos} />
    </svg>
  );
}

function TarjetasLET({ hora, situacion, lugar, profundidad, magnitud, idLET }) {
  return (
    <div className={`at-evento at-riesgo-${normalizar(situacion)}`} id={idLET}>
      <div className="at-evento-cab">
        <span className="at-chip-riesgo">
          ALERTA M {magnitud} • {situacion}
        </span>
        <Onda magnitud={magnitud} />
      </div>
      <span className="at-evento-meta">
        {hora} UTC • Profundidad: {profundidad ?? "N/D"} km
      </span>
      <span className="at-evento-lugar">{lugar}</span>
    </div>
  );
}

function LiveEventTelemetry({ sismos }) {
  return (
    <>
      <h2 className="at-titulo">Live Event Telemetry</h2>
      {sismos.slice(0, 3).map((s, i) => (
        <TarjetasLET
          key={s.idExterno}
          idLET={`TarjetaLET${i + 1}`}
          hora={s.ocurrido_en.slice(11, 19)}
          situacion={s.nivel_riesgo.toUpperCase()}
          magnitud={s.valor_medido}
          lugar={s.lugar}
          profundidad={s.profundidad_km}
        />
      ))}
    </>
  );
}

export default LiveEventTelemetry;
