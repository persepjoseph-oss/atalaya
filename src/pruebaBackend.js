// Pruebas de desarrollo de Atalaya. NO incluir en la versión final ni en la exposición.
// Uso desde la consola del navegador:
//   await atalayaTest.correr()                       -> corre todo con la sesión actual
//   await atalayaTest.login('correo', 'contraseña')  -> inicia sesión y corre todo
//   await atalayaTest.logout()                       -> cierra sesión (Visitante) y corre todo

import { supabase } from './database/supaBaseClient';
import {
  obtenerRolSesionActual,
  obtenerZonas,
  crearZona,
  obtenerAlertas,
  crearAlerta,
  marcarAlertaRevisada,
  obtenerSecurityLogs,
} from './database/queries';
import {
  obtenerSismosUSGS,
  obtenerClimaOpenMeteo,
  obtenerClimaDeZonas,
  evaluarAlertasContraZonas,
  filtrarAlertasNuevas,
  distanciaKm,
} from './services/apisExternas';
import {
  esNumeroValido,
  validarNombreZona,
  validarCoordenadasZona,
  validarZonaCompleta,
} from './security/validator';
import { normalizarRol, exigirOperador } from './security/roles';

// ---- Opciones ---------------------------------------------------------------
const NOMBRE_ZONA_PRUEBA = 'Zona Prueba Los Olivos';
const GUARDAR_ALERTAS = true; // Como Operador: guarda las alertas candidatas en la base.
const MARCAR_REVISADA = true; // Como Operador: marca una alerta como revisada.

const prueba = (nombre, ok) => console.log(ok ? '✅' : '❌', nombre);

// Un error cuenta como "bloqueado por la base" solo si es de permisos / RLS.
// Un error de red (Failed to fetch) NO cuenta: no demuestra nada sobre las políticas.
const esErrorRLS = (error) =>
  !!error &&
  (error.code === '42501' || /row-level security|permission denied/i.test(error.message ?? ''));

// ¿Responde Supabase? Si no hay conexión, las pruebas de base de datos se omiten.
async function haySupabase() {
  const { error } = await supabase.from('zonas_vigiladas').select('id_zonas').limit(1);
  return !(error && /failed to fetch|networkerror|load failed/i.test(error.message ?? ''));
}

