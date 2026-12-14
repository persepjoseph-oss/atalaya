import { useEffect, useRef, useState } from "react";
import Globe from "react-globe.gl";

const URL_PLACAS =
  "https://raw.githubusercontent.com/fraxen/tectonicplates/master/GeoJSON/PB2002_boundaries.json";

const escapar = (t) =>
  String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export default function Planeta3D({ sismos, mostrarFallas, girar, zona }) {
  const cajaRef = useRef(null);
  const globoRef = useRef(null);
  const [ancho, setAncho] = useState(500);
  const [placas, setPlacas] = useState([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    fetch(URL_PLACAS)
      .then((res) => res.json())
      .then((data) => setPlacas(data.features.map((f) => f.geometry.coordinates)))
      .catch(() => console.error("No se pudieron cargar las placas"));

    const observer = new ResizeObserver(([entry]) => {
      setAncho(entry.contentRect.width);
    });
    observer.observe(cajaRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!listo) return;
    globoRef.current.controls().autoRotate = girar;
    globoRef.current.controls().autoRotateSpeed = 0.6;
  }, [girar, listo]);

  // Viaja hasta la zona elegida
  useEffect(() => {
    if (!listo) return;
    globoRef.current.pointOfView(
      zona
        ? { lat: Number(zona.latitud), lng: Number(zona.longitud), altitude: 1.3 }
        : { lat: 15, lng: 120, altitude: 2 },
      1000
    );
  }, [zona, listo]);

  return (
    <div ref={cajaRef} style={{ width: "100%", minWidth: 0, overflow: "hidden" }}>
      <Globe
        ref={globoRef}
        width={ancho}
        height={550}
        globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
        pointsData={sismos}
        pointLat="latitud"
        pointLng="longitud"
        pointColor={(s) => (s.valor_medido >= 6 ? "#ff2d2d" : "#ffe135")}
        pointRadius={(s) => (s.valor_medido >= 6 ? 0.8 : 0.35)}
        pointAltitude={0.008}
        pointLabel={(s) =>
          `<b>M ${s.valor_medido}</b><br/>${escapar(s.lugar)}<br/>Profundidad: ${s.profundidad_km ?? "N/D"} km`
        }
        htmlElementsData={sismos.filter((s) => s.valor_medido >= 5.5)}
        htmlLat="latitud"
        htmlLng="longitud"
        htmlElement={(s) => {
          const el = document.createElement("div");
          el.textContent = s.valor_medido.toFixed(1);
          el.style.cssText =
            "color:white;background:#555c;border-radius:8px;padding:1px 5px;font-size:11px;pointer-events:none";
          return el;
        }}
        labelsData={zona ? [zona] : []}
        labelLat={(z) => Number(z.latitud)}
        labelLng={(z) => Number(z.longitud)}
        labelText="nombre_zona"
        labelSize={1.4}
        labelDotRadius={0.6}
        labelColor={() => "#60a5fa"}
        pathsData={mostrarFallas ? placas : []}
        pathPointLat={(p) => p[1]}
        pathPointLng={(p) => p[0]}
        pathPointAlt={0.004}
        pathColor={() => "#ff3b4e"}
        pathTransitionDuration={0}
        onGlobeReady={() => setListo(true)}
      />
    </div>
  );
}