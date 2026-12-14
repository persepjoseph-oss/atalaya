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

  const botones = (
    <div className="d-flex gap-2" style={{ position: "fixed", top: 12, right: 12, zIndex: 1000 }}>
      <button type="button" className="btn btn-primary"
        onClick={() => setVista(vista === "monitoreo" ? "alertas" : "monitoreo")}>
        {vista === "monitoreo" ? "Ver alertas" : "Ver planeta"}
      </button>
      <button type="button" className="btn btn-outline-primary" onClick={salir}>
        Salir
      </button>
    </div>
  );

  if (vista === "alertas") {
    return (
      <>
        {botones}
        <div style={{ gridColumn: "1 / -1", width: "100%" }}>
          <Alertas />
        </div>
      </>
    );
  }

  return (
    <>
      {botones}

      <div id="columna-izq">
        <ActiveSensorGrid capas={capas} onCambiar={cambiarCapa} />
        <TectonicControls modo={modo} onModo={setModo} />
        <ClimaZonas sismos={sismos} rol={rol} />
      </div>

      <div id="columna-medio">
        {error && <p>{error}</p>}
        <SelectorZona zona={zona} onElegir={setZona} totalSismos={visibles.length} rol={rol} />
        <Planeta3D
          sismos={capas.sismos ? visibles : []}
          mostrarFallas={capas.fallas}
          girar={modo === "AUTO" && !zona}
          zona={zona}
        />
        <HistoricalEventLogTelemetryMatrix sismos={visibles} />
        {rol === "Operador" && <PanelOperador rol={rol} />}
      </div>

      <div id="columna-der">
        <LiveEventTelemetry sismos={visibles} />
      </div>
    </>
  );
}
