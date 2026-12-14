import { useEffect, useState } from "react";
import "./App.css";
import Inicio from "./components/Inicio";
import PanelOperador from "./components/PanelOperador";
import LiveEventTelemetry from "./components/LiveEventTelemetry";
import ActiveSensorGrid from "./components/ActiveSensorGrid";
import HistoricalEventLogTelemetryMatrix from "./components/HistoricalEventLogTelemetryMatrix";
import SubSystemsArray from "./components/SubSystemsArray";
import TectonicControls from "./components/TectonicControls";
import Planeta3D from "./components/Planeta3D";
import { obtenerSismosUSGS } from "./services/apisExternas";

export default function App() {
  const [sismos, setSismos] = useState([]);
  const [error, setError] = useState("");
  const [capas, setCapas] = useState({ sismos: true, fallas: true });
  const [modo, setModo] = useState("AUTO");
  const [rol, setRol] = useState(null);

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
    const intervalo = setInterval(cargar, 60000);
    return () => clearInterval(intervalo);
  }, [modo]);

  const visibles =
    modo === "SAFE" ? sismos.filter((s) => s.valor_medido >= 6) : sismos;

  const cambiarCapa = (nombre) =>
    setCapas((previas) => ({ ...previas, [nombre]: !previas[nombre] }));

  // Si todavía no elige rol, se muestra la pantalla de inicio
  if (!rol) return <Inicio onEntrar={setRol} />;

  return (
    <>
      <div id="columna-izq">
        <ActiveSensorGrid capas={capas} onCambiar={cambiarCapa} />
        <TectonicControls modo={modo} onModo={setModo} />
        <SubSystemsArray />
      </div>

      <div id="columna-medio">
        {error && <p>{error}</p>}
        <Planeta3D
          sismos={capas.sismos ? visibles : []}
          mostrarFallas={capas.fallas}
          girar={modo === "AUTO"}
        />
        <HistoricalEventLogTelemetryMatrix sismos={visibles} />
        <PanelOperador rol={rol} onSalir={() => setRol(null)} />
      </div>

      <div id="columna-der">
        <LiveEventTelemetry sismos={visibles} />
      </div>
    </>
  );
}