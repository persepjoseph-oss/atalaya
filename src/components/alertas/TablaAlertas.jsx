import { claseSeveridad, formatearFecha } from './helpers';

export default function TablaAlertas({ alertas, mensajeVacio }) {
  if (alertas.length === 0) return <p className="al-vacio">{mensajeVacio}</p>;
  return (
    <div className="al-scroll">
      <table className="al-tabla">
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">Zona</th>
            <th scope="col">Magnitud</th>
            <th scope="col">Profundidad</th>
            <th scope="col">Severidad</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {alertas.map((a) => (
            <tr key={a.id}>
              <td>{formatearFecha(a.fecha)}</td>
              <td>
                {a.zonaNombre}
                {a.ubicacion && <small className="al-sub">{a.ubicacion}</small>}
              </td>
              <td className="al-num">{a.magnitud ?? '—'}</td>
              <td className="al-num">{a.profundidad != null ? `${a.profundidad} km` : '—'}</td>
              <td><span className={`al-sev ${claseSeveridad(a.severidad)}`}>{a.severidad}</span></td>
              <td>{a.estado}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