// ---- A. Pruebas locales (no usan red ni base de datos) ---------------------
function pruebasLocales() {
  // Validador
  prueba('Nombre normal se acepta', validarNombreZona('Av. Lima, 123').valido === true);
  prueba('<script> se bloquea', validarNombreZona('<script>alert(1)</script>').codigoError === 'PATRON_PELIGROSO');
  prueba('Intento SQL se bloquea', validarNombreZona('Zona; DROP TABLE x').codigoError === 'PATRON_PELIGROSO');
  prueba('Nombre de 1 letra se rechaza', validarNombreZona('A').codigoError === 'LONGITUD_INVALIDA');
  prueba('Nombre numérico se rechaza', validarNombreZona(123).codigoError === 'INPUT_INVALIDO');
  prueba('[] no es número', esNumeroValido([]) === false);
  prueba("'1e3' no es número", esNumeroValido('1e3') === false);
  prueba("'0x10' no es número", esNumeroValido('0x10') === false);
  prueba('true no es número', esNumeroValido(true) === false);
  prueba("'12.5' sí es número", esNumeroValido('12.5') === true);
  prueba('Latitud 95 se rechaza', validarCoordenadasZona({ latitud: 95, longitud: 0 }).codigoError === 'RANGO_INVALIDO');
  prueba('Sin argumentos no se cae', validarCoordenadasZona(undefined).valido === false);

  const zonaOk = validarZonaCompleta({ nombre: 'Lima', amenaza: 'Sismo', latitud: '-12.04', longitud: -77.03, mag_minima: 4 });
  prueba('Zona completa válida', zonaOk.valido && zonaOk.valor.amenaza === 'sismo' && zonaOk.valor.latitud === -12.04);
  prueba('Amenaza inválida', validarZonaCompleta({ nombre: 'Lima', amenaza: 'ovni', latitud: 0, longitud: 0 }).codigoError === 'AMENAZA_INVALIDA');
  prueba('Umbral fuera de rango', validarZonaCompleta({ nombre: 'Lima', amenaza: 'sismo', latitud: 0, longitud: 0, mag_minima: 15 }).codigoError === 'RANGO_INVALIDO');

  // Roles
  prueba("'operador' en minúscula cae a Visitante", normalizarRol('operador') === 'Visitante');
  prueba('Visitante denegado', exigirOperador('Visitante', 'prueba').permitido === false);
  prueba('Operador permitido', exigirOperador('Operador', 'prueba').permitido === true);

  // Distancias
  prueba('Lima–Callao < 20 km', distanciaKm(-12.0464, -77.0428, -12.0566, -77.1181) < 20);
  prueba('Lima–Tokio > 15000 km', distanciaKm(-12.04, -77.03, 35.68, 139.69) > 15000);

  // Evaluación de alertas con datos inventados
  const zonas = [{ id_zonas: 1, nombre_zona: 'Lima', latitud: -12.04, longitud: -77.03, mag_minima: 4, tem_minima: 10, viento_maximo: 60, activo: true }];
  const sismos = [
    { tipo_amenaza: 'sismo', valor_medido: 5.0, latitud: -12.5, longitud: -77.2, lugar: 'Cerca de Lima', fuente: 'USGS' },
    { tipo_amenaza: 'sismo', valor_medido: 6.0, latitud: 35.7, longitud: 139.7, lugar: 'Tokio', fuente: 'USGS' },
    { tipo_amenaza: 'sismo', valor_medido: 3.0, latitud: -12.1, longitud: -77.0, lugar: 'Débil', fuente: 'USGS' },
  ];
  const climas = [{ zona: zonas[0], clima: { temperatura_c: 8, viento_kmh: 80, fuente: 'Open-Meteo' } }];

  const cand = evaluarAlertasContraZonas({ zonas, sismos, climasPorZona: climas });
  prueba('Solo 1 sismo (cercano y fuerte)', cand.filter((a) => a.tipo_amenaza === 'sismo').length === 1);
  prueba('Alerta de temperatura (8 ≤ 10)', cand.some((a) => a.tipo_amenaza === 'temperatura'));
  prueba('Alerta de viento (80 ≥ 60)', cand.some((a) => a.tipo_amenaza === 'tormenta'));

  const existentes = [{ id_zonas: 1, tipo_amenaza: 'temperatura', valor_medido: 7.9, detectado_en: new Date().toISOString() }];
  const nuevas = filtrarAlertasNuevas(cand, existentes);
  prueba('No repite la alerta de temperatura', !nuevas.some((a) => a.tipo_amenaza === 'temperatura'));
  prueba('Deja pasar las demás', nuevas.length === cand.length - 1);
}

// ---- B. APIs externas (necesitan internet, no necesitan Supabase) ----------
async function pruebasApis() {
  // limite alto y 7 días para tener más posibilidades de sismos cerca de la zona de prueba
  const sismos = await obtenerSismosUSGS({ minMagnitud: 2.5, limite: 300, horasAtras: 168 });
  prueba('USGS responde', sismos.ok === true);
  prueba('USGS trae eventos', sismos.ok && sismos.data.length > 0);
  if (sismos.ok) console.log('   Sismos recibidos:', sismos.data.length);

  const clima = await obtenerClimaOpenMeteo({ latitud: -12.0464, longitud: -77.0428 });
  prueba('Open-Meteo responde', clima.ok === true);
  prueba(
    'Temperatura plausible (-50 a 60)',
    clima.ok && clima.data.temperatura_c > -50 && clima.data.temperatura_c < 60
  );
  if (clima.ok) console.log('   Lima ahora:', clima.data.temperatura_c, '°C,', clima.data.viento_kmh, 'km/h');

  const malo = await obtenerClimaOpenMeteo({ latitud: 'abc', longitud: 0 });
  prueba('Coordenadas inválidas rechazadas', malo.ok === false && malo.codigoError === 'COORDENADAS_INVALIDAS');

  return sismos;
}

