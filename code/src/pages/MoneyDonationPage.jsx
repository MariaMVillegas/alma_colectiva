import { useMemo, useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Field } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import { formatPEN } from "../utils/currency"
import "../money-donation.css"

const quickAmounts = [10, 20, 50, 100]
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getCampaignProgress(campaign) {
  if (Number.isFinite(campaign.goal) && campaign.goal > 0 && Number.isFinite(campaign.raised)) {
    return {
      goal: formatPEN(campaign.goal),
      received: formatPEN(campaign.raised),
      percentage: Math.min(100, Math.round((campaign.raised / campaign.goal) * 100)),
    }
  }
  const goal = campaign.requestedItems?.reduce((sum, item) => sum + item.needed, 0) || 0
  const received = campaign.requestedItems?.reduce((sum, item) => sum + item.received, 0) || 0
  return {
    goal: `${goal} artículos`,
    received: `${received} recibidos`,
    percentage: goal ? Math.min(100, Math.round((received / goal) * 100)) : 0,
  }
}

function CampaignSelection({ campaign }) {
  const progress = getCampaignProgress(campaign)
  return (
    <aside className="money-campaign">
      <div className="money-campaign__image"><img alt={campaign.alt} src={campaign.image} /><Badge>Campaña elegida</Badge></div>
      <div className="money-campaign__body">
        <span>{campaign.category}</span>
        <h2>{campaign.title}</h2>
        <div className="money-campaign__org"><i>{campaign.organization.slice(0, 2).toUpperCase()}</i><div><small>ONG responsable</small><strong>{campaign.organization}</strong></div></div>
        <div className="money-campaign__goal"><div><span>Avance</span><strong>{progress.received}</strong></div><div><span>Objetivo</span><strong>{progress.goal}</strong></div></div>
        <div aria-label={`${progress.percentage}% completado`} aria-valuemax="100" aria-valuemin="0" aria-valuenow={progress.percentage} className="progress" role="progressbar"><span style={{ width: `${progress.percentage}%` }} /></div>
        <small>{progress.percentage}% del objetivo alcanzado</small>
        <Button to="/campanas" variant="ghost">Elegir otra campaña</Button>
      </div>
    </aside>
  )
}

function DonationSummary({ campaign, values, onEdit, onContinue }) {
  return (
    <section className="money-summary">
      <Badge tone="accent">Revisión del aporte</Badge>
      <h1>Todo listo para continuar</h1>
      <p>Comprueba los datos antes de continuar.</p>
      <div className="money-summary__campaign">
        <img alt="" src={campaign.image} />
        <div><span>Campaña</span><strong>{campaign.title}</strong><small>{campaign.organization}</small></div>
      </div>
      <dl>
        <div><dt>Monto</dt><dd>{formatPEN(Number(values.amount))}</dd></div>
        <div><dt>Frecuencia</dt><dd>{values.frequency}</dd></div>
        <div><dt>Donante</dt><dd>{values.firstName} {values.lastName}</dd></div>
        <div><dt>Correo</dt><dd>{values.email}</dd></div>
      </dl>
      <div className="money-summary__notice"><span aria-hidden="true">i</span><p>Continuar no realizará un cargo ni registrará el aporte como completado.</p></div>
      <div className="money-summary__actions">
        <Button onClick={onContinue}>Continuar al pago</Button>
        <Button onClick={onEdit} variant="outline">Regresar y editar</Button>
      </div>
    </section>
  )
}

