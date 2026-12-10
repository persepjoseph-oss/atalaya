import { useState } from 'react';
import { crearAlerta, mensajesDeError } from '../../services/alertasService';

const VACIO = { zonaId: '', magnitud: '', profundidad: '', severidad: '', estado: '' };

function validar(f) {
  const e = [];
  const mag = Number(f.magnitud);
  const prof = Number(f.profundidad);
  if (f.zonaId === '') e.push('Elige la zona donde se detectó el sismo.');
  if (f.magnitud === '' || Number.isNaN(mag) || mag < 0 || mag > 10) e.push('La magnitud debe ser un número entre 0 y 10.');
  if (f.profundidad === '' || Number.isNaN(prof) || prof < 0) e.push('La profundidad debe ser un número en km, mayor o igual a 0.');
  if (!f.severidad) e.push('Elige la severidad.');
  if (!f.estado) e.push('Elige el estado.');
  return e;
}

export default function FormAlerta({ zonas, niveles, estados, onCreada }) {
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState([]);
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);

  const sinZonas = zonas.length === 0;
  const cambiar = (e) => setF({ ...f, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setOk('');
    const errs = validar(f);
    setErrores(errs);
    if (errs.length) return;
    setEnviando(true);
    try {
      await crearAlerta(f);
      setOk('Alerta registrada.');
      setF(VACIO);
      onCreada();
    } catch (err) {
      setErrores(mensajesDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="al-form" onSubmit={enviar} noValidate>
      {sinZonas && (
        <p className="al-vacio al-ancho">No hay zonas registradas. Registra una zona antes de crear alertas.</p>
      )}
      <label>Zona
        <select name="zonaId" value={f.zonaId} onChange={cambiar} disabled={sinZonas}>
          <option value="">Selecciona una zona</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>{z.ubicacion ? `${z.nombre} (${z.ubicacion})` : z.nombre}</option>
          ))}
        </select>
      </label>
      <label>Magnitud (0–10)
        <input name="magnitud" type="number" step="0.1" value={f.magnitud} onChange={cambiar} />
      </label>
      <label>Profundidad (km)
        <input name="profundidad" type="number" step="0.1" value={f.profundidad} onChange={cambiar} />
      </label>
      <label>Severidad
        <select name="severidad" value={f.severidad} onChange={cambiar}>
          <option value="">Selecciona</option>
          {niveles.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>Estado
        <select name="estado" value={f.estado} onChange={cambiar}>
          <option value="">Selecciona</option>
          {estados.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <button type="submit" disabled={enviando || sinZonas}>{enviando ? 'Registrando…' : 'Registrar alerta'}</button>

      {errores.length > 0 && (
        <ul className="al-errores" role="alert">{errores.map((m) => <li key={m}>{m}</li>)}</ul>
      )}
      {ok && <p className="al-ok" role="status">{ok}</p>}
    </form>
  );
}
