import { TestProgress } from "../components/CheckoutHistory"
import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Card } from "../components/ui"
import { formatPEN } from "../utils/currency"
import { useAuth } from "../auth/AuthContext"
import "../campaign-detail.css"

function DetailIcon({ name }) {
  const paths = {
    arrow: <path d="M19 12H5m5 5-5-5 5-5" />,
    location: <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-5" />,
    package: <path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7m-9 4v10" />,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  }
  return <svg aria-hidden="true" className="icon" fill="none" viewBox="0 0 24 24">{paths[name]}</svg>
}

function RelatedCampaign({ campaign }) {
  return (
    <Link className="related-card" to={`/campanas/${campaign.id}`}>
      <img alt={campaign.alt} loading="lazy" src={campaign.image} />
      <div>
        <span>{campaign.organization}</span>
        <h3>{campaign.title}</h3>
        <span className="related-card__link">Ver campaña →</span>
      </div>
    </Link>
  )
}

export default function CampaignDetailPage() {
  const { campaignId } = useParams()
  const navigate = useNavigate()
  const [notice, setNotice] = useState("")
  const { campaignCatalog, publicNgoCampaigns } = useAuth()
  const allCampaigns = [...campaignCatalog, ...publicNgoCampaigns.filter((campaign) => !campaignCatalog.some((item) => item.id === campaign.id))]
  const campaign = allCampaigns.find((item) => item.id === campaignId)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [campaignId])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(""), 4500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  if (!campaign) {
    return (
      <div className="app-shell">
        <Header onUnavailable={setNotice} />
        <main className="detail-not-found">
          <div className="container detail-not-found__inner">
            <span>404</span>
            <h1>Esta campaña no está disponible</h1>
            <p>Puede que el enlace haya cambiado o que la campaña ya no forme parte del catálogo.</p>
            <Button to="/campanas"><DetailIcon name="arrow" /> Volver a campañas</Button>
          </div>
        </main>
        <Footer />
        {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
      </div>
    )
  }

  const detail = campaign.story ? campaign : {
    story: campaign.description,
    purpose: `Iniciativa gestionada por ${campaign.organization}.`,
    donationUse: campaign.type === "Productos" ? "Recepción y coordinación de los productos descritos en la campaña." : "Uso de los aportes según el objetivo descrito por la organización.",
  }
  const isProduct = campaign.type === "Productos"
  const received = isProduct
    ? campaign.requestedItems.reduce((total, item) => total + item.received, 0)
    : campaign.raised
  const goal = isProduct
    ? campaign.requestedItems.reduce((total, item) => total + item.needed, 0)
    : campaign.goal
  const progress = Math.min(100, Math.round((received / goal) * 100))
  const related = allCampaigns
    .filter((item) => item.id !== campaign.id)
    .sort((first, second) => Number(second.category === campaign.category) - Number(first.category === campaign.category))
    .slice(0, 3)

  return (
    <div className="app-shell">
      <Header onUnavailable={setNotice} />
      <main>
        <section className="detail-hero">
          <div className="container">
            <Link className="detail-back" to="/campanas"><DetailIcon name="arrow" /> Volver a Campañas</Link>
            <div className="detail-hero__grid">
              <div className="detail-hero__image">
                <img alt={campaign.alt} src={campaign.image} />
                <Badge>Información de la campaña</Badge>
              </div>
              <div className="detail-hero__copy">
                <div className="detail-hero__badges">
                  <Badge tone="accent">{campaign.category}</Badge>
                  <Badge tone={campaign.status === "Finalizada" ? "neutral" : "success"}>{campaign.status}</Badge>
                </div>
                <h1>{campaign.title}</h1>
                <p>{campaign.description}</p>
                <div className="detail-hero__meta">
                  <span><DetailIcon name="location" />{campaign.location}</span>
                  <span>{campaign.type === "Dinero" ? "Donación monetaria" : "Donación de productos"}</span>
                </div>
                <div className="detail-hero__organization">
                  <span className="organization-monogram">{campaign.organization.slice(0, 2).toUpperCase()}</span>
                  <div><small>Organización responsable</small><strong>{campaign.organization}</strong></div>
                  <Link to="/#organizaciones">Consultar perfil →</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="detail-content">
          <div className="container detail-content__grid">
            <div className="detail-content__main">
              <article className="story-block">
                <span className="eyebrow">La historia</span>
                <h2>Una causa que nace cerca</h2>
                <p>{detail.story}</p>
              </article>

              <article className="needs-block">
                <span className="eyebrow">Necesidades de la campaña</span>
                <h2>{isProduct ? "Artículos que hacen falta" : "Un objetivo que podemos alcanzar juntos"}</h2>
                {isProduct ? (
                  <div className="detail-needs">
                    {campaign.requestedItems.map((item) => (
                      <div key={item.name}>
                        <span className="detail-needs__icon"><DetailIcon name="package" /></span>
                        <div><strong>{item.name}</strong><small>Necesarios: {item.needed} · Recibidos: {item.received}</small></div>
                        <span><strong>{item.needed - item.received}</strong> pendientes</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="money-need">
                    <DetailIcon name="heart" />
                    <div><span>Objetivo económico</span><strong>{formatPEN(campaign.goal)}</strong></div>
                    <p>{detail.donationUse}</p>
                  </div>
                )}
              </article>

              <article className="transparency-block">
                <div>
                  <span className="eyebrow">Confianza y transparencia</span>
                  <h2>Conoce el destino de tu ayuda</h2>
                </div>
                <div className="transparency-grid">
                  <Card>
                    <DetailIcon name="shield" />
                    <span>Propósito de la ONG</span>
                    <p>{detail.purpose}</p>
                  </Card>
                  <Card>
                    <DetailIcon name="heart" />
                    <span>Destino previsto</span>
                    <p>{detail.donationUse}</p>
                  </Card>
                </div>
                <small>Consulta el destino previsto para los aportes.</small>
              </article>

              <article className="updates-block">
                <span className="eyebrow">Actualizaciones</span>
                <h2>Así avanza la campaña</h2>
                <div className="updates-list">
                  {(campaign.updates || [{ date: campaign.publishedAt, title: campaign.status, text: campaign.title }]).map((update) => (
                    <div key={update.title}>
                      <time>{update.date}</time>
                      <span aria-hidden="true" />
                      <div><h3>{update.title}</h3><p>{update.text}</p><small>{campaign.organization}</small></div>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <aside className="donation-panel">
              <Badge tone="accent">{isProduct ? "Necesidad de productos" : "Objetivo económico"}</Badge>
              <div className="donation-panel__amount">
                <strong>{isProduct ? `${received} de ${goal}` : formatPEN(campaign.raised)}</strong>
                <span>{isProduct ? "artículos recibidos" : `de ${formatPEN(campaign.goal)}`}</span>
              </div>
              <div className="donation-panel__progress">
                <div aria-label={`${progress}% completado`} aria-valuemax="100" aria-valuemin="0" aria-valuenow={progress} className="progress" role="progressbar">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <span>{progress}% completado</span>
              </div>
              <TestProgress campaign={campaign} />
              <p>Los aportes monetarios se realizan en el entorno de prueba de Mercado Pago.</p>
              <Button onClick={() => navigate(`/donar/dinero/${campaign.id}`)}>Donar dinero</Button>
              <Button onClick={() => navigate(`/donar/productos/${campaign.id}`)} variant="outline">Donar productos</Button>
              <div className="donation-panel__trust"><DetailIcon name="shield" /><span>Organización responsable<br /><strong>Información visible y trazable</strong></span></div>
            </aside>
          </div>
        </section>

        <section className="related">
          <div className="container">
            <div className="related__heading"><div><span className="eyebrow">Sigue explorando</span><h2>Otras causas que pueden inspirarte</h2></div><Button to="/campanas" variant="ghost">Ver todas →</Button></div>
            <div className="related__grid">{related.map((item) => <RelatedCampaign campaign={item} key={item.id} />)}</div>
          </div>
        </section>
      </main>
      <Footer />
      {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
    </div>
  )
}
