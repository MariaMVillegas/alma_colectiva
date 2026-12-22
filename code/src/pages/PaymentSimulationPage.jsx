import { useState } from "react"
import { Navigate, useNavigate, useParams } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Field, Select } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import { campaignCatalog } from "../data/campaigns"
import { formatPEN } from "../utils/currency"
import "../money-donation.css"

const methods = [
  { id: "card", title: "Tarjeta de crédito o débito", detail: "Solo campos descriptivos; nunca solicitaremos números ni CVV.", mark: "TC" },
  { id: "wallet", title: "Billetera digital", detail: "Sin conexión con aplicaciones o proveedores.", mark: "BD" },
  { id: "transfer", title: "Transferencia bancaria", detail: "No se solicitan credenciales bancarias.", mark: "TB" },
]

const initialFields = {
  cardHolder: "",
  cardType: "",
  walletAlias: "",
  transferBank: "",
  transferReference: "",
  academicConsent: false,
}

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

function MethodFields({ method, values, errors, onChange }) {
  if (method === "card") {
    return (
      <div className="payment-method-fields">
        <div className="payment-safe-note"><strong>No ingreses datos reales de tarjetas</strong><span>No solicitamos número, fecha de vencimiento ni CVV.</span></div>
        <Field error={errors.cardHolder} label="Nombre de referencia del titular *" name="cardHolder" onChange={onChange} placeholder="Ej. Persona titular" value={values.cardHolder} />
        <Select error={errors.cardType} label="Tipo de tarjeta *" name="cardType" onChange={onChange} value={values.cardType}>
          <option value="">Selecciona una opción</option>
          <option>Crédito</option>
          <option>Débito</option>
        </Select>
      </div>
    )
  }
  if (method === "wallet") {
    return (
      <div className="payment-method-fields">
        <div className="payment-safe-note"><strong>Sin conexión con billeteras reales</strong><span>No escribas teléfonos, claves ni credenciales reales.</span></div>
        <Field error={errors.walletAlias} label="Alias de referencia de la billetera *" name="walletAlias" onChange={onChange} placeholder="Ej. mi-billetera" value={values.walletAlias} />
      </div>
    )
  }
  if (method === "transfer") {
    return (
      <div className="payment-method-fields">
        <div className="payment-safe-note"><strong>Sin acceso a banca real</strong><span>No solicitamos cuentas, contraseñas, tokens ni comprobantes bancarios.</span></div>
        <Select error={errors.transferBank} label="Entidad de referencia *" name="transferBank" onChange={onChange} value={values.transferBank}>
          <option value="">Selecciona una opción</option>
          <option>Entidad Andina</option>
          <option>Caja del Sur</option>
          <option>Entidad Central</option>
        </Select>
        <Field error={errors.transferReference} label="Referencia del aporte *" name="transferReference" onChange={onChange} placeholder="Ej. APORTE-001" value={values.transferReference} />
      </div>
    )
  }
  return null
}

