import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

export default function SimpleBarChart({ data, tipo = 'barras' }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-72 flex items-center justify-center text-slate-400 text-sm border border-dashed border-slate-300">
        No hay ítems registrados en este inventario para graficar.
      </div>
    );
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        {tipo === 'lineas' ? (
          <LineChart data={data} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="nombre" tick={{ fontSize: 12, fill: '#0a192f' }} />
            <YAxis tick={{ fontSize: 12, fill: '#0a192f' }} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="stock"
              name="Stock Actual"
              stroke="#0a192f"
              strokeWidth={3}
              dot={{ r: 6, fill: '#1d4ed8' }}
              activeDot={{ r: 8 }}
            />
            <Line
              type="monotone"
              dataKey="valorTotal"
              name="Valor Total (Bs)"
              stroke="#2563eb"
              strokeWidth={2}
              dot={{ r: 5 }}
            />
          </LineChart>
        ) : (
          <BarChart data={data} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="nombre" tick={{ fontSize: 12, fill: '#0a192f' }} />
            <YAxis tick={{ fontSize: 12, fill: '#0a192f' }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="stock" name="Cantidad en Stock" fill="#0a192f" radius={[4, 4, 0, 0]} />
            <Bar dataKey="valorTotal" name="Valor Inventario (Bs)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}