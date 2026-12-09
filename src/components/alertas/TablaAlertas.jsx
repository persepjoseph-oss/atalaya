export default function TablaAlertas({ alertas }) {
  if (alertas.length === 0) {
    return <p className="al-vacio">No hay alertas con estos filtros. Cambia la severidad o la zona.</p>;
  }
  return (
    <div className="al-scroll">
      <table className="al-tabla">
        <thead>
          <tr>
            <th>Fecha</th><th>Zona</th><th>Magnitud</th><th>Profundidad</th><th>Severidad</th><th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {alertas.map((a) => (
            <tr key={a.id}>
              <td>{a.fecha ? new Date(a.fecha).toLocaleString('es-PE') : '—'}</td>
              <td>{a.zonaNombre}</td>
              <td className="al-num">{a.magnitud ?? '—'}</td>
              <td className="al-num">{a.profundidad != null ? `${a.profundidad} km` : '—'}</td>
              <td><span className={`al-sev al-sev-${a.severidad}`}>{a.severidad}</span></td>
              <td>{a.estado}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
