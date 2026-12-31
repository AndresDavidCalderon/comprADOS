import { useState, useContext, useEffect, useRef } from 'react'
import './Navbar.css'
import '../../context/AuthContext'
import AuthContext from '../../context/AuthContext'
import cartContext from '../../context/CartContext'
import searchIcon from "../../assets/search.svg"
import {TextField} from "@mui/material"
import icono from "@/assets/icono.png"
import hamburguer from "@/assets/hamburguer.svg"

export default function Navbar({ onLoginClick, onNavigate, onCartClick, cartCount = 0, search, currentPage, hidden = false, openMenuSignal = 0, openSearchSignal = 0}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const auth = useContext(AuthContext)
  const { checkOutEnabled } = useContext(cartContext)
  const [searchTerm, setSearchTerm] = useState('')
  const navRef = useRef(null)

  // Publica la altura real de la navbar como variable CSS para que el hero
  // pueda compensarla con margin-top negativo y ocupar todo el viewport.
  useEffect(() => {
    const node = navRef.current
    if (!node) return
    const publishHeight = () => {
      document.documentElement.style.setProperty('--navbar-height', `${node.offsetHeight}px`)
    }
    publishHeight()
    const observer = new ResizeObserver(publishHeight)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // La hamburguesa del hero pide abrir el menú móvil. Ignoramos el valor inicial.
  // Diferimos el setState para no dispararlo de forma síncrona dentro del efecto.
  useEffect(() => {
    if (openMenuSignal > 0) queueMicrotask(() => setMenuOpen(true))
  }, [openMenuSignal])

  // La lupa del hero pide revelar la navbar y activar la búsqueda.
  useEffect(() => {
    if (openSearchSignal > 0) queueMicrotask(() => setSearching(true))
  }, [openSearchSignal])

  // Navega y cierra el menú móvil
  const go = (page) => {
    onNavigate(page)
    setMenuOpen(false)
  }



  const handleHome = () => {
    go('home')
  }

  return (
    <nav ref={navRef} className={`navbar${menuOpen ? ' open' : ''}${hidden && !menuOpen && !searching ? ' navbar-hidden' : ''}`}>
      <div className="navbar-container">
        <div className="nav-top">
          <div className={`nav-brand ${searching ? 'hide-on-search' : ''}`} onClick={handleHome}>
            <img src={icono} alt="Logo" className="logo-img" />
            <button className="logo-btn" onClick={handleHome} title="Ir al Inicio">
              <span className="logo-text">ADOS me gusta</span>
            </button>
          </div>
          <div className={`mobile-search ${searching ? 'mobile-search-active' : 'mobile-search-inactive'}`}>
            <img src={searchIcon} alt="Buscar" className="search-icon" onClick={() => setSearching((s) => !s)} />
            {searching && (
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                type="text"
                className="search-input-mobile"
                placeholder="Buscar productos..."
                onKeyDown={(e) => { if (e.key === 'Enter') { search(searchTerm) } }}
              />
            )}
          </div>
          <div className={`nav-right ${searching ? 'hide-on-search' : ''}`}>
            <div className="search-container-desktop">
              <img src={searchIcon} alt="Buscar" className="search-icon" onClick={() => setSearching((s) => !s)} />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                type="text"
                className="search-input"
                placeholder="Buscar productos..."
                onFocus={() => setSearching(true)}
                onBlur={() => setSearching(false)}
                onKeyDown={(e) => { if (e.key === 'Enter') { search(searchTerm) } }}
                variant="standard"
              />
            </div>
            <div className="nav-icons">
              {checkOutEnabled && (
                <button
                  type="button"
                  className="icon-btn cart"
                  aria-label={`Carrito (${cartCount} items)`}
                  title={`Carrito (${cartCount} items)`}
                  onClick={onCartClick}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                  </svg>
                  <span className="cart-badge">{cartCount}</span>
                </button>
              )}
              <button className="icon-btn in-line-login" aria-label="Mi cuenta" title="Mi cuenta" onClick={onLoginClick}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </button>
              <button
                className="nav-toggle icon-btn"
                aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={menuOpen}
                aria-controls="nav-categories"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span className="material-symbols-outlined notranslate" translate="no">
                menu
                </span>
              </button>
            </div>
          </div>
        </div>
        <div className={`categories ${searching ? 'hide-on-search' : ''}`} id="nav-categories">
          <a className="super-thin-search" href="#" onClick={(e) => { e.preventDefault(); setMenuOpen(false); setSearching((s) => !s); }}>BUSCAR</a>
          <a className={currentPage === 'collares' ? 'active-category' : ''} href="#" onClick={(e) => { e.preventDefault(); go('collares') }}>COLLARES</a>
          <a className={currentPage === 'manillas' ? 'active-category' : ''} href="#" onClick={(e) => { e.preventDefault(); go('manillas') }}>MANILLAS</a>
          <a className={currentPage === 'aretes' ? 'active-category' : ''} href="#" onClick={(e) => { e.preventDefault(); go('aretes') }}>ARETES</a>
          { auth.isAuthenticated &&
            <>
              <a className={currentPage === 'adverts' ? 'active-category' : ''} href="#" onClick={(e) => { e.preventDefault(); go('adverts') }}>ANUNCIOS</a>
              <a className={currentPage === 'notice' ? 'active-category' : ''} href="#" onClick={(e) => { e.preventDefault(); go('notice') }}>NOTIFICACIONES</a>
            </>
          }
          <a className="hidden-login" href="#" onClick={(e) => { e.preventDefault(); onLoginClick(); setMenuOpen(false); }}>SOY PARTE DE ADOS</a>
          
        </div>


      </div>

      <div
        className="nav-overlay"
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      ></div>
    </nav>
  )
}
