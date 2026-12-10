import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const TINTA = '#14202B';
const COLORES = ['#A32D22', '#8A5A00', '#1F6B5C', '#17475A', '#5B3F8C', '#6B6B6B'];
const MAX_ZONAS = 10; // el resto se agrupa para que el gráfico siga legible con muchas zonas

const contar = (alertas, campo) => {
  const m = {};
  alertas.forEach((a) => { m[a[campo]] = (m[a[campo]] ?? 0) + 1; });
  return Object.entries(m).map(([nombre, total]) => ({ nombre, total })).sort((x, y) => y.total - x.total);
};

export default function GraficosAlertas({ alertas }) {
  if (alertas.length === 0) return <p className="al-vacio">Aún no hay alertas para graficar.</p>;

  let porZona = contar(alertas, 'zonaNombre');
  if (porZona.length > MAX_ZONAS) {
    const resto = porZona.slice(MAX_ZONAS).reduce((s, z) => s + z.total, 0);
    porZona = [...porZona.slice(0, MAX_ZONAS), { nombre: 'Otras zonas', total: resto }];
  }
  const porEstado = contar(alertas, 'estado');

  return (
    <div className="al-graficos">
      <figure>
        <figcaption>Alertas por zona</figcaption>
        <ResponsiveContainer width="100%" height={Math.max(220, porZona.length * 34 + 40)}>
          <BarChart data={porZona} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#B9C4C0" />
            <XAxis type="number" allowDecimals={false} tick={{ fill: TINTA }} />
            <YAxis type="category" dataKey="nombre" width={130} tick={{ fill: TINTA, fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="total" name="Alertas" fill="#17475A" radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </figure>
      <figure>
        <figcaption>Alertas por estado</figcaption>
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie data={porEstado} dataKey="total" nameKey="nombre" innerRadius={55} outerRadius={90} label={{ fill: TINTA }}>
              {porEstado.map((e, i) => <Cell key={e.nombre} fill={COLORES[i % COLORES.length]} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </figure>
    </div>
  );
}
