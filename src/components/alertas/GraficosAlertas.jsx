import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const COLORES_ESTADO = ['#C0392B', '#D9A441', '#3E8E7E', '#5B6B7F'];

const contar = (alertas, campo) => {
  const m = {};
  alertas.forEach((a) => { m[a[campo]] = (m[a[campo]] ?? 0) + 1; });
  return Object.entries(m).map(([nombre, total]) => ({ nombre, total }));
};

export default function GraficosAlertas({ alertas }) {
  if (alertas.length === 0) return <p className="al-vacio">Aún no hay alertas para graficar.</p>;
  const porZona = contar(alertas, 'zonaNombre');
  const porEstado = contar(alertas, 'estado');

  return (
    <div className="al-graficos">
      <figure>
        <figcaption>Alertas por zona</figcaption>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={porZona}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="nombre" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="total" name="Alertas" fill="#1F4E5F" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </figure>
      <figure>
        <figcaption>Alertas por estado</figcaption>
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={porEstado} dataKey="total" nameKey="nombre" innerRadius={55} outerRadius={90} label>
              {porEstado.map((e, i) => <Cell key={e.nombre} fill={COLORES_ESTADO[i % COLORES_ESTADO.length]} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </figure>
    </div>
  );
}
