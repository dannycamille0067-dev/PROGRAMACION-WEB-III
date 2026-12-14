import React, { useState } from 'react';
import {
  ChevronDown,
  FileText,
  BarChart3,
  LogOut,
  Package,
  ArrowLeftRight,
  Users,
  Tags,
  Layers,
  Scale,
  DollarSign,
  AlertTriangle,
  Home,
  PlusCircle,
  UserCheck
} from 'lucide-react';

export default function Topbar({
  usuarioActivo,
  inventarioActivo,
  vistaActual,
  setVistaActual,
  onCerrarSesion,
  onSalirInventario,
  onSeleccionarSubmodulo
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [submenuItems, setSubmenuItems] = useState(false);

  // MODO 1: DENTRO DE UN INVENTARIO ESPECÍFICO (Área de trabajo)
  if (inventarioActivo) {
    return (
      <header className="w-full shadow-md no-print select-none z-40">
        {/* Franja superior azul marino con datos del inventario activo */}
        <div className="bg-[#0a192f] text-white px-4 py-2 flex flex-wrap justify-between items-center text-xs md:text-sm border-b border-blue-900">
          <div className="flex items-center space-x-4 font-semibold tracking-wide">
            <span className="uppercase text-blue-200">
              {inventarioActivo.nombre}
            </span>
            <span>|</span>
            <span>NIT: {inventarioActivo.nit}</span>
            <span>|</span>
            <span>GESTIÓN: {inventarioActivo.anio}</span>
            <span className="hidden md:inline text-blue-300">
              ({inventarioActivo.periodo})
            </span>
          </div>
          <div className="text-blue-200 text-xs">
            T/C: {inventarioActivo.tipoCambio} Bs/$us | Usuario: {usuarioActivo?.username}
          </div>
        </div>

        {/* Barra de menú horizontal clásica */}
        <nav className="bg-[#112240] text-white px-4 flex items-center space-x-1 h-10 text-sm relative">
          {/* Botón Desplegable Extenso: INVENTARIOS */}
          <div
            className="relative"
            onMouseEnter={() => setMenuAbierto(true)}
            onMouseLeave={() => {
              setMenuAbierto(false);
              setSubmenuItems(false);
            }}
          >
            <button
              onClick={() => {
                setVistaActual('dashboard');
                setMenuAbierto(!menuAbierto);
              }}
              className={`px-3 py-2 flex items-center space-x-1 font-medium hover:bg-blue-800 transition ${
                vistaActual === 'dashboard' ? 'bg-blue-900 border-b-2 border-white' : ''
              }`}
            >
              <span>INVENTARIOS</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            {menuAbierto && (
              <div className="absolute left-0 top-full w-60 bg-white text-slate-800 shadow-xl border border-slate-300 py-1 z-50">
                <button
                  onClick={() => {
                    setVistaActual('dashboard');
                    onSeleccionarSubmodulo('movimientos');
                    setMenuAbierto(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-[#0a192f] hover:text-white flex items-center space-x-2 text-sm"
                >
                  <ArrowLeftRight className="w-4 h-4 text-blue-700" />
                  <span>Movimientos (Entradas/Salidas)</span>
                </button>

                {/* Submenú Items estilo SIC-JAC */}
                <div
                  className="relative"
                  onMouseEnter={() => setSubmenuItems(true)}
                  onMouseLeave={() => setSubmenuItems(false)}
                >
                  <button
                    onClick={() => {
                      setVistaActual('dashboard');
                      onSeleccionarSubmodulo('items');
                      setMenuAbierto(false);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-[#0a192f] hover:text-white flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center space-x-2">
                      <Package className="w-4 h-4 text-blue-700" />
                      <span>Ítems y Catálogo</span>
                    </span>
                    <span>▸</span>
                  </button>

                  {submenuItems && (
                    <div className="absolute left-full top-0 w-52 bg-white text-slate-800 shadow-xl border border-slate-300 py-1">
                      <button
                        onClick={() => {
                          setVistaActual('dashboard');
                          onSeleccionarSubmodulo('items');
                          setMenuAbierto(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-700 hover:text-white flex items-center space-x-2 text-xs"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>Registro de Ítems</span>
                      </button>
                      <button
                        onClick={() => {
                          setVistaActual('dashboard');
                          onSeleccionarSubmodulo('categorias');
                          setMenuAbierto(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-700 hover:text-white flex items-center space-x-2 text-xs"
                      >
                        <Tags className="w-3.5 h-3.5" />
                        <span>Categorías</span>
                      </button>
                      <button
                        onClick={() => {
                          setVistaActual('dashboard');
                          onSeleccionarSubmodulo('subcategorias');
                          setMenuAbierto(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-700 hover:text-white flex items-center space-x-2 text-xs"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Sub Categorías</span>
                      </button>
                      <button
                        onClick={() => {
                          setVistaActual('dashboard');
                          onSeleccionarSubmodulo('unidades');
                          setMenuAbierto(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-700 hover:text-white flex items-center space-x-2 text-xs"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>Unidad de Manejo</span>
                      </button>
                      <div className="border-t border-slate-200 my-1"></div>
                      <button
                        onClick={() => {
                          setVistaActual('dashboard');
                          onSeleccionarSubmodulo('precios');
                          setMenuAbierto(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-700 hover:text-white flex items-center space-x-2 text-xs"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>Precio de Venta</span>
                      </button>
                      <button
                        onClick={() => {
                          setVistaActual('dashboard');
                          onSeleccionarSubmodulo('stock_minmax');
                          setMenuAbierto(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-700 hover:text-white flex items-center space-x-2 text-xs"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Cantidad Mín. / Máx.</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => {
                    setVistaActual('dashboard');
                    onSeleccionarSubmodulo('proveedores');
                    setMenuAbierto(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-[#0a192f] hover:text-white flex items-center space-x-2 text-sm"
                >
                  <Users className="w-4 h-4 text-blue-700" />
                  <span>Cliente / Proveedor / Personal</span>
                </button>
              </div>
            )}
          </div>

          {/* Botón REPORTES */}
          <button
            onClick={() => setVistaActual('reportes')}
            className={`px-3 py-2 flex items-center space-x-1.5 font-medium hover:bg-blue-800 transition ${
              vistaActual === 'reportes' ? 'bg-blue-900 border-b-2 border-white' : ''
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>REPORTES</span>
          </button>

          {/* Botón ESTADÍSTICA */}
          <button
            onClick={() => setVistaActual('estadistica')}
            className={`px-3 py-2 flex items-center space-x-1.5 font-medium hover:bg-blue-800 transition ${
              vistaActual === 'estadistica' ? 'bg-blue-900 border-b-2 border-white' : ''
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>ESTADÍSTICA</span>
          </button>

          {/* Botón SALIR (Devuelve a Principal con sesión iniciada) */}
          <button
            onClick={onSalirInventario}
            className="px-3 py-2 flex items-center space-x-1.5 font-medium hover:bg-red-700 text-red-200 hover:text-white transition ml-auto"
          >
            <LogOut className="w-4 h-4" />
            <span>SALIR</span>
          </button>
        </nav>
      </header>
    );
  }

  // MODO 2: FUERA DEL INVENTARIO (Inicio / Sesión / Nuevo Inventario)
  return (
    <header className="w-full bg-[#0a192f] text-white shadow-md no-print">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-700 rounded flex items-center justify-center font-bold text-white border border-blue-400">
            SI
          </div>
          <div>
            <h1 className="text-base md:text-lg font-bold tracking-wide uppercase">
              Sistema de Control de Inventarios
            </h1>
            <p className="text-[11px] text-blue-200">
              Gestión Contable y Control de Existencias
            </p>
          </div>
        </div>

        <nav className="flex items-center space-x-2 mt-2 sm:mt-0 text-sm">
          <button
            onClick={() => setVistaActual('principal')}
            className={`px-3 py-1.5 rounded flex items-center space-x-1.5 transition ${
              vistaActual === 'principal'
                ? 'bg-blue-700 text-white font-semibold'
                : 'text-blue-100 hover:bg-[#112240]'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Página Principal</span>
          </button>

          {!usuarioActivo ? (
            <button
              onClick={() => setVistaActual('usuario')}
              className={`px-3 py-1.5 rounded flex items-center space-x-1.5 transition ${
                vistaActual === 'usuario'
                  ? 'bg-blue-700 text-white font-semibold'
                  : 'bg-white text-[#0a192f] font-semibold hover:bg-blue-50'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Iniciar Sesión / Registrarse</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => setVistaActual('nuevo-inventario')}
                className={`px-3 py-1.5 rounded flex items-center space-x-1.5 transition ${
                  vistaActual === 'nuevo-inventario'
                    ? 'bg-blue-700 text-white font-semibold'
                    : 'text-blue-100 hover:bg-[#112240]'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                <span>Nuevo Inventario</span>
              </button>

              <button
                onClick={onCerrarSesion}
                className="px-3 py-1.5 rounded flex items-center space-x-1.5 text-red-200 hover:bg-red-800 hover:text-white transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar Sesión ({usuarioActivo.username})</span>
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}