import { useState } from 'react';
import { AMENAZAS_VALIDAS, RANGOS_FISICOS } from '../../security/validator';
import { crearAlerta, mensajeDeError } from '../../services/alertasService';
import { NIVELES_RIESGO, etiquetaNivel } from './helpers';

const VACIO = { zonaId: '', tipoAmenaza: '', valorMedido: '', nivelRiesgo: '' };
const VALOR_MIN = -100; // mismos límites que valida queries.js
const VALOR_MAX = 10000;

const r = RANGOS_FISICOS;
const rango = (x) => `${x.min} a ${x.max}`;
const REFERENCIA = {
  sismo: `Magnitud (referencia ${rango(r.mag_minima)})`,
  terremoto: `Magnitud (referencia ${rango(r.mag_minima)})`,
  tormenta: `Viento en km/h (referencia ${rango(r.viento_maximo)})`,
  huracan: `Viento en km/h (referencia ${rango(r.viento_maximo)})`,
  temperatura: `Temperatura en °C (referencia ${rango(r.tem_minima)})`,
};

function validar(f) {
  const e = [];
  const valor = Number(f.valorMedido);
  if (f.zonaId === '') e.push('Elige la zona donde se detectó la alerta.');
  if (!f.tipoAmenaza) e.push('Elige el tipo de amenaza.');
  if (f.valorMedido === '' || !Number.isFinite(valor) || valor < VALOR_MIN || valor > VALOR_MAX) {
    e.push(`El valor medido debe ser un número entre ${VALOR_MIN} y ${VALOR_MAX}.`);
  }
  if (!f.nivelRiesgo) e.push('Elige el nivel de riesgo.');
  return e;
}

export default function FormAlerta({ zonas, onCreada }) {
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState([]);
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);

  const zonasActivas = zonas.filter((z) => z.activo);
  const sinZonas = zonasActivas.length === 0;
  const cambiar = (e) => setF({ ...f, [e.target.name]: e.target.value });
  const limpiar = () => { setF(VACIO); setErrores([]); setOk(''); };

  const enviar = async (e) => {
    e.preventDefault();
    setOk('');
    const errs = validar(f);
    setErrores(errs);
    if (errs.length) return;
    setEnviando(true);
    try {
      await crearAlerta({ ...f, valorMedido: Number(f.valorMedido) });
      setOk('Alerta registrada.');
      setF(VACIO);
      onCreada();
    } catch (err) {
      setErrores([mensajeDeError(err)]);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="al-form" onSubmit={enviar} noValidate>
      {sinZonas && <p className="al-vacio al-ancho">No hay zonas activas. Registra una zona antes de crear alertas.</p>}
      <label>Zona / ubicación
        <select name="zonaId" value={f.zonaId} onChange={cambiar} disabled={sinZonas}>
          <option value="">Selecciona una zona</option>
          {zonasActivas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
        </select>
      </label>
      <div className="al-campo">
        <label>Tipo de amenaza
          <select name="tipoAmenaza" value={f.tipoAmenaza} onChange={cambiar}>
            <option value="">Selecciona tipo de amenaza</option>
            {AMENAZAS_VALIDAS.map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <div className="al-chips">
          {AMENAZAS_VALIDAS.map((a) => (
            <button key={a} type="button" className={f.tipoAmenaza === a ? 'al-chip al-chip-on' : 'al-chip'} onClick={() => setF({ ...f, tipoAmenaza: a })}>
              {a}
            </button>
          ))}
        </div>
      </div>
      <label>Valor medido
        <input name="valorMedido" type="number" step="any" placeholder="Ingrese valor (ej. -22.9, 7.0, 67)" value={f.valorMedido} onChange={cambiar} />
        {REFERENCIA[f.tipoAmenaza] && <small className="al-sub">{REFERENCIA[f.tipoAmenaza]}</small>}
      </label>
      <div className="al-campo">
        <label>Nivel de riesgo
          <select name="nivelRiesgo" value={f.nivelRiesgo} onChange={cambiar}>
            <option value="">Seleccionar nivel</option>
            {NIVELES_RIESGO.map((n) => <option key={n} value={n}>{etiquetaNivel(n)}</option>)}
          </select>
        </label>
        <div className="al-leyenda">
          {NIVELES_RIESGO.map((n) => <span key={n}><i className={`al-punto al-p-${n}`} /> {etiquetaNivel(n)}</span>)}
        </div>
      </div>
      <div className="al-botones">
        <button type="submit" className="al-primario" disabled={enviando || sinZonas}>{enviando ? 'Registrando…' : '+ Registrar alerta'}</button>
        <button type="button" className="al-btn" onClick={limpiar}>Limpiar campos</button>
      </div>
      {errores.length > 0 && <ul className="al-errores" role="alert">{errores.map((m) => <li key={m}>{m}</li>)}</ul>}
      {ok && <p className="al-ok" role="status">{ok}</p>}
    </form>
  );
}
