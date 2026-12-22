import { useAuth } from "../auth/AuthContext"
import { useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Badge, Button, Card } from "../components/ui"
import { Footer, Header } from "../components/Layout"
import { categories } from "../data/home"
import { formatPEN } from "../utils/currency"
import "../home.css"

const heroImage =
  "https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkaXZlcnNlJTIwdm9sdW50ZWVycyUyMGNvbW11bml0eSUyMHRlYW13b3JrfGVufDF8fHx8MTc5MTk1MjQ4Mnww&ixlib=rb-4.1.0&q=80&w=1080"
const productsImage =
  "https://images.unsplash.com/photo-1722808633086-339132950dfa?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjbG90aGluZyUyMGRvbmF0aW9uJTIwYm9va3MlMjBjb21wdXRlcnMlMjBjaGFyaXR5JTIwY29tbXVuaXR5fGVufDF8fHx8MTc5MTk1MjQ3OHww&ixlib=rb-4.1.0&q=80&w=1080"

function Icon({ name }) {
  const paths = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    book: <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H11v16H7.5A3.5 3.5 0 0 0 4 21.5v-16Zm16 0A3.5 3.5 0 0 0 16.5 2H13v16h3.5a3.5 3.5 0 0 1 3.5 3.5v-16Z" />,
    health: <path d="M12 21S4 16.5 4 9.5A4.5 4.5 0 0 1 12 6.7a4.5 4.5 0 0 1 8 2.8C20 16.5 12 21 12 21Zm0-12v6m-3-3h6" />,
    leaf: <path d="M20.5 3.5C12 3.8 5 7.5 5 14.2c0 3.8 3.2 5.8 6.2 4.2 4.7-2.4 5.5-8.4 9.3-14.9ZM4 21c2.7-4.7 6.4-7.6 11-9.3" />,
    people: <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.87m-3-12a4 4 0 0 1 0 7.75" />,
    shirt: <path d="m8 4-5 3 2 4 3-1v11h8V10l3 1 2-4-5-3c-.6 1.3-1.9 2-4 2S8.6 5.3 8 4Z" />,
    computer: <path d="M3 4h18v12H3V4Zm5 17h8m-4-5v5" />,
    quote: <path d="M7.5 11H4a5 5 0 0 1 5-5v2a3 3 0 0 0-3 3h3v7H4v-5.5A1.5 1.5 0 0 1 5.5 11Zm11 0H15a5 5 0 0 1 5-5v2a3 3 0 0 0-3 3h3v7h-5v-5.5a1.5 1.5 0 0 1 1.5-1.5Z" />,
  }
  return <svg aria-hidden="true" className="icon" fill="none" viewBox="0 0 24 24">{paths[name]}</svg>
}

function SectionHeading({ eyebrow, title, text, centered = false }) {
  return (
    <div className={`home-heading ${centered ? "home-heading--centered" : ""}`}>
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {text && <p>{text}</p>}
    </div>
  )
}

function CampaignCard({ campaign, onOpen }) {
  const progress = Math.round((campaign.raised / campaign.goal) * 100)

  return (
    <Card className="campaign-card">
      <div className="campaign-card__image">
        <img alt={campaign.alt} loading="lazy" src={campaign.image} />
        <Badge tone="accent">{campaign.category}</Badge>
      </div>
      <div className="campaign-card__body">
        <span className="campaign-card__org">{campaign.organization}</span>
        <h3>{campaign.title}</h3>
        <p>{campaign.description}</p>
        <div className="campaign-card__progress">
          <div className="progress__meta">
            <span><strong>{formatPEN(campaign.raised)}</strong> recaudados</span>
            <span>{progress}%</span>
          </div>
          <div aria-label={`${progress}% recaudado`} aria-valuemax="100" aria-valuemin="0" aria-valuenow={progress} className="progress" role="progressbar">
            <span style={{ width: `${progress}%` }} />
          </div>
          <span className="progress__goal">Meta: {formatPEN(campaign.goal)}</span>
        </div>
        <Button onClick={() => onOpen(campaign)} variant="outline">
          Ver campaña <Icon name="arrow" />
        </Button>
      </div>
    </Card>
  )
}

