import { useEffect, useMemo, useState } from "react";
import { obtenerAlertas, obtenerZonas } from "../database/queries";
import { obtenerClimaOpenMeteo } from "../services/apisExternas";
import {
  buscarLugarGlobal,
  obtenerCatalogoPaises,
  obtenerClimaActual,
} from "../utils/PaisMonitoreo";

const INTERVALO_EN_VIVO_MS = 30000; // Actualiza cada 30 segundos

export default function SelectorZona({ zona, onElegir, totalSismos, rol }) {
  const [zonas, setZonas] = useState([]);
  const [paises, setPaises] = useState([]);
  const [resultadosGeo, setResultadosGeo] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [detalle, setDetalle] = useState(null);
  const [ultimaActualizacion, setUltimaActualizacion] = useState("");

  async function cargarZonas() {
    const res = await obtenerZonas({ soloActivas: true });
    if (res.ok) setZonas(res.data);
  }

  useEffect(() => {
    cargarZonas();
    obtenerCatalogoPaises().then((lista) => setPaises(lista));

    // Refresca el catálogo de zonas periódicamente por si agregan o cambian zonas
    const timerZonas = setInterval(cargarZonas, INTERVALO_EN_VIVO_MS * 2);
    return () => clearInterval(timerZonas);
  }, []);

  useEffect(() => {
    const q = busqueda.trim();
    if (q.length < 2) {
      setResultadosGeo([]);
      return;
    }

    let cancelado = false;
    const timer = setTimeout(() => {
      buscarLugarGlobal(q).then((res) => {
        if (!cancelado) setResultadosGeo(res);
      });
    }, 250);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [busqueda]);

  const opcionesCombinadas = useMemo(() => {
    const marcadasBD = zonas.map((z) => ({ ...z, esPais: false }));
    const mapa = new Map();
    [...resultadosGeo, ...marcadasBD, ...paises].forEach((item) => {
      const clave = String(item.id_zonas || item.nombre_zona || "").toLowerCase();
      if (clave && !mapa.has(clave)) mapa.set(clave, item);
    });
    return Array.from(mapa.values());
  }, [zonas, paises, resultadosGeo]);

  const opcionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return opcionesCombinadas;
    return opcionesCombinadas.filter((item) => {
      const nombreEs = String(item.nombre_zona || "").toLowerCase();
      const nombreEn = String(item.nombreEn || "").toLowerCase();
      const codigo = String(item.codigo || "").toLowerCase();
      return nombreEs.includes(q) || nombreEn.includes(q) || codigo.includes(q);
    });
  }, [busqueda, opcionesCombinadas]);

  useEffect(() => {
    if (!zona) {
      setDetalle(null);
      return;
    }

    let cancelado = false;

    async function consultarEnVivo() {
      const promesaClima = zona.esPais
        ? obtenerClimaActual(Number(zona.latitud), Number(zona.longitud))
            .then((data) => ({ ok: true, data }))
            .catch(() => ({ ok: false, data: null }))
        : obtenerClimaOpenMeteo(zona, rol);

      const [clima, alertas] = await Promise.all([
        promesaClima,
        obtenerAlertas({ limite: 500 }),
      ]);

      if (cancelado) return;

      setDetalle({
        id: zona.id_zonas,
        clima: clima.ok ? clima.data : null,
        alertas: alertas.ok
          ? alertas.data.filter((a) => {
              if (a.id_zonas === zona.id_zonas) return true;
              const texto = String(
                a.lugar || a.zona || a.descripcion || ""
              ).toLowerCase();
              return texto.includes(
                String(zona.nombre_zona || "").toLowerCase()
              );
            })
          : [],
      });

      const horaLocal = new Date().toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setUltimaActualizacion(horaLocal);
    }

    consultarEnVivo();
    const intervalo = setInterval(consultarEnVivo, INTERVALO_EN_VIVO_MS);

    return () => {
      cancelado = true;
      clearInterval(intervalo);
    };
  }, [zona, rol]);

  const datos = zona && detalle?.id === zona.id_zonas ? detalle : null;

  function manejarBusqueda(valor) {
    setBusqueda(valor);
    const limpio = valor.trim().toLowerCase();
    if (!limpio) return;

    const coincidencia = opcionesCombinadas.find(
      (item) =>
        String(item.nombre_zona || "").toLowerCase() === limpio ||
        String(item.nombreEn || "").toLowerCase() === limpio ||
        String(item.nombre_zona || "").toLowerCase().startsWith(limpio)
    );
    if (coincidencia) onElegir(coincidencia);
  }

  return (
    <div className="at-selector">
      <label htmlFor="buscar-pais" className="at-titulo">
        Zona o país a monitorear • EN VIVO
      </label>

      <div className="at-selector-fila">
        <div className="at-buscador">
          <svg className="at-buscador-icono" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="buscar-pais"
            type="text"
            className="form-control"
            placeholder="Buscar país o región (ej. Chile, Perú, Japón, México...)"
            value={busqueda}
            onChange={(e) => manejarBusqueda(e.target.value)}
          />
        </div>
        {zona && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setBusqueda("");
              setResultadosGeo([]);
              onElegir(null);
            }}
          >
            Limpiar
          </button>
        )}
      </div>

      <div className="at-selector-fila">
        <select
          id="zona"
          className="form-select"
          value={zona?.id_zonas ?? ""}
          onFocus={cargarZonas}
          onChange={(e) => {
            const elegida =
              opcionesCombinadas.find(
                (z) => String(z.id_zonas) === e.target.value
              ) ?? null;
            onElegir(elegida);
            if (elegida) setBusqueda(elegida.nombre_zona);
          }}
        >
          <option value="">Todo el mundo</option>
          {zona &&
            !opcionesCombinadas.some(
              (z) => String(z.id_zonas) === String(zona.id_zonas)
            ) && <option value={zona.id_zonas}>{zona.nombre_zona}</option>}
          {opcionesFiltradas.map((z) => (
            <option key={z.id_zonas} value={z.id_zonas}>
              {z.nombre_zona}
            </option>
          ))}
        </select>
        <span className="at-etiqueta at-etiqueta-verde">{zona ? "Zona" : "Global"}</span>
      </div>

      {zona && (
        <div className="at-detalle-zona">
          <p>
            <strong>{zona.nombre_zona}</strong> • Sismos a menos de 1500 km
            (últimos 7 días): {totalSismos}
          </p>
          {ultimaActualizacion && (
            <p className="at-nota">Actualizado en vivo a las {ultimaActualizacion}</p>
          )}
          {!datos ? (
            <p>Cargando temperatura, sismos y alertas en vivo...</p>
          ) : (
            <>
              <p>
                {datos.clima
                  ? `Temperatura actual: ${datos.clima.temperatura_c} °C • Viento ${
                      datos.clima.viento_kmh ?? "N/D"
                    } km/h`
                  : "Clima no disponible"}
              </p>
              <p>Alertas registradas: {datos.alertas.length}</p>
              {datos.alertas.slice(0, 5).map((a) => (
                <p key={a.id_alertas}>
                  {a.tipo_amenaza.toUpperCase()} • {a.valor_medido} • riesgo{" "}
                  {a.nivel_riesgo}
                </p>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
