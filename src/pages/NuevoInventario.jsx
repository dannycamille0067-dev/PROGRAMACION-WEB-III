// [ETIQUETA: LIBRERÍAS REACT E ICONOS | Importa useState e iconos FolderPlus y ArrowLeft]
import React, { useState } from 'react';
import { FolderPlus, ArrowLeft } from 'lucide-react';

// [ETIQUETA: COMPONENTE FORMULARIO CREACIÓN | Construye la estructura inicial de un inventario]
export default function NuevoInventario({ usuarioActivo, onCrearInventario, onCancelar }) {
  // [ETIQUETA: ESTADOS DEL FORMULARIO | Campos generales y mensaje de error de validación]
  const [nombre, setNombre] = useState('');
  const [nit, setNit] = useState('');
  const [tipoCambio, setTipoCambio] = useState('6.96');
  const [anio, setAnio] = useState(String(new Date().getFullYear()));
  const [periodo, setPeriodo] = useState('Gestión Anual');
  const [error, setError] = useState('');

  // [ETIQUETA: VALIDACIÓN + CRUD CREATE INVENTARIO | Valida campos obligatorios, T/C > 0 y crea objeto base]
  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!nombre.trim() || !nit.trim() || !anio.trim() || !periodo.trim()) {
      setError('Complete todos los campos obligatorios del inventario.');
      return;
    }

    const tcNum = Number(tipoCambio);
    if (!tcNum || tcNum <= 0) {
      setError('Ingrese un tipo de cambio válido mayor a 0.');
      return;
    }

    const nuevoInventario = {
      id: `inv_${Date.now()}`,
      usuario: usuarioActivo.username,
      nombre: nombre.trim(),
      nit: nit.trim(),
      tipoCambio: tcNum,
      anio: anio.trim(),
      periodo: periodo.trim(),
      fechaCreacion: new Date().toLocaleDateString('es-BO'),
      datos: {
        hojas: [],
        hojasInactivas: [],
        items: [],
        movimientos: [],
        proveedores: [],
        categorias: [],
        subcategorias: [],
        unidades: []
      }
    };

    onCrearInventario(nuevoInventario);
  };

  // [ETIQUETA: RENDERIZADO UI FORMULARIO | Campos de empresa, NIT, tipo de cambio, gestión y periodo]
  return (
    <div className="max-w-xl mx-auto mt-6 sm:mt-8 px-3 sm:px-4 pb-8">
      <div className="bg-white border-2 border-[#0a192f] shadow-xl">
        <div className="bg-[#0a192f] text-white px-5 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <FolderPlus className="w-5 h-5 text-blue-300" />
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider">
              Crear Nuevo Inventario
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            className="text-xs text-blue-200 hover:text-white flex items-center space-x-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-600 p-3 text-xs text-red-800 font-semibold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
              Nombre del Inventario / Empresa
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Almacén Central"
              required
              className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                NIT / Identificación
              </label>
              <input
                type="text"
                value={nit}
                onChange={(e) => setNit(e.target.value)}
                placeholder="Ej. 1020304050"
                required
                className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                Tipo de Cambio (Bs / $us)
              </label>
              <input
                type="number"
                step="0.01"
                value={tipoCambio}
                onChange={(e) => setTipoCambio(e.target.value)}
                required
                className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                Gestión / Año
              </label>
              <input
                type="text"
                value={anio}
                onChange={(e) => setAnio(e.target.value)}
                required
                className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                Periodo
              </label>
              <input
                type="text"
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
                placeholder="Ej. Enero - Diciembre"
                required
                className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-[#0a192f] hover:bg-blue-900 text-white font-bold py-2.5 text-sm uppercase tracking-wider transition"
          >
            Crear y Entrar al Inventario
          </button>
        </form>
      </div>
    </div>
  );
}