// ---- C. Base de datos, roles y RLS (necesitan Supabase) --------------------
async function pruebasBaseDatos(sismos) {
  if (!(await haySupabase())) {
    console.warn(
      '⛔ Sin conexión con Supabase (ERR_NAME_NOT_RESOLVED). Se omiten las pruebas de base de datos.\n' +
      '   Revisa VITE_SUPABASE_URL en el .env y que el proyecto no esté pausado; luego reinicia npm run dev.'
    );
    return;
  }

  const rol = await obtenerRolSesionActual();
  console.log('Rol actual:', rol);

  const zonas0 = await obtenerZonas();
  prueba('Lectura de zonas', zonas0.ok === true);
  const alertas0 = await obtenerAlertas();
  prueba('Lectura de alertas', alertas0.ok === true);

  if (rol !== 'Operador') {
    // ---- Visitante -----------------------------------------------------------
    const res = await crearZona({ nombre: NOMBRE_ZONA_PRUEBA, latitud: -11.99, longitud: -77.07 }, rol);
    prueba('Visitante: crearZona denegado por el código', res.ok === false && res.codigoError === 'ACCESO_DENEGADO');

    const { error: errZona } = await supabase.from('zonas_vigiladas').insert({
      nombre_zona: 'Intento directo', latitud: 0, longitud: 0, mag_minima: 1, tem_minima: 0, viento_maximo: 10,
    });
    prueba('Visitante: la base (RLS) bloquea un insert directo en zonas', esErrorRLS(errZona));

    const { error: errAlerta } = await supabase.from('alertas_detectadas').insert({
      tipo_amenaza: 'sismo', valor_medido: 5, nivel_riesgo: 'alto',
    });
    prueba('Visitante: la base (RLS) bloquea un insert directo en alertas', esErrorRLS(errAlerta));

    const logs = await obtenerSecurityLogs({ limite: 5 }, rol);
    prueba('Visitante: obtenerSecurityLogs denegado por el código', logs.ok === false);

    // Correcto si la base le niega el permiso (error) o si no le devuelve ninguna fila.
    const { data: logsDirectos, error: errLogs } = await supabase.from('security_logs').select('*').limit(5);
    prueba(
      'Visitante: la base no le muestra ningún log',
      esErrorRLS(errLogs) || (!errLogs && Array.isArray(logsDirectos) && logsDirectos.length === 0)
    );

    const { error: errFalso } = await supabase.from('security_logs').insert({
      rol_usuario: 'Operador', tipo_evento: 'ERROR_SISTEMA', detalle_bloqueo: 'log falsificado',
    });
    prueba("Visitante: no puede falsificar un log como 'Operador'", esErrorRLS(errFalso));

    console.log('ℹ️  Inicia sesión como Operador para probar el resto: atalayaTest.login(correo, contraseña)');
    return;
  }

  // ---- Operador --------------------------------------------------------------
  prueba('Sesión con rol Operador', rol === 'Operador');

  // La zona de prueba se crea una sola vez. Umbrales extremos para forzar alertas:
  //   tem_minima 60  -> alerta si la temperatura es <= 60 °C (siempre)
  //   viento_maximo 0 -> alerta si el viento es >= 0 km/h (siempre)
  let zona = zonas0.ok ? zonas0.data.find((z) => z.nombre_zona === NOMBRE_ZONA_PRUEBA) : null;
  if (!zona) {
    const res = await crearZona({
      nombre: NOMBRE_ZONA_PRUEBA,
      latitud: -11.9912,
      longitud: -77.0705,
      mag_minima: 2.5,
      tem_minima: 60,
      viento_maximo: 0,
    }, rol);
    prueba('Operador: crearZona', res.ok === true);
    zona = res.data;
  } else {
    console.log('ℹ️  La zona de prueba ya existe, no se crea otra.');
  }

  const resInvalida = await crearZona({ nombre: '<b>x</b>', latitud: 0, longitud: 0 }, rol);
  prueba('Operador: una zona inválida igual se rechaza', resInvalida.ok === false);

  const zonas = await obtenerZonas({ soloActivas: true });
  prueba('Operador: lee zonas activas', zonas.ok === true);

  const climas = zonas.ok ? await obtenerClimaDeZonas(zonas.data, rol) : [];
  prueba('Clima obtenido para las zonas', climas.length > 0);

  const candidatas = evaluarAlertasContraZonas({
    zonas: zonas.ok ? zonas.data : [],
    sismos: sismos?.ok ? sismos.data : [],
    climasPorZona: climas,
  });
  console.log('   Candidatas:', candidatas.length, candidatas);

  const existentes = await obtenerAlertas({ limite: 200 });
  const nuevas = filtrarAlertasNuevas(candidatas, existentes.ok ? existentes.data : []);
  console.log('   Nuevas (sin duplicar):', nuevas.length);

  if (GUARDAR_ALERTAS) {
    for (const { meta, ...alerta } of nuevas) {
      const r = await crearAlerta(alerta, rol);
      prueba(`Operador: crearAlerta (${alerta.tipo_amenaza}, ${alerta.nivel_riesgo})`, r.ok === true);
    }

    const despues = await obtenerAlertas({ limite: 200 });
    const otraVez = filtrarAlertasNuevas(candidatas, despues.ok ? despues.data : []);
    prueba('Una segunda pasada no repite alertas', otraVez.length === 0);

    if (MARCAR_REVISADA) {
      const pendientes = await obtenerAlertas({ soloNoRevisadas: true, limite: 1 });
      if (pendientes.ok && pendientes.data.length > 0) {
        const r = await marcarAlertaRevisada(pendientes.data[0].id_alertas, true, rol);
        prueba('Operador: marcarAlertaRevisada', r.ok === true);
      }
    }
  }

  // Alertas: solo se puede cambiar "revisado" (permiso por columna)
  const unaAlerta = await obtenerAlertas({ limite: 1 });
  if (unaAlerta.ok && unaAlerta.data.length > 0) {
    const { error } = await supabase
      .from('alertas_detectadas')
      .update({ valor_medido: 999 })
      .eq('id_alertas', unaAlerta.data[0].id_alertas);
    prueba('Nadie puede editar otra columna de una alerta (solo "revisado")', esErrorRLS(error));
  }

  // Logs: el Operador los lee, pero nadie los edita ni los borra
  const logs = await obtenerSecurityLogs({ limite: 10 }, rol);
  prueba('Operador: lee security_logs', logs.ok === true);
  if (logs.ok) {
    console.table(logs.data.map((l) => ({
      rol: l.rol_usuario,
      evento: l.tipo_evento,
      detalle: String(l.detalle_bloqueo).slice(0, 60),
      fecha: l.fecha_evento,
    })));

    if (logs.data.length > 0) {
      const id = logs.data[0].id_security;
      const { error: errUpd } = await supabase.from('security_logs').update({ detalle_bloqueo: 'manipulado' }).eq('id_security', id);
      prueba('Nadie puede editar un log', esErrorRLS(errUpd));
      const { error: errDel } = await supabase.from('security_logs').delete().eq('id_security', id);
      prueba('Nadie puede borrar un log', esErrorRLS(errDel));
    }
  }
}