export default function PaymentSimulationPage() {
  const navigate = useNavigate()
  const { moneyDonationDraft, registerDemoMoneyDonation, setPaymentAttempt, publicNgoCampaigns } = useAuth()
  const campaign = [...campaignCatalog, ...publicNgoCampaigns].find((item) => item.id === moneyDonationDraft?.campaignId)
  const [method, setMethod] = useState("")
  const [values, setValues] = useState(initialFields)
  const [errors, setErrors] = useState({})
  const [testResult, setTestResult] = useState("approved")
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!campaign || !moneyDonationDraft) return <Navigate replace to="/campanas" />

  const update = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }))
    setErrors((current) => ({ ...current, [name]: "" }))
  }

  const selectMethod = (nextMethod) => {
    setMethod(nextMethod)
    setErrors((current) => ({ ...current, method: "" }))
  }

  const validate = () => {
    const nextErrors = {}
    if (!method) nextErrors.method = "Selecciona un método."
    if (method === "card") {
      if (!values.cardHolder.trim()) nextErrors.cardHolder = "Escribe un nombre de referencia."
      if (!values.cardType) nextErrors.cardType = "Selecciona un tipo de tarjeta."
    }
    if (method === "wallet" && !values.walletAlias.trim()) nextErrors.walletAlias = "Escribe un alias de referencia."
    if (method === "transfer") {
      if (!values.transferBank) nextErrors.transferBank = "Selecciona una entidad de referencia."
      if (!values.transferReference.trim()) nextErrors.transferReference = "Escribe una referencia para el aporte."
    }
    if (!values.academicConsent) nextErrors.academicConsent = "Confirma que entiendes que no se realizará ningún cobro."
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const simulate = (event) => {
    event.preventDefault()
    if (!validate() || isSubmitting) return
    setIsSubmitting(true)
    const draftKey = moneyDonationDraft.draftId || `${campaign.id}-${moneyDonationDraft.amount}-${moneyDonationDraft.email}`
    const key = draftKey.replace(/[^a-z0-9]/gi, "").slice(-10).toUpperCase()
    const date = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric" }).format(new Date())
    const paymentMethod = methods.find((item) => item.id === method)?.title
    const attemptId = `AC-INT-${key}-${testResult.slice(0, 3).toUpperCase()}`

    if (testResult === "approved") {
      const donationId = `AC-AP-${key}`
      const donation = {
        id: donationId,
        campaignId: campaign.id,
        campaign: campaign.title,
        organization: campaign.organization,
        amount: Number(moneyDonationDraft.amount),
        date,
        status: "Confirmada",
        frequency: moneyDonationDraft.frequency,
        donorName: `${moneyDonationDraft.firstName} ${moneyDonationDraft.lastName}`,
        donorEmail: moneyDonationDraft.email,
        paymentMethod,
        isDemo: true,
      }
      registerDemoMoneyDonation(donation)
      setPaymentAttempt({ ...donation, result: "approved" })
      navigate(`/donar/comprobante/${donationId}`)
      return
    }

    setPaymentAttempt({
      id: attemptId,
      campaignId: campaign.id,
      campaign: campaign.title,
      organization: campaign.organization,
      amount: Number(moneyDonationDraft.amount),
      date,
      frequency: moneyDonationDraft.frequency,
      donorName: `${moneyDonationDraft.firstName} ${moneyDonationDraft.lastName}`,
      donorEmail: moneyDonationDraft.email,
      paymentMethod,
      result: testResult,
      isDemo: true,
    })
    navigate(`/donar/comprobante/${attemptId}`)
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="payment-page">
        <div className="container">
          <div className="payment-warning"><span aria-hidden="true">i</span><div><strong>No se procesan cobros</strong><p>No ingreses números de tarjeta, CVV, claves, cuentas o credenciales financieras.</p></div></div>
          <div className="payment-page__grid">
            <PaymentSummary campaign={campaign} draft={moneyDonationDraft} />
            <form className="payment-form" noValidate onSubmit={simulate}>
              <div className="payment-form__heading"><Badge tone="accent">Paso 3 de 3</Badge><h1>Selecciona un método de pago</h1><p>Elige una opción y completa los campos sin usar datos financieros reales.</p></div>
              <fieldset>
                <legend>Método de pago *</legend>
                <div className="payment-methods">
                  {methods.map((item) => (
                    <button aria-pressed={method === item.id} className={method === item.id ? "active" : ""} key={item.id} onClick={() => selectMethod(item.id)} type="button">
                      <span>{item.mark}</span><div><strong>{item.title}</strong><small>{item.detail}</small></div>
                    </button>
                  ))}
                </div>
                {errors.method && <span className="field__help field__help--error">{errors.method}</span>}
              </fieldset>
              {method && <fieldset><legend>Datos de referencia</legend><MethodFields errors={errors} method={method} onChange={update} values={values} /></fieldset>}
              <fieldset>
                <legend>Estado del registro *</legend>
                <div className="test-results">
                  {[["approved", "Aprobado"], ["rejected", "Rechazado"], ["pending", "Pendiente"]].map(([value, label]) => (
                    <label key={value}><input checked={testResult === value} name="testResult" onChange={(event) => setTestResult(event.target.value)} type="radio" value={value} /><span>{label}</span></label>
                  ))}
                </div>
                <p className="test-results__note">El resultado es elegido manualmente y no consulta a ninguna entidad financiera.</p>
              </fieldset>
              <label className={`payment-consent ${errors.academicConsent ? "payment-consent--error" : ""}`}>
                <input checked={values.academicConsent} name="academicConsent" onChange={update} type="checkbox" />
                <span>Entiendo que no se realizará ningún cobro.</span>
              </label>
              {errors.academicConsent && <span className="field__help field__help--error">{errors.academicConsent}</span>}
              <Button disabled={isSubmitting} type="submit">{isSubmitting ? "Guardando…" : "Registrar resultado"}</Button>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export function DemoReceiptPage() {
  const { donationId } = useParams()
  const { moneyDonations, paymentAttempt, publicNgoCampaigns } = useAuth()
  const donation = moneyDonations.find((item) => item.id === donationId)
  const record = donation || (paymentAttempt?.id === donationId ? paymentAttempt : null)
  const campaign = [...campaignCatalog, ...publicNgoCampaigns].find((item) => item.id === record?.campaignId)
  if (!record || !campaign) return <Navigate replace to="/campanas" />
  const result = donation ? "approved" : record.result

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
      {result === "approved" && (
        <main className="receipt-page">
          <div className="container receipt-page__grid">
            <section className="receipt-confirmation">
              <span className="receipt-confirmation__icon" aria-hidden="true">✓</span>
              <Badge tone="success">Registro aprobado</Badge>
              <h1>¡Gracias por ser parte del cambio!</h1>
              <p>El aporte quedó registrado durante esta sesión. No se realizó ningún cobro.</p>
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
      )}
      {result === "pending" && (
        <main className="receipt-status-page">
          <div className="container receipt-status">
            <span className="receipt-status__icon" aria-hidden="true">…</span>
            <Badge tone="accent">Sin cobro</Badge>
            <h1>Registro pendiente de confirmación</h1>
            <p>El registro quedó pendiente. No se completó el aporte ni se realizó ningún cobro.</p>
            <div className="receipt-status__summary"><span>{record.campaign}</span><strong>{formatPEN(record.amount)}</strong><small>{record.organization}</small></div>
            <Button to="/donar/pago">Volver al resumen del pago</Button>
            <Button to={`/donar/dinero/${campaign.id}`} variant="outline">Modificar donación</Button>
            <Button to="/campanas" variant="ghost">Volver a campañas</Button>
          </div>
        </main>
      )}
      {result === "rejected" && (
        <main className="receipt-status-page receipt-status-page--rejected">
          <div className="container receipt-status">
            <span className="receipt-status__icon" aria-hidden="true">×</span>
            <Badge>Sin cobro</Badge>
            <h1>El registro fue rechazado</h1>
            <p>El aporte no quedó registrado y no se realizó ningún cobro.</p>
            <div className="receipt-status__summary"><span>{record.campaign}</span><strong>{formatPEN(record.amount)}</strong><small>{record.organization}</small></div>
            <Button to="/donar/pago">Volver a intentar</Button>
            <Button to={`/donar/dinero/${campaign.id}`} variant="outline">Volver al flujo de donación</Button>
            <Button to="/campanas" variant="ghost">Volver a campañas</Button>
          </div>
        </main>
      )}
      <Footer />
    </div>
  )
}
