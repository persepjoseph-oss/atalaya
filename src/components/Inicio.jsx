import { useState } from "react";
import { supabase } from "../database/supaBaseClient";
import { obtenerRolSesionActual } from "../database/queries";

export default function Inicio({ onEntrar }) {
  const [esOperador, setEsOperador] = useState(false);
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [mensaje, setMensaje] = useState("");

  async function entrarVisitante() {
    await supabase.auth.signOut();
    onEntrar("Visitante");
  }

  async function entrarOperador(e) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password: clave });
    setClave("");

    if (error) return setMensaje("Usuario o contraseña incorrectos");

    if ((await obtenerRolSesionActual()) !== "Operador") {
      await supabase.auth.signOut();
      return setMensaje("Esta cuenta no tiene rol Operador");
    }
    onEntrar("Operador");
  }

  return (
    <div className="text-center mx-auto p-4"
      style={{ width: "100%", maxWidth: 380, marginTop: "20vh", gridColumn: "1 / -1" }}>
      <h2 className="mb-4">ATALAYA</h2>

      {!esOperador ? (
        <div className="d-grid gap-3">
          <button className="btn btn-primary" onClick={entrarVisitante}>
            Entrar como Visitante
          </button>
          <button className="btn btn-outline-primary" onClick={() => setEsOperador(true)}>
            Entrar como Operador
          </button>
        </div>
      ) : (
        <form className="d-grid gap-2" onSubmit={entrarOperador}>
          <input className="form-control" type="email" placeholder="Usuario (correo)"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="form-control" type="password" placeholder="Contraseña"
            value={clave} onChange={(e) => setClave(e.target.value)} required />
          <button className="btn btn-primary" type="submit">Ingresar</button>
          <button className="btn btn-link" type="button"
            onClick={() => { setEsOperador(false); setMensaje(""); }}>
            Volver
          </button>
          {mensaje && <p>{mensaje}</p>}
        </form>
      )}
    </div>
  );
}