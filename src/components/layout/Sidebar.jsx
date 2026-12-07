import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  AddCircleIcon,
  BrandMarkIcon,
  CloseIcon,
  HomeIcon,
  LibraryIcon,
  MenuIcon,
} from '../common/Icons'
import './Sidebar.css'

const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: HomeIcon, end: true },
  { to: '/biblioteca', label: 'Mi biblioteca', icon: LibraryIcon, end: false },
  { to: '/agregar', label: 'Agregar canción', icon: AddCircleIcon, end: false },
]

function SidebarBrand() {
  return (
    <div className="sidebar-brand">
      <BrandMarkIcon size={24} />
      <div className="sidebar-brand-text">
        <span className="sidebar-brand-title">INK MUSIK</span>
        <span className="sidebar-brand-subtitle">UNDERGROUND ELECTRONIC</span>
      </div>
    </div>
  )
}

function SidebarNav({ onNavigate }) {
  return (
    <nav className="sidebar-nav" aria-label="Navegación principal">
      <ul className="sidebar-nav-list">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `sidebar-nav-link ${isActive ? 'is-active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function Sidebar() {
  const { pathname } = useLocation()
  const [openForPath, setOpenForPath] = useState(null)
  const mobileOpen = openForPath === pathname

  useEffect(() => {
    if (!mobileOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenForPath(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen])

  const closeMenu = () => setOpenForPath(null)
  const toggleMenu = () => setOpenForPath((prev) => (prev === pathname ? null : pathname))

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="sidebar-desktop" aria-label="Barra lateral">
        <SidebarBrand />
        <SidebarNav />
        <div className="sidebar-footer">
          <span className="sidebar-footer-label">SEÑAL DIRECTA</span>
          <span className="sidebar-footer-cities">Berlín · Detroit · Tbilisi</span>
        </div>
      </aside>

      {/* Tablet / Mobile compact top bar */}
      <header className="mobile-topbar">
        <SidebarBrand />
        <button
          type="button"
          className="mobile-menu-button"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          onClick={toggleMenu}
        >
          {mobileOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
        </button>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="mobile-drawer-backdrop"
          role="presentation"
          onClick={closeMenu}
        />
      )}
      <aside
        id="mobile-nav-drawer"
        className={`mobile-drawer ${mobileOpen ? 'is-open' : ''}`}
        aria-label="Menú móvil"
        aria-hidden={!mobileOpen}
      >
        <div className="mobile-drawer-header">
          <SidebarBrand />
          <button
            type="button"
            className="mobile-menu-button"
            aria-label="Cerrar menú"
            onClick={closeMenu}
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <SidebarNav onNavigate={closeMenu} />
        <div className="sidebar-footer">
          <span className="sidebar-footer-label">SEÑAL DIRECTA</span>
          <span className="sidebar-footer-cities">Berlín · Detroit · Tbilisi</span>
        </div>
      </aside>
    </>
  )
}
