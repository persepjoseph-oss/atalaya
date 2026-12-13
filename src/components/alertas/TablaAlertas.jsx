import { claseNivel, formatearFecha } from './helpers';

export default function TablaAlertas({ alertas, mensajeVacio }) {
  if (alertas.length === 0) return <p className="al-vacio">{mensajeVacio}</p>;
  return (
    <div className="al-scroll">
      <table className="al-tabla">
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">Zona</th>
            <th scope="col">Amenaza</th>
            <th scope="col">Valor medido</th>
            <th scope="col">Nivel de riesgo</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {alertas.map((a) => (
            <tr key={a.id}>
              <td>{formatearFecha(a.fecha)}</td>
              <td>
                {a.zonaNombre}
                {a.coordenadas && <small className="al-sub">{a.coordenadas}</small>}
              </td>
              <td>{a.tipoAmenaza}</td>
              <td className="al-num">{a.valorMedido ?? '—'}</td>
              <td><span className={`al-sev ${claseNivel(a.nivelRiesgo)}`}>{a.nivelRiesgo}</span></td>
              <td>{a.estado}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
