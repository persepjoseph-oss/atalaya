import { Bar, BarChart, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { etiquetaNivel, haceCuanto, nivelPromedio } from './helpers';

const TEXTO = '#E8EEF8';
const TOOLTIP = { contentStyle: { background: '#0F1A2D', border: '1px solid #2A3A57' }, itemStyle: { color: TEXTO }, labelStyle: { color: TEXTO } };
const PALETA = ['#3B82F6', '#22B8CF', '#20A57A', '#6D5BE0', '#8DA0B8'];
const MAX_ZONAS = 8; // el resto se agrupa para que siga legible con muchas zonas

export default function GraficosAlertas({ alertas, zonas }) {
  const conteo = {};
  alertas.forEach((a) => { conteo[a.zonaNombre] = (conteo[a.zonaNombre] ?? 0) + 1; });
  let porZona = Object.entries(conteo).map(([nombre, total]) => ({ nombre, total })).sort((x, y) => y.total - x.total);
  if (porZona.length > MAX_ZONAS) {
    const resto = porZona.slice(MAX_ZONAS).reduce((s, z) => s + z.total, 0);
    porZona = [...porZona.slice(0, MAX_ZONAS), { nombre: 'Otras zonas', total: resto }];
  }

  const pend = alertas.filter((a) => a.estado === 'pendiente');
  const porEstado = [
    { nombre: 'Pendiente', total: pend.length, color: '#EF6461' },
    { nombre: 'Revisada', total: alertas.length - pend.length, color: '#20A57A' },
  ];
  const total = alertas.length;
  const prom = nivelPromedio(alertas);
  const activas = zonas.filter((z) => z.activo).length;
  const masAntigua = pend.length ? haceCuanto(pend.map((a) => a.fecha).sort()[0]) : '—';

  return (
    <div className="al-graficos">
      <section className="al-tarjeta">
        <h3>Alertas por zona · total acumulado</h3>
        {total === 0 ? <p className="al-vacio">Aún no hay alertas para graficar.</p> : (
          <ResponsiveContainer width="100%" height={Math.max(200, porZona.length * 38 + 30)}>
            <BarChart data={porZona} layout="vertical" margin={{ left: 4, right: 28 }}>
              <XAxis type="number" allowDecimals={false} tick={{ fill: TEXTO }} stroke="#2A3A57" />
              <YAxis type="category" dataKey="nombre" width={110} tick={{ fill: TEXTO, fontSize: 12 }} stroke="#2A3A57" />
              <Tooltip {...TOOLTIP} cursor={{ fill: 'rgba(255,255,255,.05)' }} />
              <Bar dataKey="total" name="Alertas" radius={[0, 4, 4, 0]}>
                {porZona.map((z, i) => <Cell key={z.nombre} fill={PALETA[i % PALETA.length]} />)}
                <LabelList dataKey="total" position="right" fill={TEXTO} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </section>

      <section className="al-tarjeta">
        <h3>Alertas por estado</h3>
        <div className="al-donut">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={total ? porEstado : [{ nombre: 'Sin alertas', total: 1, color: '#2A3A57' }]} dataKey="total" nameKey="nombre" innerRadius={62} outerRadius={88} stroke="none">
                {(total ? porEstado : [{ nombre: 'x', color: '#2A3A57' }]).map((e) => <Cell key={e.nombre} fill={e.color} />)}
              </Pie>
              <Tooltip {...TOOLTIP} />
            </PieChart>
          </ResponsiveContainer>
          <div className="al-donut-centro"><strong>{total}</strong><span>Total alertas</span></div>
        </div>
        <div className="al-leyenda al-centro">
          {porEstado.map((e) => <span key={e.nombre}><i className="al-punto" style={{ background: e.color }} /> {e.nombre} ({e.total})</span>)}
        </div>
      </section>

      <section className="al-tarjeta">
        <h3>Métricas clave · estado del sistema</h3>
        <div className="al-metrica"><span>Nivel de riesgo promedio</span><strong>{prom ? etiquetaNivel(prom) : '—'}</strong></div>
        <div className="al-metrica"><span>Zonas activas</span><strong>{activas} de {zonas.length}</strong></div>
        <div className="al-metrica"><span>Alerta pendiente más antigua</span><strong>{masAntigua}</strong></div>
      </section>
    </div>
  );
}
