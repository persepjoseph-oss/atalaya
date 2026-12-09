import { useState } from 'react';
import { crearAlerta, mensajesDeError } from '../../services/alertasService';

export const SEVERIDADES = ['baja', 'media', 'alta', 'critica'];
export const ESTADOS = ['activa', 'en revision', 'cerrada'];
const VACIO = { zona_id: '', magnitud: '', profundidad: '', severidad: 'media', estado: 'activa' };

function validar(f) {
  const e = [];
  const mag = Number(f.magnitud);
  const prof = Number(f.profundidad);
  if (f.zona_id === '') e.push('Elige la zona donde se detectó el sismo.');
  if (f.magnitud === '' || Number.isNaN(mag) || mag < 0 || mag > 10) e.push('La magnitud debe ser un número entre 0 y 10.');
  if (f.profundidad === '' || Number.isNaN(prof) || prof < 0) e.push('La profundidad debe ser un número en km, mayor o igual a 0.');
  return e;
}

export default function FormAlerta({ zonas, onCreada }) {
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState([]);
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => setF({ ...f, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setOk('');
    const errs = validar(f);
    setErrores(errs);
    if (errs.length) return;
    setEnviando(true);
    try {
      await crearAlerta({
        zona_id: Number.isNaN(Number(f.zona_id)) ? f.zona_id : Number(f.zona_id),
        magnitud: Number(f.magnitud),
        profundidad: Number(f.profundidad),
        severidad: f.severidad,
        estado: f.estado,
      });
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
      <label>Zona
        <select name="zona_id" value={f.zona_id} onChange={cambiar}>
          <option value="">Selecciona una zona</option>
          {zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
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
          {SEVERIDADES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>Estado
        <select name="estado" value={f.estado} onChange={cambiar}>
          {ESTADOS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <button type="submit" disabled={enviando}>{enviando ? 'Registrando…' : 'Registrar alerta'}</button>

      {errores.length > 0 && (
        <ul className="al-errores" role="alert">{errores.map((m) => <li key={m}>{m}</li>)}</ul>
      )}
      {ok && <p className="al-ok" role="status">{ok}</p>}
    </form>
  );
}