export default function HomePage() {
  const { campaignCatalog, organizations } = useAuth()
  const campaigns = campaignCatalog.filter(c => c.type !== "Productos" && c.goal > 0).slice(0, 3)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (location.hash) {
      const frame = window.requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView())
      return () => window.cancelAnimationFrame(frame)
    }
  }, [location.hash])

  const scrollTo = (selector) => document.querySelector(selector)?.scrollIntoView({ behavior: "smooth" })

  return (
    <div className="app-shell">
      <Header />
      <main id="inicio">
        <section className="home-hero">
          <div className="container home-hero__grid">
            <div className="home-hero__copy">
              <Badge tone="accent">La solidaridad nos une</Badge>
              <h1>Pequeñas acciones, <em>grandes cambios.</em></h1>
              <p>Conecta con organizaciones locales y transforma vidas con tus donaciones.</p>
              <div className="home-hero__actions">
                <Button onClick={() => navigate("/campanas")}>Explorar campañas <Icon name="arrow" /></Button>
                <Button onClick={() => scrollTo("#productos")} variant="outline">Quiero donar</Button>
              </div>
              <div className="home-hero__trust">
                <span className="trust__faces" aria-hidden="true"><i>A</i><i>M</i><i>L</i></span>
                <span>Una comunidad que crece con cada gesto</span>
              </div>
            </div>
            <div className="home-hero__visual">
              <div className="home-hero__image">
                <img alt="Personas uniendo sus manos como símbolo de colaboración comunitaria" src={heroImage} />
              </div>
              <div className="hero-note">
                <strong>Impacto local</strong>
                <span>Ayuda directa a proyectos cercanos</span>
              </div>
            </div>
          </div>
        </section>

        <section className="home-section categories" aria-labelledby="categories-title">
          <div className="container">
            <SectionHeading centered eyebrow="Encuentra tu causa" title="Hay muchas formas de cambiar una historia" />
            <div className="categories__grid">
              {categories.map((category) => (
                <button className="category-card" key={category.name} onClick={() => navigate(`/campanas?categoria=${encodeURIComponent(category.name)}`)} type="button">
                  <span className="category-card__icon"><Icon name={category.icon} /></span>
                  <span>
                    <strong>{category.name}</strong>
                    <small>{category.description}</small>
                  </span>
                  <Icon name="arrow" />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="home-section campaigns" id="campanas">
          <div className="container">
            <SectionHeading eyebrow="Campañas destacadas" title="Causas cercanas que necesitan de ti" text="Descubre proyectos verificados y elige dónde quieres sumar tu ayuda." />
            <div className="campaigns__grid">
              {campaigns.map((campaign) => <CampaignCard campaign={campaign} key={campaign.id} onOpen={(item) => navigate(`/campanas/${item.id}`)} />)}
            </div>
            <div className="section-action">
              <Button onClick={() => navigate("/campanas")} variant="outline">
                Ver todas las campañas <Icon name="arrow" />
              </Button>
            </div>
          </div>
        </section>

        <section className="product-giving" id="productos">
          <div className="container product-giving__grid">
            <div className="product-giving__image">
              <img alt="Personas organizando ropa para una iniciativa solidaria" loading="lazy" src={productsImage} />
              <span>Dar una segunda vida también transforma</span>
            </div>
            <div className="product-giving__copy">
              <span className="eyebrow">Donaciones de productos</span>
              <h2>Lo que ya no usas puede ser justo lo que alguien necesita</h2>
              <p>Descubre necesidades reales de organizaciones cercanas y dona de forma sencilla y responsable.</p>
              <ul>
                {["Ropa y calzado", "Libros y material escolar", "Computadoras y tecnología", "Muebles y artículos del hogar", "Otros artículos esenciales"].map((item) => (
                  <li key={item}><span aria-hidden="true">✓</span>{item}</li>
                ))}
              </ul>
              <Button onClick={() => navigate("/productos")}>
                Donar productos <Icon name="arrow" />
              </Button>
            </div>
          </div>
        </section>

        <section className="home-section organizations" id="organizaciones">
          <div className="container">
            <SectionHeading eyebrow="Organizaciones locales" title="Personas que trabajan cada día por su comunidad" text="Explora las organizaciones del catálogo y las causas que acompañan." />
            <div className="organizations__grid">
              {organizations.slice(0, 3).map((organization, index) => (
                <Card className="organization-card" key={organization.id}>
                  <div className={`organization-card__logo organization-card__logo--${index + 1}`}>{organization.initials}</div>
                  <Badge tone="success">{organization.focus}</Badge>
                  <h3>{organization.name}</h3>
                  <p>{organization.description}</p>
                  <Button aria-label={`Conocer organización: ${organization.name}`} to={`/organizaciones/${organization.id}`} variant="ghost">
                    Conocer organización <Icon name="arrow" />
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="impact" id="impacto">
          <div className="container impact__grid">
            <div className="impact__intro">
              <span className="eyebrow">Impacto colectivo</span>
              <h2>Cuando sumamos, el cambio se multiplica</h2>
              <p>Estas cifras describen un escenario de impacto y no corresponden a operaciones realizadas.</p>
              <Badge>Impacto potencial</Badge>
            </div>
            <div className="impact__stats">
              <div><strong>2.480</strong><span>donaciones realizadas</span></div>
              <div><strong>36</strong><span>organizaciones locales</span></div>
              <div><strong>74</strong><span>campañas impulsadas</span></div>
              <div><strong>{formatPEN(128000)}</strong><span>movilizados en comunidad</span></div>
            </div>
          </div>
        </section>

        <section className="home-section testimonials">
          <div className="container">
            <SectionHeading centered eyebrow="Perspectivas de la comunidad" title="Lo que sucede cuando decidimos ayudar" />
            <div className="testimonials__grid">
              <blockquote>
                <Icon name="quote" />
                <p>“Encontrar un proyecto de mi barrio y saber para qué se necesita cada aporte me ayudaría a decidir cómo contribuir.”</p>
                <footer><span>LM</span><div><strong>Lucía M.</strong><small>Perspectiva de donante</small></div></footer>
              </blockquote>
              <blockquote>
                <Icon name="quote" />
                <p>“Un espacio así nos permitiría explicar nuestras necesidades de forma humana y conectar con personas que comparten nuestra causa.”</p>
                <footer><span>JR</span><div><strong>Javier R.</strong><small>Perspectiva de voluntariado</small></div></footer>
              </blockquote>
            </div>
          </div>
        </section>

        <section className="home-cta">
          <div className="container home-cta__inner">
            <div><span className="eyebrow">Empieza hoy</span><h2>Tu gesto puede ser el comienzo de algo grande</h2></div>
            <Button onClick={() => navigate("/campanas")}>Encontrar una causa <Icon name="arrow" /></Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
