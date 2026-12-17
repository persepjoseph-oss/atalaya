import { useEffect, useRef, useState } from "react";
import { crearAlerta, obtenerAlertas, obtenerZonas } from "../database/queries";
import {
  evaluarAlertasContraZonas,
  filtrarAlertasNuevas,
  obtenerClimaDeZonas,
} from "../services/apisExternas";

export default function ClimaZonas({ sismos, rol }) {
  const [climas, setClimas] = useState([]);
  const [estado, setEstado] = useState("Cargando clima...");
  const ocupado = useRef(false); // evita guardar la misma alerta dos veces

  useEffect(() => {
    if (!sismos.length || ocupado.current) return;

    async function revisar() {
      ocupado.current = true;
      try {
        const zonas = await obtenerZonas({ soloActivas: true });
        if (!zonas.ok) return setEstado("No se pudieron leer las zonas");
        if (!zonas.data.length) return setEstado("No hay zonas registradas");

        const climasPorZona = await obtenerClimaDeZonas(zonas.data, rol);
        setClimas(climasPorZona);
        setEstado("");

        if (rol !== "Operador") return;

        // Solo sismos de las últimas 24 horas
        const recientes = sismos.filter(
          (s) => Date.now() - Date.parse(s.ocurrido_en) < 24 * 3600 * 1000
        );
        const candidatas = evaluarAlertasContraZonas({
          zonas: zonas.data,
          sismos: recientes,
          climasPorZona,
        });

        const existentes = await obtenerAlertas({ limite: 500 });
        if (!existentes.ok) return;

        for (const alerta of filtrarAlertasNuevas(candidatas, existentes.data)) {
          await crearAlerta(alerta, rol);
        }
      } finally {
        ocupado.current = false;
      }
    }

    revisar();
  }, [sismos, rol]);

  return (
    <>
      <h2 className="at-titulo">Clima en zonas vigiladas</h2>
      {estado && <p className="at-estado">{estado}</p>}
      {climas.map(({ zona, clima }) => (
        <div className="at-tarjeta-clima" key={zona.id_zonas}>
          <div className="at-clima-fila">
            <span className="at-clima-zona">{zona.nombre_zona}</span>
            <span className="at-clima-temp">{clima.temperatura_c} °C</span>
          </div>
          <span className="at-clima-dato">Viento {clima.viento_kmh ?? "N/D"} km/h</span>
        </div>
      ))}
    </>
  );
}
