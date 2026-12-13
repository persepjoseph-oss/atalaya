function HistoricalEventLogTelemetryMatrix() {
  return (
    <>
      <span>HISTORICAL EVENT LOG & TELEMETRY MATRIX</span>
      <table>
        <thead>
          <tr>
            <th>DATE/TIME (UTC)</th>
            <th>CLASSIFICATION</th>
            <th>MAGNITUDE</th>
            <th>△ TEMP</th>
            <th>ZONE NODE</th>
            <th>RESPONSE PROTOCOL</th>
          </tr>
        </thead>
        <tr>
          <th>03:42:10 UTC</th>
          <th>Megathrust Earthquake</th>
          <th>M 6.8</th>
          <th>+4.8°C</th>
          <th>KUR-04</th>
          <th>Tsunami Buffer Alert</th>
        </tr>
        <tr>
          <th>03:36:45 UTC</th>
          <th>Magmatic Hydro-Fracture</th>
          <th>M 6.2</th>
          <th>+2.5°C</th>
          <th>MAR-11</th>
          <th>Rerouted Geo-Load</th>
        </tr>
      </table>
    </>
  );
}

export default HistoricalEventLogTelemetryMatrix;
