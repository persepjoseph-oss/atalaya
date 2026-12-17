import { claseNivel, etiquetaNivel, formatearFecha, formatearValor } from './helpers';

const mapa = (a) => `https://www.openstreetmap.org/?mlat=${a.latitud}&mlon=${a.longitud}#map=8/${a.latitud}/${a.longitud}`;

export default function TablaAlertas({ alertas, mensajeVacio, esOperador, atendiendo, onAtender }) {
  if (alertas.length === 0) return <p className="al-vacio">{mensajeVacio}</p>;
  return (
    <div className="al-scroll">
      <table className="al-tabla">
        <thead>
          <tr>
            <th scope="col">Fecha / hora</th><th scope="col">Zona / coordenadas</th><th scope="col">Tipo de amenaza</th>
            <th scope="col">Valor medido</th><th scope="col">Nivel de riesgo</th><th scope="col">Estado</th><th scope="col">Acción</th>
          </tr>
        </thead>
        <tbody>
          {alertas.map((a) => (
            <tr key={a.id}>
              <td>{formatearFecha(a.fecha)}</td>
              <td>{a.zonaNombre}{a.coordenadas && <small className="al-sub">({a.coordenadas})</small>}</td>
              <td>{a.tipoAmenaza}</td>
              <td className="al-num">{formatearValor(a.tipoAmenaza, a.valorMedido)}</td>
              <td><span className={`al-sev ${claseNivel(a.nivelRiesgo)}`}>{etiquetaNivel(a.nivelRiesgo)}</span></td>
              <td><span className={`al-est al-est-${a.estado}`}>{a.estado}</span></td>
              <td className="al-acciones">
                {esOperador && a.estado === 'pendiente' && (
                  <button type="button" className="al-btn" disabled={atendiendo === a.id} onClick={() => onAtender(a.id)}>
                    {atendiendo === a.id ? 'Atendiendo…' : 'Atender'}
                  </button>
                )}
                {a.latitud != null && a.longitud != null && (
                  <a className="al-btn" href={mapa(a)} target="_blank" rel="noreferrer">Ver mapa</a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
