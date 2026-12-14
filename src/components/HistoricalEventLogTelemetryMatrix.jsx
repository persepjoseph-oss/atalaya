function HistoricalEventLogTelemetryMatrix({ sismos }) {
  return (
    <>
      <span>HISTORICAL EVENT LOG & TELEMETRY MATRIX</span>
      <table style={{ textAlign: "center" }}>
        <thead>
          <tr>
            <th>DATE/TIME (UTC)</th>
            <th>CLASSIFICATION</th>
            <th>MAGNITUDE</th>
            <th>DEPTH</th>
            <th>LOCATION</th>
            <th>RISK</th>
          </tr>
        </thead>
        <tbody>
          {sismos.slice(0, 8).map((s) => (
            <tr key={s.idExterno}>
              <td>{s.ocurrido_en.slice(0, 19).replace("T", " ")}</td>
              <td>{s.tipo_amenaza.toUpperCase()}</td>
              <td>M {s.valor_medido}</td>
              <td>{s.profundidad_km ?? "N/D"} km</td>
              <td>{s.lugar}</td>
              <td>{s.nivel_riesgo.toUpperCase()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export default HistoricalEventLogTelemetryMatrix;