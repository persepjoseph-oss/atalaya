import { useState } from "react";
import { supabase } from "../database/supaBaseClient";
import { obtenerRolSesionActual } from "../database/queries";

const estilos = `
.ini {
  position: fixed;
  inset: 0;
  z-index: 2000;
  overflow: auto;
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  min-height: 100vh;
  text-align: left;
  color: #f1f5f9;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: #090e17;
}

/* Panel izquierdo: contexto del sistema */
.ini::before {
  content: "";
  grid-column: 1;
  grid-row: 1;
  background:
    radial-gradient(circle at 25% 25%, rgba(37, 99, 235, 0.22), transparent 55%),
    radial-gradient(circle at 75% 75%, rgba(14, 165, 233, 0.12), transparent 50%),
    linear-gradient(rgba(148, 163, 184, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 163, 184, 0.05) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 40px 40px, 40px 40px;
  border-right: 1px solid #1e293b;
}

/* Tarjeta / columna derecha */
.ini-card {
  grid-column: 2;
  grid-row: 1;
  width: 100%;
  max-width: none;
  min-height: 100vh;
  padding: 48px 56px;
  border-radius: 0;
  background: #0d1422;
  border: none;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.ini-logo {
  display: inline-flex;
  margin: 0 0 20px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(37, 99, 235, 0.12);
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.ini h1 {
  text-align: left;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  margin: 0;
  color: #ffffff;
}

.ini-sub {
  text-align: left;
  color: #94a3b8;
  font-size: 0.95rem;
  line-height: 1.5;
  margin: 8px 0 32px;
}

/* Opciones de rol */
.ini-rol {
  width: 100%;
  max-width: 440px;
  display: block;
  text-align: left;
  padding: 18px 20px;
  margin-bottom: 14px;
  border-radius: 10px;
  border: 1px solid #1e293b;
  background: #121c2e;
  color: #f8fafc;
  cursor: pointer;
  transition: border-color 0.18s ease, background-color 0.18s ease, transform 0.18s ease;
}

.ini-rol:hover,
.ini-rol:focus-visible {
  border-color: #3b82f6;
  background: #17253d;
  transform: translateX(4px);
  outline: none;
}

.ini-rol strong {
  display: block;
  font-size: 1.02rem;
  font-weight: 600;
  color: #f8fafc;
}

.ini-rol small {
  display: block;
  color: #94a3b8;
  font-size: 0.84rem;
  margin-top: 4px;
}

/* Formulario Operador */
.ini form {
  max-width: 440px;
}

.ini label {
  display: block;
  font-size: 0.82rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  margin-bottom: 6px;
  color: #cbd5e1;
}

.ini input.campo {
  width: 100%;
  padding: 12px 14px;
  margin-bottom: 16px;
  border-radius: 8px;
  border: 1px solid #243247;
  background: #080d17;
  color: #f8fafc;
  font-size: 0.92rem;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.ini input.campo:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
}

.ini-ver {
  display: flex !important;
  gap: 8px;
  align-items: center;
  font-size: 0.84rem;
  color: #94a3b8;
  cursor: pointer;
  margin-bottom: 18px;
  user-select: none;
}

.ini-ver input[type="checkbox"] {
  accent-color: #3b82f6;
  width: 15px;
  height: 15px;
  cursor: pointer;
}

.ini .btn-primary {
  background: #2563eb;
  border: 1px solid #3b82f6;
  border-radius: 8px;
  padding: 11px 16px;
  font-weight: 600;
  color: #ffffff;
}

.ini .btn-primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.ini .btn-link {
  color: #94a3b8;
  text-decoration: none;
  font-size: 0.86rem;
  margin-top: 8px;
}

.ini .btn-link:hover {
  color: #f8fafc;
}

.ini-error {
  color: #fca5a5;
  background: rgba(220, 38, 38, 0.14);
  border: 1px solid rgba(248, 113, 113, 0.35);
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 0.85rem;
  margin: 14px 0 0;
  text-align: center;
}

.ini-pie {
  max-width: 440px;
  text-align: left;
  color: #64748b;
  font-size: 0.78rem;
  margin: 32px 0 0;
  padding-top: 16px;
  border-top: 1px solid #1e293b;
}

/* Responsive en pantallas pequeñas */
@media (max-width: 860px) {
  .ini {
    grid-template-columns: 1fr;
  }
  .ini::before {
    display: none;
  }
  .ini-card {
    grid-column: 1;
    padding: 32px 24px;
  }
}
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
