import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import { Badge, Button } from "../components/ui"
import { campaignCatalog } from "../data/campaigns"
import { productNeeds } from "../data/products"
import "../campaign-detail.css"

export default function DonationPlaceholderPage({ type }) {
  const { campaignId } = useParams()
  const [notice, setNotice] = useState("")
  const campaign = campaignCatalog.find((item) => item.id === campaignId)
  const productNeed = productNeeds.find((item) => item.id === campaignId)
  const source = campaign?.title || productNeed?.name
  const isMoney = type === "money"

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(""), 4500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  return (
    <div className="app-shell">
      <Header onUnavailable={setNotice} />
      <main className="donation-placeholder">
        <div className="container donation-placeholder__inner">
          <Badge tone="accent">Próximo módulo</Badge>
          <span className="donation-placeholder__number">01</span>
          <h1>{isMoney ? "Donación monetaria" : "Ofrecimiento de productos"}</h1>
          <p>
            {source
              ? `Has llegado desde “${source}”. Esta ruta está preparada para incorporar el futuro flujo de ${isMoney ? "donación monetaria" : "ofrecimiento de artículos"}.`
              : "La campaña indicada no está disponible, pero puedes regresar al catálogo para elegir otra causa."}
          </p>
          <div className="donation-placeholder__notice">
            <strong>No se realizará ninguna operación real</strong>
            <span>
              Alma Colectiva no procesa pagos, datos bancarios ni envíos.
              {isMoney && " El futuro flujo mostrará todos los montos en soles peruanos (PEN)."}
            </span>
          </div>
          <div className="donation-placeholder__actions">
            {campaign && <Button to={`/campanas/${campaign.id}`}>Volver a la campaña</Button>}
            {productNeed && <Button to={`/productos/${productNeed.id}`}>Volver a la necesidad</Button>}
            <Button to={isMoney ? "/campanas" : "/productos"} variant="outline">{isMoney ? "Explorar campañas" : "Ver productos solicitados"}</Button>
          </div>
          <Link className="detail-back" to="/">Ir al inicio</Link>
        </div>
      </main>
      <Footer />
      {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
    </div>
  )
}
