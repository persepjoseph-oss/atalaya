import { useEffect, useState } from "react";
import "./App.css";
import Inicio from "./components/Inicio";
import PanelOperador from "./components/PanelOperador";
import LiveEventTelemetry from "./components/LiveEventTelemetry";
import ActiveSensorGrid from "./components/ActiveSensorGrid";
import HistoricalEventLogTelemetryMatrix from "./components/HistoricalEventLogTelemetryMatrix";
import ClimaZonas from "./components/ClimaZonas";
import TectonicControls from "./components/TectonicControls";
import Planeta3D from "./components/Planeta3D";
import SelectorZona from "./components/SelectorZona";
import Alertas from "./pages/Alertas";
import { distanciaKm, obtenerSismosUSGS } from "./services/apisExternas";
import { supabase } from "./database/supaBaseClient";

const INTERVALO_SISMOS_MS = 30000; // Actualización en vivo cada 30 segundos en modo AUTO

export default function App() {
  const [sismos, setSismos] = useState([]);
  const [error, setError] = useState("");
  const [capas, setCapas] = useState({ sismos: true, fallas: true });
  const [modo, setModo] = useState("AUTO");
  const [rol, setRol] = useState(null);
  // vista: "monitoreo" | "seguridad" | "alertas"
  const [vista, setVista] = useState("monitoreo");
  const [zona, setZona] = useState(null);

  useEffect(() => {
    async function cargar() {
      const res = await obtenerSismosUSGS({
        minMagnitud: 4.5,
        limite: 500,
        horasAtras: 168,
      });
      if (res.ok) setSismos(res.data);
      setError(res.ok ? "" : res.error);
    }

    cargar();
    if (modo === "MANUAL") return;
    const intervalo = setInterval(cargar, INTERVALO_SISMOS_MS);
    return () => clearInterval(intervalo);
  }, [modo]);

  const porModo =
    modo === "SAFE" ? sismos.filter((s) => s.valor_medido >= 6) : sismos;

  const visibles = zona
    ? porModo.filter(
        (s) =>
          distanciaKm(Number(zona.latitud), Number(zona.longitud), s.latitud, s.longitud) <= 1500
      )
    : porModo;

  const cambiarCapa = (nombre) =>
    setCapas((previas) => ({ ...previas, [nombre]: !previas[nombre] }));

  async function salir() {
    await supabase.auth.signOut();
    setRol(null);
    setVista("monitoreo");
    setZona(null);
  }

  if (!rol) return <Inicio onEntrar={setRol} />;

  const esOperador = rol === "Operador";
  // Un Visitante nunca debe ver la vista de seguridad, aunque el estado quede en "seguridad".
  const vistaActual = vista === "seguridad" && !esOperador ? "monitoreo" : vista;

  const pestanas = [
    { id: "monitoreo", texto: "Mapa / Planeta" },
    ...(esOperador ? [{ id: "seguridad", texto: "Panel de Seguridad" }] : []),
    { id: "alertas", texto: "Monitoreo de Alertas" },
  ];

  const encabezado = (
    <header id="barra-superior">
      <div className="at-marca">
        <svg className="at-marca-logo" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h4l2-5 4 10 2-5h6" />
        </svg>
        <div>
          <div className="at-marca-nombre">
            ATALAYA <span className="at-en-vivo">EN VIVO</span>
          </div>
          <div className="at-marca-sub">Sistema de monitoreo sísmico y tectónico</div>
        </div>
      </div>

      <nav className="at-pestanas" aria-label="Vistas">
        {pestanas.map((p) => (
          <button
            key={p.id}
            type="button"
            className={"at-pestana" + (vistaActual === p.id ? " at-activa" : "")}
            aria-current={vistaActual === p.id ? "page" : undefined}
            onClick={() => setVista(p.id)}
          >
            {p.texto}
          </button>
        ))}
      </nav>

      <div className="at-acciones">
        <span className="at-chip-rol">Rol: {rol}</span>
        <button type="button" className="at-btn-salir" onClick={salir}>
          Salir
        </button>
      </div>
    </header>
  );

  if (vistaActual === "alertas") {
    return (
      <>
        {encabezado}
        <div style={{ gridColumn: "1 / -1", width: "100%" }}>
          <Alertas />
        </div>
      </>
    );
  }

  const columnaIzquierda = (
    <div id="columna-izq">
      <section className="at-panel">
        <ActiveSensorGrid capas={capas} onCambiar={cambiarCapa} />
      </section>
      <section className="at-panel">
        <TectonicControls modo={modo} onModo={setModo} />
      </section>
      <section className="at-panel">
        <ClimaZonas sismos={sismos} rol={rol} />
      </section>
    </div>
  );

  const columnaDerecha = (
    <div id="columna-der">
      <section className="at-panel">
        <LiveEventTelemetry sismos={visibles} />
      </section>
    </div>
  );

  if (vistaActual === "seguridad") {
    return (
      <>
        {encabezado}
        {columnaIzquierda}
        <div id="columna-medio">
          <section className="at-panel">
            <PanelOperador rol={rol} />
          </section>
          <section className="at-panel">
            <HistoricalEventLogTelemetryMatrix sismos={visibles} />
          </section>
        </div>
        {columnaDerecha}
      </>
    );
  }

  return (
    <>
      {encabezado}
      {columnaIzquierda}

      <div id="columna-medio">
        {error && <p className="at-aviso-error">{error}</p>}
        <section className="at-panel">
          <SelectorZona zona={zona} onElegir={setZona} totalSismos={visibles.length} rol={rol} />
        </section>
        <section className="at-panel at-panel-planeta">
          <Planeta3D
            sismos={capas.sismos ? visibles : []}
            mostrarFallas={capas.fallas}
            girar={modo === "AUTO" && !zona}
            zona={zona}
          />
        </section>
        <section className="at-panel">
          <HistoricalEventLogTelemetryMatrix sismos={visibles} />
        </section>
      </div>

      {columnaDerecha}
    </>
  );
}