// ---- Ejecución --------------------------------------------------------------
export async function ejecutarPruebasAtalaya() {
  console.group('=== PRUEBAS ATALAYA ===');

  console.group('A. Locales (sin red)');
  pruebasLocales();
  console.groupEnd();

  console.group('B. APIs externas');
  let sismos = null;
  try {
    sismos = await pruebasApis();
  } catch (e) {
    console.error('❌ Error inesperado en pruebas de APIs:', e);
  }
  console.groupEnd();

  console.group('C. Base de datos, roles y RLS');
  try {
    await pruebasBaseDatos(sismos);
  } catch (e) {
    console.error('❌ Error inesperado en pruebas de base de datos:', e);
  }
  console.groupEnd();

  console.groupEnd();
}

// Solo existe en desarrollo (npm run dev); en producción no se expone nada.
if (import.meta.env.DEV) {
  window.atalayaTest = {
    login: async (email, password) => {
      const res = await supabase.auth.signInWithPassword({ email, password });
      console.log('Login:', res.error ? `❌ ${res.error.message}` : '✅ sesión iniciada');
      await ejecutarPruebasAtalaya();
    },
    logout: async () => {
      await supabase.auth.signOut();
      console.log('Sesión cerrada (Visitante)');
      await ejecutarPruebasAtalaya();
    },
    correr: ejecutarPruebasAtalaya,
  };
}
