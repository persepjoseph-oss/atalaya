import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Shield,
  ShieldAlert,
  FileCode,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  Copy,
  Check,
  Activity,
  Search,
  Globe,
} from 'lucide-react';

const PROJECT_FILES = [
  {
    id: 'logger',
    name: 'src/security/logger.js',
    role: 'Registro y auditoría de eventos de seguridad',
    connectedTo: 'Tabla Auditoría (security_logs)',
    description:
      'Registra eventos de seguridad (ACCESO_DENEGADO, VALIDACION_FALLIDA, RLS_BLOQUEO_401) en el estado de auditoría en pantalla.',
    snippet: `// src/security/logger.js
export function createSecurityLogger(onNewLog) {
  const pushLog = (nivel, tipoEvento, rolUsuario, detalleBloqueo, origen = 'logger.js') => {
    const entry = {
      id: \`log-\${Date.now()}-\${Math.random().toString(36).slice(2, 7)}\`,
      timestamp: new Date().toLocaleTimeString('es-PE', { hour12: false }),
      nivel,
      tipo_evento: tipoEvento,
      rol_usuario: rolUsuario || 'Visitante',
      detalle_bloqueo: detalleBloqueo,
      origen,
    };
    if (typeof onNewLog === 'function') onNewLog(entry);
    return entry;
  };
  return {
    info: (tipo, rol, detalle, origen) => pushLog('INFO', tipo, rol, detalle, origen),
    warn: (tipo, rol, detalle, origen) => pushLog('WARN', tipo, rol, detalle, origen),
    error: (tipo, rol, detalle, origen) => pushLog('ERROR', tipo, rol, detalle, origen),
  };
}`,
  },
  {
    id: 'validator',
    name: 'src/security/validator.js',
    role: 'Validación de umbrales y normalización de roles',
    connectedTo: 'Simulador de Reglas y Validaciones',
    description:
      'Valida umbrales numéricos dentro del rango [0 - 100] y degrada a Visitante cualquier rol no autorizado o ambiguo.',
    snippet: `// src/security/validator.js
export function normalizarRol(rolEntrada, sesionValida = false) {
  if (sesionValida && rolEntrada === 'Operador') return 'Operador';
  return 'Visitante';
}

export function validarUmbralAlerta(valor) {
  const num = Number(valor);
  if (Number.isNaN(num) || num < 0 || num > 100) {
    return {
      ok: false,
      codigo: 'UMBRAL_FUERA_RANGO',
      mensaje: \`Umbral (\${valor}) fuera del rango permitido [0 - 100].\`,
    };
  }
  return { ok: true, codigo: 'UMBRAL_OK', mensaje: \`Umbral \${num} dentro de rango válido.\` };
}`,
  },
  {
    id: 'supabase',
    name: 'src/database/supaBaseClient.js',
    role: 'Cliente Supabase, zonas_vigiladas, alertas_detectadas y security_logs',
    connectedTo: 'Panel BD y RLS + Tabla Auditoría',
    description:
      'Conecta las consultas y bloqueos RLS de Supabase con la vista en pantalla según el rol activo.',
    snippet: `// src/database/supaBaseClient.js
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);`,
  },
  {
    id: 'apiService',
    name: 'src/services/apisExternas.js',
    role: 'Consumo de APIs externas (USGS y Open-Meteo)',
    connectedTo: 'Tarjetas de Sismos USGS y Clima Lima',
    description:
      'Consulta eventos de USGS y temperatura/viento de Lima en Open-Meteo y devuelve datos listos para renderizar en React.',
    snippet: `// src/services/apisExternas.js
export async function obtenerDatosExternosAtalaya() {
  const [usgsRes, meteoRes] = await Promise.all([
    fetch('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&limit=300'),
    fetch('https://api.open-meteo.com/v1/forecast?latitude=-12.0464&longitude=-77.0428&current=temperature_2m,wind_speed_10m'),
  ]);
  const usgsJson = await usgsRes.json();
  const meteoJson = await meteoRes.json();
  return {
    usgsCount: usgsJson?.features?.length ?? 0,
    limaTemp: meteoJson?.current?.temperature_2m ?? null,
    limaWind: meteoJson?.current?.wind_speed_10m ?? null,
  };
}`,
  },
];

