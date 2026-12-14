import { useState } from "react";
import { supabase } from "../database/supaBaseClient";
import { crearZona, obtenerSecurityLogs } from "../database/queries";

export default function PanelOperador({ rol, onSalir }) {
  const [zona, setZona] = useState("Lima");
  const [mensaje, setMensaje] = useState("");
  const [logs, setLogs] = useState([]);

  async function salir() {
    await supabase.auth.signOut();
    onSalir();
  }

  async function registrarZona() {
    const res = await crearZona({
      nombre: zona, latitud: -12.05, longitud: -77.04,
      mag_minima: 4.5, tem_minima: 10, viento_maximo: 60,
    });
    setMensaje(res.ok ? "Zona registrada" : res.error);
  }

  async function verLogs() {
    const res = await obtenerSecurityLogs({ limite: 8 });
    if (res.ok) setLogs(res.data);
    else setMensaje(res.error);
  }

  return (
    <div className="my-4 p-3 border rounded text-center">
      <p>PANEL DE SEGURIDAD • Rol: {rol}</p>
      <input className="form-control my-2" placeholder="Nombre de la zona"
        value={zona} onChange={(e) => setZona(e.target.value)} />
      <button className="btn btn-primary mb-2" onClick={registrarZona}>Registrar zona</button>
      {mensaje && <p>{mensaje}</p>}

      {rol === "Operador" && (
        <div>
          <button className="btn btn-outline-primary mb-2" onClick={verLogs}>
            Ver security_logs
          </button>
          {logs.map((l) => (
            <p key={l.id_security}>
              {l.rol_usuario} • {l.tipo_evento} • {l.detalle_bloqueo}
            </p>
          ))}
        </div>
      )}

      <button className="btn btn-link" onClick={salir}>Salir</button>
    </div>
  );
}