export default function MoneyDonationPage() {
  const { campaignId } = useParams()
  const navigate = useNavigate()
  const { user, moneyDonationDraft, setMoneyDonationDraft, campaignCatalog, publicNgoCampaigns } = useAuth()
  const campaign = [...campaignCatalog, ...publicNgoCampaigns].find((item) => item.id === campaignId)
  const initialValues = useMemo(() => {
    if (moneyDonationDraft?.campaignId === campaignId) return moneyDonationDraft
    const nameParts = user?.name?.trim().split(/\s+/) || []
    return {
      campaignId,
      amount: "",
      frequency: "Donación única",
      firstName: user?.firstName || nameParts[0] || "",
      lastName: user?.lastName || nameParts.slice(1).join(" "),
      email: user?.email || "",
    }
  }, [campaignId, moneyDonationDraft, user])
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [step, setStep] = useState("details")

  if (!campaign) return <Navigate replace to="/campanas" />

  const update = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: "" }))
  }

  const selectAmount = (amount) => {
    setValues((current) => ({ ...current, amount: String(amount) }))
    setErrors((current) => ({ ...current, amount: "" }))
  }

  const validateAndReview = (event) => {
    event.preventDefault()
    const nextErrors = {}
    const amount = Number(values.amount)
    if (!values.amount) nextErrors.amount = "Selecciona o introduce un monto."
    else if (!Number.isFinite(amount) || amount < 1 || amount > 1000000 || !/^\d+(\.\d{1,2})?$/.test(values.amount)) nextErrors.amount = "Ingresa entre S/ 1 y S/ 1 000 000 con máximo dos decimales."
    if (!values.frequency) nextErrors.frequency = "Selecciona una frecuencia."
    if (!values.firstName.trim()) nextErrors.firstName = "Indica tu nombre."
    if (!values.lastName.trim()) nextErrors.lastName = "Indica tus apellidos."
    if (!values.email.trim()) nextErrors.email = "Indica tu correo electrónico."
    else if (!emailPattern.test(values.email)) nextErrors.email = "Introduce un correo válido."
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      window.requestAnimationFrame(() => document.querySelector("[aria-invalid='true']")?.focus())
      return
    }
    const draft = { ...values, requestId: crypto.randomUUID(), amount: String(amount), campaignId }
    setValues(draft)
    setMoneyDonationDraft(draft)
    setStep("summary")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const continueToPayment = () => {
    setMoneyDonationDraft({ ...values, campaignId })
    navigate("/donar/pago")
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="money-flow">
        <div className="container">
          <div className="money-flow__top">
            <Link to={`/campanas/${campaign.id}`}>← Volver a la campaña</Link>
            <div aria-label="Progreso del proceso"><span className="active">1</span><i /><span className={step === "summary" ? "active" : ""}>2</span><i /><span>3</span></div>
            <Badge>Sin cobro</Badge>
          </div>
          {step === "summary" ? (
            <div className="money-flow__summary-grid">
              <CampaignSelection campaign={campaign} />
              <DonationSummary campaign={campaign} onContinue={continueToPayment} onEdit={() => setStep("details")} values={values} />
            </div>
          ) : (
            <div className="money-flow__grid">
              <CampaignSelection campaign={campaign} />
              <form className="money-form" noValidate onSubmit={validateAndReview}>
                <div className="money-form__heading"><Badge tone="accent">Donación monetaria</Badge><h1>Elige cómo quieres aportar</h1><p>Todos los montos se expresan en soles peruanos (PEN).</p></div>
                <fieldset>
                  <legend><span>01</span><div><strong>Monto de la donación</strong><small>Selecciona una opción o escribe otra cantidad.</small></div></legend>
                  <div className="amount-options">
                    {quickAmounts.map((amount) => <button aria-pressed={Number(values.amount) === amount} className={Number(values.amount) === amount ? "active" : ""} key={amount} onClick={() => selectAmount(amount)} type="button">{formatPEN(amount)}</button>)}
                  </div>
                  <Field error={errors.amount} label="Otro monto en S/ *" min="1" name="amount" onChange={update} placeholder="0.00" step="0.01" type="number" value={values.amount} />
                </fieldset>
                <fieldset>
                  <legend><span>02</span><div><strong>Frecuencia</strong><small>Indica la frecuencia del aporte. No se programarán cobros.</small></div></legend>
                  <div className="frequency-options">
                    {["Donación única", "Donación recurrente"].map((frequency) => (
                      <label key={frequency}><input checked={values.frequency === frequency} name="frequency" onChange={update} type="radio" value={frequency} /><span><strong>{frequency}</strong><small>{frequency === "Donación única" ? "Una sola contribución." : "Opción visual: no generará cobros automáticos."}</small></span></label>
                    ))}
                  </div>
                  {errors.frequency && <span className="field__help field__help--error">{errors.frequency}</span>}
                </fieldset>
                <fieldset>
                  <legend><span>03</span><div><strong>Datos del donante</strong><small>Puedes editar la información precargada de tu sesión.</small></div></legend>
                  <div className="money-form__fields">
                    <Field autoComplete="given-name" error={errors.firstName} label="Nombre *" name="firstName" onChange={update} value={values.firstName} />
                    <Field autoComplete="family-name" error={errors.lastName} label="Apellidos *" name="lastName" onChange={update} value={values.lastName} />
                    <div><Field autoComplete="email" error={errors.email} label="Correo electrónico *" name="email" onChange={update} type="email" value={values.email} /></div>
                  </div>
                </fieldset>
                <div className="money-form__footer">
                  <div><span aria-hidden="true">i</span><p>No se procesará ningún pago ni se almacenarán datos bancarios en este paso.</p></div>
                  <Button type="submit">Revisar donación</Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
