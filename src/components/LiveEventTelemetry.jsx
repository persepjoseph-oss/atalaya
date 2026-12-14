function TarjetasLET({ hora, situacion, lugar, profundidad, magnitud, idLET }) {
  return (
    <div className="card" id={idLET}>
      <span>
        {hora} UTC • M{magnitud}
      </span>
      <span>{situacion}</span>
      <span>{lugar}</span>
      <span>Depth: {profundidad ?? "N/D"} km</span>
    </div>
  );
}

function LiveEventTelemetry({ sismos }) {
  return (
    <>
      <span>LIVE EVENT TELEMETRY</span>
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