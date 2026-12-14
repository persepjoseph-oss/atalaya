import { useState } from "react";
import { supabase } from "../database/supaBaseClient";
import { obtenerRolSesionActual } from "../database/queries";

const estilos = `
.ini { position: fixed; inset: 0; z-index: 2000; overflow: auto; display: grid;
  place-items: center; padding: 16px; text-align: left; color: #f4f4f5;
  background: radial-gradient(circle at 50% 0%, #172554 0%, #0b0f19 45%, #09090b 100%); }
.ini-card { width: 100%; max-width: 400px; padding: 32px; border-radius: 16px;
  background: rgba(24,24,27,.9); border: 1px solid #27272a;
  box-shadow: 0 20px 60px rgba(0,0,0,.5); }
.ini-logo { display: block; margin: 0 auto 12px; }
.ini h1 { text-align: center; font-size: 1.6rem; letter-spacing: .3em; margin: 0; color: #fff; }
.ini-sub { text-align: center; color: #a1a1aa; font-size: .9rem; margin: 8px 0 28px; }
.ini-rol { width: 100%; display: block; text-align: left; padding: 14px 16px; margin-bottom: 12px;
  border-radius: 10px; border: 1px solid #3f3f46; background: #18181b; color: #f4f4f5; }
.ini-rol:hover, .ini-rol:focus-visible { border-color: #3b82f6; background: #172033; }
.ini-rol small { display: block; color: #a1a1aa; }
.ini label { display: block; font-size: .85rem; margin-bottom: 4px; color: #d4d4d8; }
.ini input.campo { width: 100%; padding: 10px 12px; margin-bottom: 16px; border-radius: 8px;
  border: 1px solid #3f3f46; background: #09090b; color: #fff; }
.ini input.campo:focus { outline: 2px solid #3b82f6; }
.ini-ver { display: flex !important; gap: 8px; align-items: center; }
.ini-error { color: #fca5a5; font-size: .9rem; margin: 12px 0 0; text-align: center; }
.ini-pie { text-align: center; color: #71717a; font-size: .75rem; margin: 24px 0 0; }
`;

export default function Inicio({ onEntrar }) {
  const [esOperador, setEsOperador] = useState(false);
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function entrarVisitante() {
    await supabase.auth.signOut();
    onEntrar("Visitante");
  }

  async function entrarOperador(e) {
    e.preventDefault();
    setMensaje("");
    setCargando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: clave });
    setClave("");

    if (error) {
      setCargando(false);
      return setMensaje("Usuario o contraseña incorrectos");
    }
    if ((await obtenerRolSesionActual()) !== "Operador") {
      await supabase.auth.signOut();
      setCargando(false);
      return setMensaje("Esta cuenta no tiene rol Operador");
    }
    onEntrar("Operador");
  }

  return (
    <div className="ini">
      <style>{estilos}</style>
      <div className="ini-card">
        <svg className="ini-logo" width="52" height="52" viewBox="0 0 52 52" fill="none"
          stroke="#3b82f6" strokeWidth="2.5" aria-hidden="true">
          <circle cx="26" cy="26" r="23" />
          <path d="M5 27h11l4-10 7 20 5-14 3 4h12" />
        </svg>
        <h1>ATALAYA</h1>
        <p className="ini-sub">Monitoreo ambiental y alertas tempranas</p>

        {!esOperador ? (
          <>
            <button className="ini-rol" type="button" onClick={entrarVisitante}>
              <strong>Visitante</strong>
              <small>Consulta sismos y alertas sin cuenta</small>
            </button>
            <button className="ini-rol" type="button" onClick={() => setEsOperador(true)}>
              <strong>Operador</strong>
              <small>Acceso con usuario y contraseña</small>
            </button>
          </>
        ) : (
          <form onSubmit={entrarOperador}>
            <label htmlFor="correo">Usuario (correo)</label>
            <input id="correo" className="campo" type="email" autoComplete="username"
              value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />

            <label htmlFor="clave">Contraseña</label>
            <input id="clave" className="campo" type={verClave ? "text" : "password"}
              autoComplete="current-password"
              value={clave} onChange={(e) => setClave(e.target.value)} required />

            <label className="ini-ver">
              <input type="checkbox" checked={verClave} onChange={() => setVerClave(!verClave)} />
              Mostrar contraseña
            </label>

            <button className="btn btn-primary w-100 mt-2" type="submit" disabled={cargando}>
              {cargando ? "Verificando..." : "Ingresar"}
            </button>
            <button className="btn btn-link w-100" type="button"
              onClick={() => { setEsOperador(false); setMensaje(""); }}>
              Volver
            </button>
            {mensaje && <p className="ini-error" role="alert">{mensaje}</p>}
          </form>
        )}

        <p className="ini-pie">Datos sísmicos: USGS</p>
      </div>
    </div>
  );
}