// [ETIQUETA: LIBRERÍAS E ICONOS SIDEBAR | Importa React y los iconos de lucide-react para cada submódulo]
import React from 'react';
import {
  Package,
  ArrowLeftRight,
  Users,
  Tags,
  Layers,
  Scale,
  DollarSign,
  AlertTriangle
} from 'lucide-react';

// [ETIQUETA: COMPONENTE SIDEBAR | Muestra la navegación lateral de submódulos del inventario activo]
export default function Sidebar({ submoduloActivo, setSubmoduloActivo }) {
  // [ETIQUETA: CATÁLOGO DE SUBMÓDULOS | Define identificadores, etiquetas visibles e iconos del menú lateral]
  const opciones = [
    { id: 'items', label: 'Ítems / Productos', icon: Package },
    { id: 'movimientos', label: 'Movimientos', icon: ArrowLeftRight },
    { id: 'proveedores', label: 'Proveedores / Clientes', icon: Users },
    { id: 'categorias', label: 'Categorías', icon: Tags },
    { id: 'subcategorias', label: 'Sub Categorías', icon: Layers },
    { id: 'unidades', label: 'Unidad de Manejo', icon: Scale },
    { id: 'precios', label: 'Precio de Venta', icon: DollarSign },
    { id: 'stock_minmax', label: 'Cantidad Mín. / Máx.', icon: AlertTriangle }
  ];

  // [ETIQUETA: RENDERIZADO MENÚ LATERAL | Resalta el submódulo activo y dispara setSubmoduloActivo al pulsar]
  return (
    <aside className="w-60 bg-[#0a192f] text-white min-h-[calc(100vh-5.5rem)] flex-shrink-0 border-r border-blue-950 no-print">
      <div className="p-3 bg-[#112240] border-b border-blue-900">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-200">
          Módulos del Inventario
        </p>
      </div>
      <ul className="py-2 space-y-0.5">
        {opciones.map((item) => {
          const Icono = item.icon;
          const activo = submoduloActivo === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setSubmoduloActivo(item.id)}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center space-x-2.5 transition ${
                  activo
                    ? 'bg-blue-700 text-white font-semibold border-l-4 border-white'
                    : 'text-blue-100 hover:bg-[#112240]'
                }`}
              >
                <Icono className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}