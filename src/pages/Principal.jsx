import React, { useState } from 'react';
import { Search, FolderOpen, Pencil, Trash2, Check, X } from 'lucide-react';

// [ETIQUETA: COMPONENTE HISTORIAL DE INVENTARIOS | Tabla principal con búsqueda y acciones CRUD sobre inventarios]
export default function Principal({
  usuarioActivo,
  inventarios,
  onAbrirInventario,
  onEditarNombreInventario,
  onEliminarInventario,
  onIrLogin
}) {
  // [ETIQUETA: ESTADOS LOCALES | Filtros de búsqueda, fila seleccionada y edición en línea del nombre]
  const [filtroNombre, setFiltroNombre] = useState('');
  const [filtroNit, setFiltroNit] = useState('');
  const [seleccionadoId, setSeleccionadoId] = useState(null);

  // Estado para editar el nombre de un inventario
  const [editandoId, setEditandoId] = useState(null);
  const [nuevoNombre, setNuevoNombre] = useState('');

  // [ETIQUETA: CRUD READ / FILTRADO LOCAL | Filtra inventarios pertenecientes al usuario y aplica búsqueda por nombre/NIT]
  const inventariosUsuario = usuarioActivo
    ? inventarios.filter((inv) => inv.usuario === usuarioActivo.username)
    : [];

  const inventariosFiltrados = inventariosUsuario.filter(
    (inv) =>
      inv.nombre.toLowerCase().includes(filtroNombre.toLowerCase()) &&
      inv.nit.toLowerCase().includes(filtroNit.toLowerCase())
  );

  // [ETIQUETA: CRUD UPDATE (RENOMBRAR) | Activa input en línea, valida no vacío y dispara onEditarNombreInventario]
  const iniciarEdicion = (e, inv) => {
    e.stopPropagation();
    setEditandoId(inv.id);
    setNuevoNombre(inv.nombre);
  };

  const guardarNombre = (e, id) => {
    e.stopPropagation();
    if (!nuevoNombre.trim()) return;
    onEditarNombreInventario(id, nuevoNombre.trim());
    setEditandoId(null);
    setNuevoNombre('');
  };

  const cancelarEdicion = (e) => {
    e.stopPropagation();
    setEditandoId(null);
    setNuevoNombre('');
  };

  // [ETIQUETA: CRUD DELETE (CONFIRMACIÓN) | Pide confirmación con window.confirm y ejecuta onEliminarInventario]
  const confirmarEliminacion = (e, inv) => {
    e.stopPropagation();
    const seguro = window.confirm(
      `¿Está seguro de eliminar el inventario "${inv.nombre}" (${inv.anio})? Esta acción borrará sus datos guardados.`
    );
    if (seguro) {
      if (seleccionadoId === inv.id) setSeleccionadoId(null);
      if (editandoId === inv.id) setEditandoId(null);
      onEliminarInventario(inv.id);
    }
  };

  // [ETIQUETA: Relleno visual de tabla | Mantiene al menos 14 filas en la cuadrícula estilo hoja de cálculo]
  const totalFilasMinimas = 14;
  const filasVaciasCount = Math.max(0, totalFilasMinimas - inventariosFiltrados.length);
  const filasVacias = Array.from({ length: filasVaciasCount });

  // [ETIQUETA: RENDERIZADO UI TABLA Y BUSCADORES | Muestra listado, botones Entrar/Editar/Eliminar y filtros inferiores]
  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6">
      <div className="bg-white border-2 border-[#0a192f] shadow-lg">
        <div className="bg-[#0a192f] text-white px-4 py-2.5 flex justify-between items-center">
          <h2 className="text-sm font-bold uppercase tracking-wider">
            Historial de Inventarios Registrados
          </h2>
          {!usuarioActivo && (
            <button
              onClick={onIrLogin}
              className="text-xs bg-blue-700 hover:bg-blue-600 px-3 py-1 rounded text-white font-semibold"
            >
              Inicie sesión para ver o crear inventarios
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100 text-[#0a192f] border-b-2 border-[#0a192f]">
                <th className="py-2.5 px-3 text-left font-bold border-r border-slate-300 w-3/5">
                  NOMBRE DEL INVENTARIO
                </th>
                <th className="py-2.5 px-3 text-right font-bold border-r border-slate-300 w-1/5">
                  N° de NIT
                </th>
                <th className="py-2.5 px-3 text-center font-bold w-1/5">
                  AÑO
                </th>
              </tr>
            </thead>
            <tbody>
              {inventariosFiltrados.map((inv, idx) => {
                const isSelected = seleccionadoId === inv.id;
                const isEditing = editandoId === inv.id;

                return (
                  <tr
                    key={inv.id}
                    onClick={() => setSeleccionadoId(inv.id)}
                    onDoubleClick={() => {
                      if (!isEditing) onAbrirInventario(inv);
                    }}
                    className={`cursor-pointer border-b border-slate-200 transition ${
                      isSelected
                        ? 'bg-[#0a192f] text-white font-semibold'
                        : 'hover:bg-blue-50 text-slate-800'
                    }`}
                  >
                    <td className="py-2 px-3 border-r border-slate-300">
                      <div className="flex items-center justify-between gap-2">
                        {isEditing ? (
                          <div
                            className="flex items-center space-x-1.5 flex-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={nuevoNombre}
                              onChange={(e) => setNuevoNombre(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') guardarNombre(e, inv.id);
                                if (e.key === 'Escape') cancelarEdicion(e);
                              }}
                              autoFocus
                              className="flex-1 bg-white text-slate-900 border border-blue-500 px-2 py-1 text-xs font-normal uppercase focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={(e) => guardarNombre(e, inv.id)}
                              title="Guardar nuevo nombre"
                              className="p-1 bg-green-600 hover:bg-green-700 text-white rounded"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelarEdicion}
                              title="Cancelar edición"
                              className="p-1 bg-slate-500 hover:bg-slate-600 text-white rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAbrirInventario(inv);
                              }}
                              className="text-left hover:underline flex items-center space-x-2 flex-1 truncate"
                              title="Clic para abrir y trabajar en este inventario"
                            >
                              <span className="font-mono text-xs opacity-75">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="uppercase truncate">{inv.nombre}</span>
                            </button>

                            <div className="flex items-center space-x-1 flex-shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAbrirInventario(inv);
                                }}
                                className={`text-xs px-2 py-0.5 rounded flex items-center space-x-1 ${
                                  isSelected
                                    ? 'bg-blue-600 text-white hover:bg-blue-500'
                                    : 'bg-slate-200 text-[#0a192f] hover:bg-[#0a192f] hover:text-white'
                                }`}
                              >
                                <FolderOpen className="w-3 h-3" />
                                <span>Entrar</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => iniciarEdicion(e, inv)}
                                title="Editar nombre del inventario"
                                className={`p-1 rounded transition ${
                                  isSelected
                                    ? 'text-blue-200 hover:bg-blue-800 hover:text-white'
                                    : 'text-slate-600 hover:bg-blue-100 hover:text-[#0a192f]'
                                }`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => confirmarEliminacion(e, inv)}
                                title="Eliminar inventario"
                                className={`p-1 rounded transition ${
                                  isSelected
                                    ? 'text-red-200 hover:bg-red-700 hover:text-white'
                                    : 'text-red-600 hover:bg-red-100 hover:text-red-800'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </td>

                    <td className="py-2 px-3 text-right border-r border-slate-300 font-mono">
                      {inv.nit}
                    </td>
                    <td className="py-2 px-3 text-center font-bold">
                      {inv.anio}
                    </td>
                  </tr>
                );
              })}

              {filasVacias.map((_, index) => (
                <tr
                  key={`vacia-${index}`}
                  className="border-b border-slate-200 h-8 bg-white"
                >
                  <td className="border-r border-slate-200 px-3">&nbsp;</td>
                  <td className="border-r border-slate-200 px-3">&nbsp;</td>
                  <td className="px-3">&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-100 border-t-2 border-[#0a192f] p-3 flex flex-col sm:flex-row gap-4 justify-between items-center text-xs">
          <div className="flex items-center space-x-2 w-full sm:w-3/5">
            <label className="font-bold text-[#0a192f] whitespace-nowrap">
              Buscar Inventario:
            </label>
            <div className="relative flex-1">
              <input
                type="text"
                value={filtroNombre}
                onChange={(e) => setFiltroNombre(e.target.value)}
                disabled={!usuarioActivo}
                placeholder={
                  usuarioActivo
                    ? 'Escriba el nombre del inventario...'
                    : 'Inicie sesión para habilitar búsqueda'
                }
                className="w-full bg-white border border-slate-400 px-2.5 py-1 pr-7 focus:outline-none focus:border-[#0a192f] disabled:bg-slate-200"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1.5" />
            </div>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-2/5">
            <label className="font-bold text-[#0a192f] whitespace-nowrap">
              Buscar NIT:
            </label>
            <div className="relative flex-1">
              <input
                type="text"
                value={filtroNit}
                onChange={(e) => setFiltroNit(e.target.value)}
                disabled={!usuarioActivo}
                placeholder="N° de NIT..."
                className="w-full bg-white border border-slate-400 px-2.5 py-1 pr-7 focus:outline-none focus:border-[#0a192f] disabled:bg-slate-200"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1.5" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}