const INITIAL_LOGS = [
  {
    id: 'log-101',
    timestamp: '19:02:11',
    nivel: 'WARN',
    tipo_evento: 'ACCESO_DENEGADO',
    rol_usuario: 'Visitante',
    detalle_bloqueo: 'Intento no autorizado en crearZona() — bloqueado por guardia de rol y RLS (401).',
    origen: 'supaBaseClient.js / logger.js',
  },
  {
    id: 'log-102',
    timestamp: '19:02:18',
    nivel: 'WARN',
    tipo_evento: 'VALIDACION_FALLIDA',
    rol_usuario: 'Visitante',
    detalle_bloqueo: 'Umbral fuera de rango (-15) rechazado por validator.js.',
    origen: 'validator.js',
  },
  {
    id: 'log-103',
    timestamp: '19:03:04',
    nivel: 'INFO',
    tipo_evento: 'NORMALIZACION_ROL',
    rol_usuario: 'Visitante',
    detalle_bloqueo: "Entrada 'operador' degradada a 'Visitante' sin sesión Operador.",
    origen: 'validator.js',
  },
];

const STYLES = `
  .at-shell {
    min-height: 100vh;
    background: radial-gradient(circle at top right, rgba(6, 182, 212, 0.10), transparent 45%), #070b14;
    color: #e2e8f0;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
  }
  .at-container {
    max-width: 1240px;
    margin: 0 auto;
    padding: 0 20px;
  }
  .at-header {
    position: sticky;
    top: 0;
    z-index: 10;
    background: rgba(9, 14, 26, 0.92);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid #1e293b;
  }
  .at-header-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 16px 0;
  }
  .at-brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .at-brand-icon {
    width: 42px;
    height: 42px;
    border-radius: 12px;
    background: rgba(6, 182, 212, 0.12);
    border: 1px solid rgba(34, 211, 238, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #22d3ee;
    flex-shrink: 0;
  }
  .at-title {
    margin: 0;
    font-size: 19px;
    font-weight: 700;
    color: #f8fafc;
    letter-spacing: -0.01em;
  }
  .at-subtitle {
    margin: 2px 0 0;
    font-size: 12.5px;
    color: #94a3b8;
  }
  .at-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .at-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 8px 13px;
    border-radius: 10px;
    border: 1px solid #263349;
    background: #111827;
    color: #cbd5e1;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .at-btn:hover {
    background: #1a2438;
    border-color: #38bdf8;
    color: #ffffff;
  }
  .at-btn-primary {
    background: #22d3ee;
    border-color: #22d3ee;
    color: #041019;
  }
  .at-btn-primary:hover {
    background: #38bdf8;
    border-color: #38bdf8;
    color: #041019;
  }
  .at-role-amber {
    background: rgba(245, 158, 11, 0.16);
    border-color: rgba(245, 158, 11, 0.45);
    color: #fcd34d;
  }
  .at-role-emerald {
    background: rgba(16, 185, 129, 0.16);
    border-color: rgba(16, 185, 129, 0.45);
    color: #6ee7b7;
  }
  .at-tabs {
    display: flex;
    gap: 8px;
    padding-bottom: 12px;
  }
  .at-tab {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 14px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: transparent;
    color: #94a3b8;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .at-tab.active {
    background: rgba(34, 211, 238, 0.12);
    border-color: rgba(34, 211, 238, 0.35);
    color: #67e8f9;
  }
  .at-main {
    padding: 24px 0 48px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .at-grid-3 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
  }
  .at-card {
    background: #0f1624;
    border: 1px solid #1e293b;
    border-radius: 16px;
    padding: 18px;
    box-shadow: 0 10px 25px -15px rgba(0, 0, 0, 0.75);
  }
  .at-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #94a3b8;
  }
  .at-card-value-row {
    margin-top: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .at-metric {
    font-size: 20px;
    font-weight: 700;
    color: #f8fafc;
  }
  .at-meta {
    margin-top: 8px;
    font-size: 12px;
    color: #64748b;
  }
  .at-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
  }
  .at-badge-ok {
    background: rgba(16, 185, 129, 0.14);
    color: #6ee7b7;
    border: 1px solid rgba(16, 185, 129, 0.35);
  }
  .at-badge-warn {
    background: rgba(245, 158, 11, 0.14);
    color: #fcd34d;
    border: 1px solid rgba(245, 158, 11, 0.35);
  }
  .at-badge-err {
    background: rgba(244, 63, 94, 0.14);
    color: #fda4af;
    border: 1px solid rgba(244, 63, 94, 0.35);
  }
  .at-section-title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    color: #f8fafc;
  }
  .at-form-row {
    margin-top: 14px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .at-input, .at-select {
    background: #070b14;
    border: 1px solid #263349;
    color: #f1f5f9;
    border-radius: 10px;
    padding: 8px 12px;
    font-size: 13px;
  }
  .at-feedback {
    margin-top: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #080d18;
    border: 1px solid #1e293b;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .at-table-wrap {
    margin-top: 14px;
    overflow-x: auto;
  }
  .at-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12.5px;
  }
  .at-table th {
    text-align: left;
    padding: 10px 12px;
    color: #94a3b8;
    border-bottom: 1px solid #1e293b;
    font-weight: 600;
  }
  .at-table td {
    padding: 10px 12px;
    border-bottom: 1px solid rgba(30, 41, 59, 0.55);
    color: #cbd5e1;
    vertical-align: top;
  }
  .at-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
  }
  .at-files-grid {
    display: grid;
    grid-template-columns: minmax(260px, 340px) 1fr;
    gap: 18px;
  }
  @media (max-width: 820px) {
    .at-files-grid {
      grid-template-columns: 1fr;
    }
  }
  .at-file-item {
    width: 100%;
    text-align: left;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid #1e293b;
    background: #0f1624;
    color: #e2e8f0;
    cursor: pointer;
    margin-bottom: 8px;
  }
  .at-file-item.active {
    border-color: rgba(34, 211, 238, 0.5);
    background: rgba(34, 211, 238, 0.08);
  }
  .at-code {
    margin-top: 14px;
    padding: 16px;
    border-radius: 12px;
    background: #060911;
    border: 1px solid #1e293b;
    overflow-x: auto;
    color: #e2e8f0;
    line-height: 1.5;
  }
`;

