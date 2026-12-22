import { useAuth } from "../auth/AuthContext"
import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import ProductNeedCard from "../components/ProductNeedCard"
import { Badge, Button, Card } from "../components/ui"
import "../products.css"

function NeedIcon({ name }) {
  const paths = {
    arrow: <path d="M19 12H5m5 5-5-5 5-5" />,
    pin: <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    box: <path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7m-9 4v10" />,
    truck: <path d="M3 5h11v12H3V5Zm11 5h4l3 3v4h-7v-7ZM7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />,
  }
  return <svg aria-hidden="true" className="icon" fill="none" viewBox="0 0 24 24">{paths[name]}</svg>
}

export default function ProductNeedDetailPage() {
  const { productNeeds } = useAuth()
  const { needId } = useParams()
  const navigate = useNavigate()
  const [notice, setNotice] = useState("")
  const need = productNeeds.find((item) => item.id === needId)

  useEffect(() => window.scrollTo({ top: 0 }), [needId])

  if (!need) {
    return (
      <div className="app-shell">
        <Header onUnavailable={setNotice} />
        <main className="need-not-found">
          <div className="container">
            <span>Producto no encontrado</span>
            <h1>Esta necesidad ya no está disponible</h1>
            <p>Puede que se haya cubierto o que el enlace no sea correcto. Puedes volver al catálogo para encontrar otra forma de ayudar.</p>
            <Button to="/productos"><NeedIcon name="arrow" /> Volver a Donar productos</Button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const pending = need.requested - need.received
  const progress = Math.round((need.received / need.requested) * 100)
  const related = productNeeds.filter((item) => item.id !== need.id).sort((a, b) => Number(b.category === need.category) - Number(a.category === need.category)).slice(0, 3)

  return (
    <div className="app-shell">
      <Header onUnavailable={setNotice} />
      <main>
        <section className="need-hero">
          <div className="container">
            <Link className="detail-back" to="/productos"><NeedIcon name="arrow" /> Volver a Donar productos</Link>
            <div className="need-hero__grid">
              <div className="need-hero__image"><img alt={need.alt} src={need.image} /><Badge>Necesidad de la organización</Badge></div>
              <div className="need-hero__copy">
                <div className="need-hero__badges"><Badge tone="accent">{need.category}</Badge><Badge tone={need.urgency === "Alta" ? "accent" : "neutral"}>Prioridad {need.urgency.toLowerCase()}</Badge></div>
                <h1>{need.name}</h1>
                <p>{need.description}</p>
                <div className="need-hero__meta"><span><NeedIcon name="pin" />{need.location}</span><span>{need.condition}</span></div>
                <div className="need-hero__org"><span>{need.organization.slice(0, 2).toUpperCase()}</span><div><small>ONG solicitante</small><strong>{need.organization}</strong></div></div>
              </div>
            </div>
          </div>
        </section>

        <section className="need-content">
          <div className="container need-content__grid">
            <div className="need-content__main">
              <article>
                <span className="eyebrow">Sobre esta necesidad</span>
                <h2>Un aporte concreto, un impacto cercano</h2>
                <p className="need-story">{need.details}</p>
              </article>
              <div className="need-info-grid">
                <Card><NeedIcon name="check" /><span>Condiciones de recepción</span><p>{need.acceptedCondition}</p></Card>
                <Card><NeedIcon name="truck" /><span>Entrega o recojo</span><p>{need.delivery}</p></Card>
              </div>
              <article>
                <span className="eyebrow">Cantidades solicitadas</span>
                <h2>Esto es lo que todavía hace falta</h2>
                <div className="need-counts-large">
                  <div><span>Necesarios</span><strong>{need.requested}</strong><small>{need.unit}</small></div>
                  <div><span>Recibidos</span><strong>{need.received}</strong><small>{need.unit}</small></div>
                  <div><span>Pendientes</span><strong>{pending}</strong><small>{need.unit}</small></div>
                </div>
              </article>
            </div>
            <aside className="need-action">
              <Badge tone="accent">Aporte material</Badge>
              <NeedIcon name="box" />
              <h2>{pending} {need.unit} pendientes</h2>
              <div className="progress"><span style={{ width: `${progress}%` }} /></div>
              <small>{progress}% de la necesidad ya fue cubierta</small>
              <p>Coordina tu ofrecimiento con la organización. No se procesan pagos ni envíos desde el sitio.</p>
              <Button onClick={() => navigate(`/donar/productos/${need.id}`)}>Quiero donar este producto</Button>
            </aside>
          </div>
        </section>

        <section className="need-related">
          <div className="container">
            <div className="need-related__heading"><div><span className="eyebrow">También puedes ayudar</span><h2>Otras necesidades activas</h2></div><Button to="/productos" variant="ghost">Ver todas →</Button></div>
            <div className="products-grid">{related.map((item) => <ProductNeedCard key={item.id} need={item} onOpen={(product) => navigate(`/productos/${product.id}`)} />)}</div>
          </div>
        </section>
      </main>
      <Footer />
      {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
    </div>
  )
}
