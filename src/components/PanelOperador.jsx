import { useState } from "react";
import { crearZona, obtenerSecurityLogs } from "../database/queries";

// Marca en rojo los eventos que parecen un bloqueo o rechazo; el resto va en verde.
const PATRON_BLOQUEO =
  /deneg|bloque|rechaz|prohib|no autoriz|inval|fall|error|xss|sql|inyec/i;

function esBloqueo(log) {
  return PATRON_BLOQUEO.test(`${log.tipo_evento ?? ""} ${log.detalle_bloqueo ?? ""}`);
}

// El nombre de la columna de fecha puede variar; se usa la primera que exista.
function fechaDe(log) {
  const valor = log.creado_en || log.fecha_evento || log.fecha;
  if (!valor) return "";
  const f = new Date(valor);
  return Number.isNaN(f.getTime())
    ? ""
    : f.toLocaleString("es-PE", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: false,
      });
}

export default function PanelOperador({ rol }) {
  const [zona, setZona] = useState("");
  const [latitud, setLatitud] = useState("");
  const [longitud, setLongitud] = useState("");
  const [mensaje, setMensaje] = useState(null); // { texto, ok }
  const [logs, setLogs] = useState([]);
  const [logsCargados, setLogsCargados] = useState(false);

  async function registrarZona(e) {
    e.preventDefault();
    const res = await crearZona({
      nombre: zona, latitud, longitud,
      mag_minima: 4.5, tem_minima: 10, viento_maximo: 60,
    });
    setMensaje({ texto: res.ok ? "Zona registrada" : res.error, ok: res.ok });
    if (res.ok) {
      setZona("");
      setLatitud("");
      setLongitud("");
    }
  }

  async function verLogs() {
    const res = await obtenerSecurityLogs({ limite: 8 });
    if (res.ok) {
      setLogs(res.data);
      setLogsCargados(true);
    } else {
      setMensaje({ texto: res.error, ok: false });
    }
  }

  const hayFechas = logs.some((l) => fechaDe(l));

  return (
    <div className="at-seguridad">
      <div className="at-seg-cabecera">
        <h2 className="at-titulo">Panel de seguridad</h2>
        <span className="at-etiqueta at-etiqueta-verde">Acceso autorizado • {rol}</span>
      </div>

      <div className="at-seg-pila">
        <form className="at-seg-caja" onSubmit={registrarZona}>
          <h3>Registrar nueva zona de monitoreo</h3>

          <div className="at-form-fila">
            <div className="at-campo">
              <label htmlFor="zona-nombre">Nombre de la zona</label>
              <input id="zona-nombre" className="form-control" autoComplete="off"
                placeholder="Ej. Zona Central - Perú"
                value={zona} onChange={(e) => setZona(e.target.value)} />
            </div>
            <div className="at-campo">
              <label htmlFor="zona-lat">Latitud</label>
              <input id="zona-lat" className="form-control" autoComplete="off" inputMode="decimal"
                placeholder="Ej. -16.50"
                value={latitud} onChange={(e) => setLatitud(e.target.value)} />
            </div>
            <div className="at-campo">
              <label htmlFor="zona-lng">Longitud</label>
              <input id="zona-lng" className="form-control" autoComplete="off" inputMode="decimal"
                placeholder="Ej. -68.15"
                value={longitud} onChange={(e) => setLongitud(e.target.value)} />
            </div>
            <button className="at-btn-principal" type="submit">
              <svg className="at-icono" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
              Registrar zona
            </button>
          </div>

          {mensaje && (
            <p className={"at-msg " + (mensaje.ok ? "at-msg-ok" : "at-msg-error")} role="status">
              {mensaje.texto}
            </p>
          )}
        </form>

        <div className="at-seg-caja">
          <div className="at-seg-cabecera">
            <h3>Registros de seguridad • security_logs</h3>
            <button className="at-btn-sec" type="button" onClick={verLogs}>
              {logsCargados ? "Actualizar logs" : "Ver security_logs"}
            </button>
          </div>

          {!logsCargados ? (
            <p className="at-logs-vacio">
              Presiona «Ver security_logs» para cargar los últimos registros.
            </p>
          ) : logs.length === 0 ? (
            <p className="at-logs-vacio">No hay registros de seguridad todavía.</p>
          ) : (
            <div className="at-logs-scroll">
              <table>
                <thead>
                  <tr>
                    {hayFechas && <th>Fecha / hora</th>}
                    <th>Usuario</th>
                    <th>Evento</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id_security}>
                      {hayFechas && <td className="at-nobr">{fechaDe(l)}</td>}
                      <td>{l.rol_usuario}</td>
                      <td>
                        <span className={"at-pill " + (esBloqueo(l) ? "at-riesgo-critico" : "at-riesgo-bajo")}>
                          {String(l.tipo_evento ?? "").toUpperCase()}
                        </span>
                      </td>
                      <td>{l.detalle_bloqueo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
