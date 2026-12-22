import { useEffect, useState } from "react"
import { Navigate, useNavigate, useParams } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import { Badge, Button } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import { formatPEN } from "../utils/currency"
import { api, session, startCheckout } from "../checkout"
import "../money-donation.css"

function PaymentSummary({ campaign, draft }) {
  return (
    <aside className="payment-summary-card">
      <Badge tone="accent">Resumen del pago</Badge>
      <div className="payment-summary-card__campaign"><img alt={campaign.alt} src={campaign.image} /><div><span>Campaña</span><strong>{campaign.title}</strong></div></div>
      <dl>
        <div><dt>ONG destinataria</dt><dd>{campaign.organization}</dd></div>
        <div><dt>Donante</dt><dd>{draft.firstName} {draft.lastName}</dd></div>
        <div><dt>Frecuencia</dt><dd>{draft.frequency}</dd></div>
        <div><dt>Importe</dt><dd>{formatPEN(Number(draft.amount))}</dd></div>
      </dl>
      <Button to={`/donar/dinero/${campaign.id}`} variant="outline">Modificar donación</Button>
    </aside>
  )
}

function SignIn() {
  const navigate = useNavigate()
  return <div className="receipt-status">
    <p>Para consultar o pagar una donación, inicia sesión con tu correo y contraseña de donante.</p>
    <Button onClick={() => navigate("/iniciar-sesion", { state: { checkout: window.location.pathname } })}>Iniciar sesión</Button>
  </div>
}

