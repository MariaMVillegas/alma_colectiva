import { useState } from "react"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Card } from "../components/ui"
import "../donation-form.css"

const statusTone = {
  "Pendiente de coordinación": "accent",
  "En coordinación": "accent",
  Entregado: "success",
  Cancelado: "neutral",
}

export default function MyDonationsPage({ donations, onCancel }) {
  const [expandedId, setExpandedId] = useState(null)
  const [pendingCancel, setPendingCancel] = useState(null)
  const [notice, setNotice] = useState("")

  const confirmCancel = (donationId) => {
    onCancel(donationId)
    setPendingCancel(null)
  }

  return (
    <div className="app-shell">
      <Header onUnavailable={setNotice} />
      <main>
        <section className="my-donations-hero">
          <div className="container">
            <Badge tone="accent">Actividad de esta sesión</Badge>
            <h1>Mis donaciones de productos</h1>
            <p>Consulta tus ofrecimientos y su estado. Los registros nuevos solo se conservarán mientras permanezcas en esta sesión.</p>
          </div>
        </section>
        <section className="my-donations">
          <div className="container">
            <div className="my-donations__toolbar">
              <p><strong>{donations.length}</strong> ofertas registradas</p>
              <Button to="/donar/productos">Donar otro producto</Button>
            </div>
            {donations.length > 0 ? (
              <div className="donation-records">
                {donations.map((donation) => (
                  <Card className="donation-record" key={donation.id}>
                    <div className="donation-record__top">
                      <div><span>{donation.createdAt}</span><h2>{donation.productName}</h2><small>{donation.id}</small></div>
                      <Badge tone={statusTone[donation.status]}>{donation.status}</Badge>
                    </div>
                    <div className="donation-record__summary">
                      <div><span>Cantidad</span><strong>{donation.quantity}</strong></div>
                      <div><span>ONG destinataria</span><strong>{donation.destinationName}</strong></div>
                      <div><span>Modalidad</span><strong>{donation.modality}</strong></div>
                    </div>
                    {expandedId === donation.id && (
                      <div className="donation-record__details">
                        <p>{donation.description}</p>
                        <dl>
                          <div><dt>Categoría</dt><dd>{donation.category}</dd></div>
                          <div><dt>Estado del producto</dt><dd>{donation.condition}</dd></div>
                          <div><dt>Ubicación</dt><dd>{donation.district}, {donation.province}, {donation.department}</dd></div>
                          <div><dt>Fotografías</dt><dd>{donation.photoNames.join(", ")}</dd></div>
                        </dl>
                      </div>
                    )}
                    {pendingCancel === donation.id && (
                      <div className="cancel-confirmation" role="alert">
                        <p>¿Confirmas que deseas cancelar esta oferta?</p>
                        <Button onClick={() => confirmCancel(donation.id)} variant="outline">Sí, cancelar oferta</Button>
                        <Button onClick={() => setPendingCancel(null)} variant="ghost">Mantener oferta</Button>
                      </div>
                    )}
                    <div className="donation-record__actions">
                      <Button onClick={() => setExpandedId((current) => current === donation.id ? null : donation.id)} variant="ghost">
                        {expandedId === donation.id ? "Ocultar detalles" : "Ver detalles"}
                      </Button>
                      {donation.status === "Pendiente de coordinación" && (
                        <Button onClick={() => setPendingCancel(donation.id)} variant="outline">Cancelar oferta</Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="products-empty">
                <h2>Aún no tienes productos ofrecidos</h2>
                <p>Explora las necesidades publicadas o registra un producto que quieras donar.</p>
                <Button to="/productos">Explorar necesidades</Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
      {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
    </div>
  )
}
