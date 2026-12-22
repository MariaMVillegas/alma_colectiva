import { useId, useRef, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import Brand from "./Brand"
import { Button } from "./ui"
import { useOptionalAuth } from "../auth/AuthContext"

const navigation = [
  { label: "Inicio", to: "/#inicio", path: "/" },
  { label: "Campañas", to: "/campanas", path: "/campanas" },
  { label: "Donar productos", to: "/productos", path: "/productos" },
  { label: "Organizaciones", to: "/#organizaciones", hash: "#organizaciones" },
]

function MenuIcon({ open }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      {open ? (
        <path d="m6 6 12 12M18 6 6 18" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" />
      )}
    </svg>
  )
}

export function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()
  const menuId = useId()
  const menuToggle = useRef(null)
  const auth = useOptionalAuth()
  const user = auth?.user || null
  const logout = auth?.logout || (() => {})
  const closeMenu = () => setIsOpen(false)
  const isActive = (item) =>
    item.path === "/campanas" || item.path === "/productos"
      ? location.pathname.startsWith(item.path)
      : item.hash
        ? location.pathname === "/" && location.hash === item.hash
        : location.pathname === "/" && (!location.hash || location.hash === "#inicio")

  const renderNav = (className) => navigation.map((item) => (
    <Link aria-current={isActive(item) ? "page" : undefined} className={`${className}${isActive(item) ? " active" : ""}`} key={item.to} onClick={closeMenu} to={item.to}>
      {item.label}
    </Link>
  ))
  const actions = user ? (
    <>
      <Button to="/panel" variant="ghost">Mi panel</Button>
      <Button onClick={() => { closeMenu(); logout() }} to="/" variant="outline">Cerrar sesión</Button>
    </>
  ) : (
    <>
      <Button onClick={closeMenu} to="/iniciar-sesion" variant="ghost">Iniciar sesión</Button>
      <Button onClick={closeMenu} to="/campanas">Explorar campañas</Button>
    </>
  )

  return (
    <header className="site-header" onKeyDown={(event) => {
      if (event.key === "Escape" && isOpen) {
        closeMenu()
        menuToggle.current?.focus()
      }
    }}>
      <div className="container header__inner">
        <Link aria-label="Alma Colectiva, inicio" className="header__brand-link" onClick={closeMenu} to="/#inicio">
          <Brand />
        </Link>
        <nav aria-label="Navegación principal" className="header__nav">
          {renderNav("nav-link")}
        </nav>
        <div className="header__actions">{actions}</div>
        <button
          aria-controls={menuId}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
          className="menu-toggle"
          onClick={() => setIsOpen((value) => !value)}
          ref={menuToggle}
          type="button"
        >
          <MenuIcon open={isOpen} />
        </button>
      </div>
      <nav aria-label="Navegación móvil" className="mobile-nav" hidden={!isOpen} id={menuId}>
        {renderNav("mobile-nav__link")}
        <div className="mobile-nav__actions">{actions}</div>
      </nav>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Brand light />
          <p>La solidaridad nos une. Conectamos generosidad y acción local para transformar comunidades.</p>
        </div>
        <div>
          <h2 className="footer__title">Plataforma</h2>
          <Link to="/#inicio">Inicio</Link>
          <Link to="/campanas">Campañas</Link>
          <Link to="/productos">Donaciones de productos</Link>
          <Link to="/mis-donaciones">Mis donaciones</Link>
        </div>
        <div>
          <h2 className="footer__title">Conócenos</h2>
          <Link to="/#organizaciones">Organizaciones</Link>
          <Link to="/#impacto">Nosotros</Link>
          <a href="mailto:hola@almacolectiva.org">Contacto</a>
        </div>
        <div>
          <h2 className="footer__title">Contacto</h2>
          <a href="mailto:hola@almacolectiva.org">hola@almacolectiva.org</a>
          <span>Lunes a viernes · 9:00–18:00</span>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© 2026 Alma Colectiva</span>
        <div>
          <Link to="/privacidad">Privacidad</Link>
          <Link to="/terminos">Términos</Link>
          <Link to="/cookies">Cookies</Link>
        </div>
      </div>
    </footer>
  )
}
