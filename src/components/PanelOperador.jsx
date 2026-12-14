import { useState } from "react";
import { crearZona, obtenerSecurityLogs } from "../database/queries";

export default function PanelOperador({ rol }) {
  const [zona, setZona] = useState("");
  const [latitud, setLatitud] = useState("");
  const [longitud, setLongitud] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [logs, setLogs] = useState([]);

  async function registrarZona(e) {
    e.preventDefault();
    const res = await crearZona({
      nombre: zona, latitud, longitud,
      mag_minima: 4.5, tem_minima: 10, viento_maximo: 60,
    });
    setMensaje(res.ok ? "Zona registrada" : res.error);
    if (res.ok) {
      setZona("");
      setLatitud("");
      setLongitud("");
    }
  }

  async function verLogs() {
    const res = await obtenerSecurityLogs({ limite: 8 });
    if (res.ok) setLogs(res.data);
    else setMensaje(res.error);
  }

  return (
    <div className="my-4 p-3 border rounded text-center">
      <p>PANEL DE SEGURIDAD • Rol: {rol}</p>

      <form onSubmit={registrarZona}>
        <input className="form-control mb-2" placeholder="Nombre de la zona"
          value={zona} onChange={(e) => setZona(e.target.value)} />
        <input className="form-control mb-2" placeholder="Latitud (ej. -16.50)"
          value={latitud} onChange={(e) => setLatitud(e.target.value)} />
        <input className="form-control mb-2" placeholder="Longitud (ej. -68.15)"
          value={longitud} onChange={(e) => setLongitud(e.target.value)} />
        <button className="btn btn-primary mb-2" type="submit">Registrar zona</button>
      </form>
      {mensaje && <p>{mensaje}</p>}

      <button className="btn btn-outline-primary mb-2" onClick={verLogs}>
        Ver security_logs
      </button>
      {logs.map((l) => (
        <p key={l.id_security}>
          {l.rol_usuario} • {l.tipo_evento} • {l.detalle_bloqueo}
        </p>
      ))}
    </div>
  );
}