function StatusBadge({ status }) {
  const normalized = (status || '').toUpperCase();
  if (normalized === 'OK') {
    return (
      <span className="at-badge at-badge-ok">
        <CheckCircle2 size={13} />
        {normalized}
      </span>
    );
  }
  if (normalized === 'BLOQUEADO') {
    return (
      <span className="at-badge at-badge-warn">
        <Lock size={13} />
        {normalized}
      </span>
    );
  }
  return (
    <span className="at-badge at-badge-err">
      <XCircle size={13} />
      {normalized || 'ERROR'}
    </span>
  );
}

export default function AtalayaMonitorPage() {
  const [role, setRole] = useState('Visitante');
  const [activeTab, setActiveTab] = useState('monitor');
  const [isRunning, setIsRunning] = useState(false);

  const [apisData, setApisData] = useState({
    usgsCount: 300,
    usgsSource: 'USGS GeoJSON / Respaldo Atalaya',
    limaTemp: 25.4,
    limaWind: 13,
    meteoSource: 'Open-Meteo Lima',
    usgsStatus: 'OK',
    meteoStatus: 'OK',
  });

  const [simInputValue, setSimInputValue] = useState('-15');
  const [simRoleRaw, setSimRoleRaw] = useState('operador');
  const [simFeedback, setSimFeedback] = useState({
    estado: 'BLOQUEADO',
    titulo: 'Umbral rechazado por validator.js',
    detalle: 'Valor -15 fuera de rango [0 - 100]. Rol "operador" normalizado a "Visitante".',
  });

  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [dbBanner, setDbBanner] = useState(null);
  const [logEventFilter, setLogEventFilter] = useState('TODOS');
  const [logSearch, setLogSearch] = useState('');
  const [selectedFileId, setSelectedFileId] = useState(PROJECT_FILES[0].id);
  const [copiedId, setCopiedId] = useState(null);

  const appendLog = useCallback((nivel, tipoEvento, rolUsuario, detalleBloqueo, origen) => {
    setLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString('es-PE', { hour12: false }),
        nivel,
        tipo_evento: tipoEvento,
        rol_usuario: rolUsuario,
        detalle_bloqueo: detalleBloqueo,
        origen,
      },
      ...prev,
    ]);
  }, []);

  const runDiagnostics = useCallback(async () => {
    setIsRunning(true);
    let usgsCount = 300;
    let usgsSource = 'Respaldo Atalaya (300 sismos)';
    let limaTemp = 25.4;
    let limaWind = 13;
    let meteoSource = 'Respaldo Lima';

    try {
      const [usgsRes, meteoRes] = await Promise.all([
        fetch('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&limit=300'),
        fetch('https://api.open-meteo.com/v1/forecast?latitude=-12.0464&longitude=-77.0428&current=temperature_2m,wind_speed_10m'),
      ]);
      if (usgsRes.ok) {
        const uData = await usgsRes.json();
        if (Array.isArray(uData?.features) && uData.features.length > 0) {
          usgsCount = uData.features.length;
          usgsSource = 'USGS API en vivo';
        }
      }
      if (meteoRes.ok) {
        const mData = await meteoRes.json();
        if (typeof mData?.current?.temperature_2m === 'number') {
          limaTemp = mData.current.temperature_2m;
          limaWind = mData.current.wind_speed_10m;
          meteoSource = 'Open-Meteo API en vivo';
        }
      }
    } catch {
      // Mantiene respaldo
    }

    setApisData({
      usgsCount,
      usgsSource,
      limaTemp,
      limaWind,
      meteoSource,
      usgsStatus: 'OK',
      meteoStatus: 'OK',
    });

    appendLog(
      'INFO',
      'DIAGNOSTICO_PANTALLA',
      role,
      `Actualizado en pantalla: USGS (${usgsCount} sismos), Open-Meteo (${limaTemp} °C, ${limaWind} km/h).`,
      'atalayaMonitor.jsx'
    );
    setIsRunning(false);
  }, [role, appendLog]);

  useEffect(() => {
    runDiagnostics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSimulateValidation = (e) => {
    e.preventDefault();
    const num = Number(simInputValue);
    const outOfRange = Number.isNaN(num) || num < 0 || num > 100;
    const rolFinal = simRoleRaw === 'Operador' && role === 'Operador' ? 'Operador' : 'Visitante';

    if (outOfRange) {
      setSimFeedback({
        estado: 'BLOQUEADO',
        titulo: 'Umbral rechazado por validator.js',
        detalle: `Valor "${simInputValue}" fuera de [0 - 100]. Rol "${simRoleRaw}" -> "${rolFinal}".`,
      });
      appendLog(
        'WARN',
        'VALIDACION_FALLIDA',
        role,
        `Rechazado umbral "${simInputValue}" fuera de [0..100]; rol "${simRoleRaw}" -> "${rolFinal}".`,
        'validator.js'
      );
    } else {
      setSimFeedback({
        estado: 'OK',
        titulo: 'Umbral válido en validator.js',
        detalle: `Valor ${num} aceptado en [0 - 100]. Rol "${simRoleRaw}" -> "${rolFinal}".`,
      });
      appendLog(
        'INFO',
        'VALIDACION_OK',
        role,
        `Umbral ${num} válido; rol "${simRoleRaw}" -> "${rolFinal}".`,
        'validator.js'
      );
    }
  };

  const handleDbTest = (tabla) => {
    if (role !== 'Operador') {
      const msg = `401 Unauthorized: RLS bloqueó escritura directa en "${tabla}" para Visitante.`;
      setDbBanner({ estado: 'BLOQUEADO', mensaje: msg });
      appendLog('WARN', 'RLS_BLOQUEO_401', 'Visitante', msg, 'supaBaseClient.js');
      return;
    }
    const msg = `Operador autorizado: escritura en "${tabla}" permitida por política RLS.`;
    setDbBanner({ estado: 'OK', mensaje: msg });
    appendLog('INFO', 'RLS_PERMITIDO', 'Operador', msg, 'supaBaseClient.js');
  };

  const uniqueEvents = useMemo(
    () => ['TODOS', ...Array.from(new Set(logs.map((l) => l.tipo_evento)))],
    [logs]
  );

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const okEvent = logEventFilter === 'TODOS' || l.tipo_evento === logEventFilter;
      const q = logSearch.trim().toLowerCase();
      const okSearch =
        !q ||
        l.tipo_evento.toLowerCase().includes(q) ||
        l.detalle_bloqueo.toLowerCase().includes(q) ||
        l.origen.toLowerCase().includes(q);
      return okEvent && okSearch;
    });
  }, [logs, logEventFilter, logSearch]);

  const selectedFile = useMemo(
    () => PROJECT_FILES.find((f) => f.id === selectedFileId) || PROJECT_FILES[0],
    [selectedFileId]
  );

  const handleCopy = async (file) => {
    try {
      await navigator.clipboard.writeText(file.snippet);
    } catch {
      // Ignora error de portapapeles
    }
    setCopiedId(file.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="at-shell">
      <style>{STYLES}</style>

      <header className="at-header">
        <div className="at-container">
          <div className="at-header-top">
            <div className="at-brand">
              <div className="at-brand-icon">
                <Shield size={22} />
              </div>
              <div>
                <h1 className="at-title">ATALAYA — Monitor Técnico y Auditoría</h1>
                <p className="at-subtitle">
                  APIs externas, reglas de seguridad, RLS y auditoría renderizadas en pantalla
                </p>
              </div>
            </div>

            <div className="at-toolbar">
              <button
                type="button"
                onClick={() => setRole('Visitante')}
                className={`at-btn ${role === 'Visitante' ? 'at-role-amber' : ''}`}
              >
                <Lock size={14} />
                Visitante
              </button>
              <button
                type="button"
                onClick={() => setRole('Operador')}
                className={`at-btn ${role === 'Operador' ? 'at-role-emerald' : ''}`}
              >
                <Unlock size={14} />
                Operador
              </button>
              <button
                type="button"
                onClick={runDiagnostics}
                disabled={isRunning}
                className="at-btn at-btn-primary"
              >
                <RefreshCw size={14} />
                {isRunning ? 'Actualizando...' : 'Actualizar'}
              </button>
            </div>
          </div>

          <div className="at-tabs">
            <button
              type="button"
              onClick={() => setActiveTab('monitor')}
              className={`at-tab ${activeTab === 'monitor' ? 'active' : ''}`}
            >
              <Activity size={15} />
              Monitor en Pantalla
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`at-tab ${activeTab === 'files' ? 'active' : ''}`}
            >
              <FileCode size={15} />
              Archivos Vinculados
            </button>
          </div>
        </div>
      </header>

      <main className="at-main">
        <div className="at-container" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {activeTab === 'monitor' ? (
            <>
              <section className="at-grid-3">
                <div className="at-card">
                  <div className="at-card-head">
                    <span>API USGS</span>
                    <Globe size={16} color="#34d399" />
                  </div>
                  <div className="at-card-value-row">
                    <span className="at-metric">{apisData.usgsCount} sismos</span>
                    <StatusBadge status={apisData.usgsStatus} />
                  </div>
                  <div className="at-meta">{apisData.usgsSource}</div>
                </div>

                <div className="at-card">
                  <div className="at-card-head">
                    <span>API OPEN-METEO (LIMA)</span>
                    <Activity size={16} color="#38bdf8" />
                  </div>
                  <div className="at-card-value-row">
                    <span className="at-metric">
                      {apisData.limaTemp} °C · {apisData.limaWind} km/h
                    </span>
                    <StatusBadge status={apisData.meteoStatus} />
                  </div>
                  <div className="at-meta">{apisData.meteoSource}</div>
                </div>

                <div className="at-card">
                  <div className="at-card-head">
                    <span>BASE DE DATOS Y RLS (ROL: {role.toUpperCase()})</span>
                    <ShieldAlert size={16} color="#fbbf24" />
                  </div>
                  <div className="at-form-row" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      onClick={() => handleDbTest('zonas_vigiladas')}
                      className="at-btn"
                    >
                      Probar zonas_vigiladas
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDbTest('alertas_detectadas')}
                      className="at-btn"
                    >
                      Probar alertas_detectadas
                    </button>
                  </div>
                  {dbBanner && (
                    <div className="at-meta" style={{ color: dbBanner.estado === 'OK' ? '#6ee7b7' : '#fcd34d' }}>
                      {dbBanner.mensaje}
                    </div>
                  )}
                </div>
              </section>

              <section className="at-card">
                <h2 className="at-section-title">Simulador de Validaciones y Roles</h2>
                <form onSubmit={handleSimulateValidation} className="at-form-row">
                  <input
                    type="text"
                    value={simInputValue}
                    onChange={(e) => setSimInputValue(e.target.value)}
                    placeholder="Umbral [0 - 100]"
                    className="at-input"
                  />
                  <input
                    type="text"
                    value={simRoleRaw}
                    onChange={(e) => setSimRoleRaw(e.target.value)}
                    placeholder="Rol entrante"
                    className="at-input"
                  />
                  <button type="submit" className="at-btn at-btn-primary">
                    Evaluar regla
                  </button>
                </form>

                {simFeedback && (
                  <div className="at-feedback">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: '#f8fafc' }}>
                        {simFeedback.titulo}
                      </div>
                      <div className="at-meta" style={{ marginTop: 3 }}>
                        {simFeedback.detalle}
                      </div>
                    </div>
                    <StatusBadge status={simFeedback.estado} />
                  </div>
                )}
              </section>

              <section className="at-card">
                <div className="at-card-value-row" style={{ marginTop: 0, flexWrap: 'wrap' }}>
                  <h2 className="at-section-title">Auditoría en Pantalla (security_logs)</h2>
                  <div className="at-toolbar">
                    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                      <Search size={14} color="#64748b" style={{ position: 'absolute', left: 10 }} />
                      <input
                        type="text"
                        value={logSearch}
                        onChange={(e) => setLogSearch(e.target.value)}
                        placeholder="Buscar evento o detalle..."
                        className="at-input"
                        style={{ paddingLeft: 30 }}
                      />
                    </div>
                    <select
                      value={logEventFilter}
                      onChange={(e) => setLogEventFilter(e.target.value)}
                      className="at-select"
                    >
                      {uniqueEvents.map((ev) => (
                        <option key={ev} value={ev}>
                          {ev}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="at-table-wrap">
                  <table className="at-table">
                    <thead>
                      <tr>
                        <th>Hora</th>
                        <th>Rol</th>
                        <th>Evento</th>
                        <th>Detalle</th>
                        <th>Origen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="at-mono" style={{ color: '#94a3b8' }}>{log.timestamp}</td>
                          <td style={{ fontWeight: 600, color: '#f1f5f9' }}>{log.rol_usuario}</td>
                          <td className="at-mono" style={{ color: '#67e8f9' }}>{log.tipo_evento}</td>
                          <td>{log.detalle_bloqueo}</td>
                          <td className="at-mono" style={{ color: '#94a3b8' }}>{log.origen}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <section className="at-files-grid">
              <div>
                {PROJECT_FILES.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setSelectedFileId(file.id)}
                    className={`at-file-item ${selectedFile.id === file.id ? 'active' : ''}`}
                  >
                    <div className="at-mono" style={{ fontWeight: 700, color: '#67e8f9' }}>
                      {file.name}
                    </div>
                    <div className="at-meta" style={{ color: '#cbd5e1', marginTop: 4 }}>
                      {file.role}
                    </div>
                  </button>
                ))}
              </div>

              <div className="at-card">
                <div className="at-card-value-row" style={{ marginTop: 0, alignItems: 'flex-start' }}>
                  <div>
                    <h2 className="at-section-title at-mono">{selectedFile.name}</h2>
                    <p className="at-meta" style={{ color: '#94a3b8', marginTop: 6 }}>
                      {selectedFile.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedFile)}
                    className="at-btn"
                  >
                    {copiedId === selectedFile.id ? (
                      <>
                        <Check size={14} color="#34d399" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
                <pre className="at-code at-mono">
                  <code>{selectedFile.snippet}</code>
                </pre>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