export default function CheckoutPage() {
  const { moneyDonationDraft: draft, campaignCatalog, publicNgoCampaigns, user } = useAuth()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const returned = () => setBusy(false)
    window.addEventListener("pageshow", returned)
    return () => window.removeEventListener("pageshow", returned)
  }, [])
  const [error, setError] = useState("")
  const campaign = [...campaignCatalog, ...publicNgoCampaigns].find((item) => item.id === draft?.campaignId)
  if (!draft || !campaign) return <Navigate replace to="/campanas" />

  async function pay() {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      window.location.assign(await startCheckout(draft))
    } catch (cause) {
      setError(cause.message)
      setBusy(false)
    }
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="payment-page">
        <div className="container">
          <div className="payment-warning"><span aria-hidden="true">i</span><div>
            <strong>Entorno de prueba · Sin cobros reales</strong>
            <p>Usa únicamente tarjetas de prueba en Mercado Pago. Alma Colectiva no recibe los datos de tu tarjeta.</p>
          </div></div>
          <div className="payment-page__grid">
            <PaymentSummary campaign={campaign} draft={draft} />
            <section className="payment-form">
              <div className="payment-form__heading">
                <Badge tone="accent">Paso 3 de 3</Badge>
                <h1>Pago con Mercado Pago</h1>
                <p>Completa un pago único de {formatPEN(Number(draft.amount))} en Checkout Pro. No se activarán cargos recurrentes.</p>
              </div>
              {error && <p role="alert">{error}</p>}
              {Boolean(session()) && user?.role === "donor"
                ? <Button disabled={busy} onClick={pay}>{busy ? "Preparando pago…" : "Ir a Mercado Pago"}</Button>
                : <SignIn />}
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export function ReceiptPage() {
  const { donationId } = useParams()
  const { user, setMoneyDonationDraft } = useAuth()
  const [record, setRecord] = useState(null)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)
  const signedIn = user?.role === "donor" && Boolean(session())

  useEffect(() => {
    if (!signedIn) return
    let stopped = false
    let timer
    let checks = 0
    setError("")
    setRecord(null)
    async function verify() {
      try {
        const payment = await api("/checkout/" + encodeURIComponent(donationId) + "/verify", {})
        if (stopped) return
        setRecord(payment)
        if (payment.result === "pending" && ++checks < 5) timer = setTimeout(verify, 6000)
        if (payment.result === "approved") {
          setMoneyDonationDraft(null)
          window.dispatchEvent(new Event("checkout-updated"))
        }
      } catch (cause) {
        if (!stopped) setError(cause.message)
      }
    }
    verify()
    return () => { stopped = true; clearTimeout(timer) }
  }, [donationId, signedIn, retry, setMoneyDonationDraft])

  if (!signedIn || record?.result !== "approved") {
    const rejected = record?.result === "rejected"
    return <div className="app-shell">
      <Header />
      <main className={rejected ? "receipt-status-page receipt-status-page--rejected" : "receipt-status-page"}>
        {!signedIn ? <SignIn /> : <div className="container receipt-status" aria-live="polite">
          <Badge>Mercado Pago · Prueba</Badge>
          <h1>{error ? "No pudimos verificar el pago" : record ? "Pago " + record.status.toLowerCase() : "Verificando pago…"}</h1>
          {error && <p role="alert">{error}</p>}
          {record && <div className="receipt-status__summary"><span>{record.campaign}</span><strong>{formatPEN(record.amount)}</strong></div>}
          {rejected ? <Button to={"/donar/dinero/" + record.campaignId}>Intentar otra donación</Button>
            : <Button disabled={!record && !error} onClick={() => setRetry(retry + 1)}>Consultar estado</Button>}
          <Button to="/panel?vista=dinero" variant="outline">Mis donaciones</Button>
        </div>}
      </main>
      <Footer />
    </div>
  }

  const downloadReceipt = () => {
    const content = [
      "ALMA COLECTIVA — COMPROBANTE DE REGISTRO",
      "Este archivo no representa una transacción real.",
      "",
      `Código de registro: ${record.id}`,
      `Fecha: ${record.date}`,
      `Donante: ${record.donorName}`,
      `Correo: ${record.donorEmail}`,
      `ONG destinataria: ${record.organization}`,
      `Campaña: ${record.campaign}`,
      `Monto: ${formatPEN(record.amount)}`,
      `Método seleccionado: ${record.paymentMethod}`,
      "Estado: Aprobado · Sin cobro",
    ].join("\n")
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = `comprobante-${record.id}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="app-shell">
      <Header />
        <main className="receipt-page">
          <div className="container receipt-page__grid">
            <section className="receipt-confirmation">
              <span className="receipt-confirmation__icon" aria-hidden="true">✓</span>
              <Badge tone="success">Mercado Pago · Prueba aprobada</Badge>
              <h1>¡Gracias por ser parte del cambio!</h1>
              <p>El aporte quedó registrado como prueba. No se realizó ningún cobro.</p>
              <div className="receipt-confirmation__actions">
                <Button to="/panel?vista=dinero">Ver mis donaciones</Button>
                <Button to="/campanas" variant="outline">Volver a campañas</Button>
                <Button onClick={downloadReceipt} variant="ghost">Descargar comprobante</Button>
              </div>
            </section>
            <section className="receipt-document">
              <div className="receipt-document__head"><div><span>Alma Colectiva</span><strong>Comprobante de registro</strong></div><Badge tone="success">Aprobado</Badge></div>
              <div className="receipt-document__code"><span>Código de registro</span><strong>{record.id}</strong></div>
              <dl>
                <div><dt>Fecha</dt><dd>{record.date}</dd></div>
                <div><dt>Nombre del donante</dt><dd>{record.donorName}</dd></div>
                <div><dt>Correo electrónico</dt><dd>{record.donorEmail}</dd></div>
                <div><dt>ONG destinataria</dt><dd>{record.organization}</dd></div>
                <div><dt>Campaña</dt><dd>{record.campaign}</dd></div>
                <div><dt>Método seleccionado</dt><dd>{record.paymentMethod}</dd></div>
                <div className="receipt-document__amount"><dt>Monto</dt><dd>{formatPEN(record.amount)}</dd></div>
                <div><dt>Estado</dt><dd>Aprobado · Sin cobro</dd></div>
              </dl>
              <p>Este documento no tiene validez financiera ni tributaria y no acredita un pago.</p>
            </section>
          </div>
      </main>
      <Footer />
    </div>
  )
}
