import { useRef, useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import Brand from "../components/Brand"
import { Badge, Button, Card, Field, Select, Textarea } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import { demoNgoData } from "../data/ngo"
import { formatPEN } from "../utils/currency"
import { prepareLogo } from "../utils/prepareLogo"
import NgoCampaignManagement from "./NgoCampaignManagement"
import NgoDonationsReceived from "./NgoDonationsReceived"
import "../ngo-dashboard.css"

const views = [
  { id: "resumen", label: "Resumen", icon: "grid" },
  { id: "campanas", label: "Mis campañas", icon: "campaign" },
  { id: "donaciones", label: "Donaciones recibidas", icon: "money" },
  { id: "productos", label: "Productos recibidos", icon: "box" },
  { id: "perfil", label: "Perfil de la ONG", icon: "user" },
]

const emptyData = { campaigns: [], moneyDonations: [], products: [], monthlyEvolution: [] }
const statusTone = {
  Publicada: "success",
  Cerrada: "neutral",
  Borrador: "neutral",
  "Pendiente de revisión": "accent",
  Rechazada: "neutral",
  Confirmada: "success",
  "En revisión": "accent",
  "En coordinación": "accent",
  "Pendiente de coordinación": "accent",
  Entregado: "success",
}

function NgoIcon({ name }) {
  const paths = {
    grid: <><rect height="7" rx="1" width="7" x="3" y="3" /><rect height="7" rx="1" width="7" x="14" y="3" /><rect height="7" rx="1" width="7" x="3" y="14" /><rect height="7" rx="1" width="7" x="14" y="14" /></>,
    campaign: <><path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16" /><path d="M8 7h8M8 11h8M8 15h5" /></>,
    money: <><rect height="14" rx="2" width="20" x="2" y="5" /><path d="M16 9h2M6 15H4m8-6a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" /></>,
    box: <path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7m-9 4v10" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    exit: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M14 3h7v18h-7" /></>,
  }
  return <svg aria-hidden="true" className="ngo-icon" fill="none" viewBox="0 0 24 24">{paths[name]}</svg>
}

function EmptyNgoState({ title, children }) {
  return <div className="ngo-empty"><span aria-hidden="true">○</span><h3>{title}</h3><p>{children}</p></div>
}

function VerificationNotice({ status }) {
  const verified = status === "Verificada"
  return (
    <div className={`ngo-verification ${verified ? "ngo-verification--approved" : ""}`}>
      <span aria-hidden="true">{verified ? "✓" : "i"}</span>
      <div><small>Estado de la organización</small><strong>{status}</strong><p>{verified ? "La organización puede publicar campañas y gestionar sus aportes." : "La organización no puede publicar campañas hasta que un administrador complete la revisión."}</p></div>
    </div>
  )
}

function NgoSummaryCard({ label, value, detail, icon }) {
  return <Card className="ngo-stat"><span><NgoIcon name={icon} /></span><small>{label}</small><strong>{value}</strong><p>{detail}</p></Card>
}

function DonationCharts({ data }) {
  const max = Math.max(...data.monthlyEvolution.map((item) => item.amount), 1)
  const campaignTotal = data.campaigns.reduce((sum, campaign) => sum + campaign.raised, 0) || 1
  const colors = ["var(--mauve)", "var(--brown)", "var(--success)"]
  let currentAngle = 0
  const gradient = data.campaigns.map((campaign, index) => {
    const start = currentAngle
    currentAngle += (campaign.raised / campaignTotal) * 360
    return `${colors[index % colors.length]} ${start}deg ${currentAngle}deg`
  }).join(", ")

  return (
    <div className="ngo-charts">
      <Card className="ngo-chart-card">
        <div><span className="eyebrow">Resumen de registros</span><h3>Evolución de donaciones</h3></div>
        {data.monthlyEvolution.length ? (
          <div className="bar-chart" aria-label="Evolución mensual de los aportes">
            {data.monthlyEvolution.map((item) => <div key={item.month}><span style={{ height: `${Math.max(8, (item.amount / max) * 100)}%` }}><i>{formatPEN(item.amount)}</i></span><small>{item.month}</small></div>)}
          </div>
        ) : <EmptyNgoState title="Sin datos todavía">La evolución aparecerá cuando existan aportes.</EmptyNgoState>}
      </Card>
      <Card className="ngo-chart-card ngo-chart-card--distribution">
        <div><span className="eyebrow">Resumen de registros</span><h3>Distribución por campaña</h3></div>
        {data.campaigns.length ? (
          <div className="distribution-chart">
            <div aria-label="Distribución por campaña" role="img" style={{ background: `conic-gradient(${gradient})` }}><span>{data.campaigns.length}<small>campañas</small></span></div>
            <ul>{data.campaigns.map((campaign, index) => <li key={campaign.id}><i style={{ background: colors[index % colors.length] }} /><span>{campaign.title}</span><strong>{Math.round((campaign.raised / campaignTotal) * 100)}%</strong></li>)}</ul>
          </div>
        ) : <EmptyNgoState title="Sin campañas">No hay distribución disponible.</EmptyNgoState>}
      </Card>
    </div>
  )
}

function RecentNgoActivity({ moneyDonations, products }) {
  const activity = [
    ...moneyDonations.slice(0, 3).map((item) => ({ ...item, title: `${formatPEN(item.amount)} · ${item.donor}`, type: "Donación monetaria" })),
    ...products.slice(0, 3).map((item) => ({ ...item, title: `${item.received} ${item.name}`, type: "Oferta de productos" })),
  ]
  return (
    <section className="ngo-activity">
      <div className="ngo-section-heading"><div><span className="eyebrow">Últimos movimientos</span><h2>Actividad reciente</h2></div></div>
      {activity.length ? <div>{activity.map((item) => <article key={item.id}><span>{item.type === "Donación monetaria" ? "S/" : "P"}</span><div><small>{item.date} · {item.type}</small><h3>{item.title}</h3><p>{item.campaign}</p></div><Badge tone={statusTone[item.status]}>{item.status}</Badge></article>)}</div> : <EmptyNgoState title="Aún no hay actividad">Las donaciones y ofertas relacionadas con esta ONG aparecerán aquí.</EmptyNgoState>}
    </section>
  )
}

function SummaryView({ data }) {
  const totalRaised = data.campaigns.reduce((sum, campaign) => sum + campaign.raised, 0)
  const pendingNeeds = data.products.reduce((sum, product) => sum + Math.max(0, product.requested - product.received), 0)
  const receivedProducts = data.products
    .filter((product) => product.status === "Recibido")
    .reduce((sum, product) => sum + Number(product.receivedQuantity || product.offeredQuantity || 0), 0)
  return (
    <>
      <section>
        <div className="ngo-section-heading"><div><span className="eyebrow">Resumen institucional</span><h2>El impacto de tu organización</h2><p>Consulta los aportes y campañas de tu organización en esta sesión.</p></div></div>
        <div className="ngo-stats">
          <NgoSummaryCard detail="Campañas publicadas" icon="campaign" label="Campañas activas" value={data.campaigns.filter((item) => item.status === "Publicada").length} />
          <NgoSummaryCard detail="Importe registrado" icon="money" label="Total recaudado" value={formatPEN(totalRaised)} />
          <NgoSummaryCard detail="Aportes monetarios" icon="grid" label="Donaciones recibidas" value={data.campaigns.reduce((sum, item) => sum + item.donations, 0)} />
          <NgoSummaryCard detail="Unidades confirmadas" icon="box" label="Productos recibidos" value={receivedProducts} />
          <NgoSummaryCard detail="Unidades por cubrir" icon="box" label="Necesidades pendientes" value={pendingNeeds} />
        </div>
      </section>
      <DonationCharts data={data} />
      <RecentNgoActivity moneyDonations={data.moneyDonations} products={data.products} />
    </>
  )
}

function MoneyReceivedView({ donations }) {
  const [search, setSearch] = useState("")
  const filtered = donations.filter((item) => `${item.donor} ${item.campaign}`.toLocaleLowerCase("es").includes(search.trim().toLocaleLowerCase("es")))
  return (
    <section>
      <div className="ngo-section-heading"><div><span className="eyebrow">Aportes monetarios</span><h2>Donaciones recibidas</h2><p>Consulta los registros vinculados únicamente a esta ONG.</p></div></div>
      <div className="ngo-search"><Field label="Buscar por donante o campaña" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar en el historial" type="search" value={search} /></div>
      {filtered.length ? <div className="ngo-donations">{filtered.map((item) => <Card className="ngo-donation" key={item.id}><div><small>{item.date}</small><strong>{item.donor}</strong><span>{item.campaign}</span></div><strong>{formatPEN(item.amount)}</strong><Badge tone={statusTone[item.status]}>{item.status}</Badge></Card>)}</div> : <EmptyNgoState title="No encontramos donaciones">Cambia la búsqueda para consultar otros registros.</EmptyNgoState>}
    </section>
  )
}

function ProductsView({ products }) {
  return (
    <section>
      <div className="ngo-section-heading"><div><span className="eyebrow">Aportes materiales</span><h2>Productos recibidos</h2><p>Consulta cantidades solicitadas, recibidas y pendientes.</p></div></div>
      {products.length ? <div className="ngo-products">{products.map((item) => {
        const pending = Math.max(0, item.requested - item.received)
        const progress = Math.min(100, Math.round((item.received / item.requested) * 100))
        return <Card className="ngo-product-card" key={item.id}><div><span>{item.date}</span><Badge tone={statusTone[item.status]}>{item.status}</Badge></div><h3>{item.name}</h3><p>{item.campaign}</p><div className="ngo-product-counts"><div><span>Solicitados</span><strong>{item.requested}</strong></div><div><span>Recibidos</span><strong>{item.received}</strong></div><div><span>Pendientes</span><strong>{pending}</strong></div></div><div className="ngo-product-progress"><span style={{ width: `${progress}%` }} /></div></Card>
      })}</div> : <EmptyNgoState title="No hay productos registrados">Las ofertas dirigidas a esta ONG aparecerán aquí.</EmptyNgoState>}
    </section>
  )
}

function NgoProfileView({ user, onSave }) {
  const [values, setValues] = useState({
    organizationName: user.name || "",
    description: user.description || "",
    category: user.category || "",
    location: user.location || "",
    contactName: user.contactName || "",
    email: user.email || "",
    phone: user.phone || "",
    logo: user.logo || "",
  })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState("")
  const [logoProcessing, setLogoProcessing] = useState(false)
  const [failedLogo, setFailedLogo] = useState("")
  const logoRequest = useRef(0)

  const update = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: "" }))
    setMessage("")
  }

  const loadLogo = async (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const request = ++logoRequest.current
    setLogoProcessing(true)
    setMessage("")
    setErrors((current) => ({ ...current, logo: "" }))
    try {
      const logo = await prepareLogo(file)
      if (request !== logoRequest.current) return
      setFailedLogo("")
      setValues((current) => ({ ...current, logo }))
    } catch {
      if (request !== logoRequest.current) return
      input.value = ""
      setErrors((current) => ({
        ...current,
        logo: "No se pudo abrir la imagen. Si el archivo se ve bien en otra aplicación, expórtalo como JPG o PNG y vuelve a intentarlo.",
      }))
    } finally {
      if (request === logoRequest.current) setLogoProcessing(false)
    }
  }

  const submit = (event) => {
    event.preventDefault()
    if (logoProcessing) return
    const nextErrors = {}
    if (!values.organizationName.trim()) nextErrors.organizationName = "Indica el nombre de la ONG."
    if (!values.description.trim()) nextErrors.description = "Añade una descripción."
    if (!values.category) nextErrors.category = "Selecciona una categoría."
    if (!values.location.trim()) nextErrors.location = "Indica la ubicación."
    if (!values.contactName.trim()) nextErrors.contactName = "Indica una persona de contacto."
    if (!values.email.trim()) nextErrors.email = "Indica un correo."
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = "Introduce un correo válido."
    if (!values.phone.trim()) nextErrors.phone = "Indica un teléfono."
    else if (!/^[0-9+()\s-]{7,18}$/.test(values.phone)) nextErrors.phone = "Introduce un teléfono válido."
    setErrors({ ...nextErrors, logo: errors.logo })
    if (Object.keys(nextErrors).length) return
    onSave(values)
    setMessage("El perfil se actualizó correctamente durante esta sesión.")
  }

  return (
    <section className="ngo-profile-view">
      <div className="ngo-section-heading"><div><span className="eyebrow">Información institucional</span><h2>Perfil de la ONG</h2><p>Edita los datos visibles durante esta sesión.</p></div></div>
      <form className="ngo-profile-form" noValidate onSubmit={submit}>
        <div className="ngo-logo-editor">
          <div>{values.logo && values.logo !== failedLogo ? <img alt="Logotipo de la organización" onError={() => setFailedLogo(values.logo)} src={values.logo} /> : <span>{values.organizationName.slice(0, 2).toUpperCase()}</span>}</div>
          <label>
            <strong>Logotipo de la ONG</strong>
            <small id="ngo-logo-help">Las imágenes grandes se reducen automáticamente. Solo para esta sesión.</small>
            <input accept="image/*" aria-describedby={errors.logo ? "ngo-logo-help ngo-logo-error" : "ngo-logo-help"} aria-invalid={Boolean(errors.logo)} onChange={loadLogo} type="file" />
          </label>
          {logoProcessing && <span className="field__help" role="status">Preparando la imagen…</span>}
          {errors.logo && <span className="field__help field__help--error" id="ngo-logo-error" role="alert">{errors.logo}</span>}
        </div>
        {message && <div aria-live="polite" className="profile-success" role="status">{message}</div>}
        <div className="ngo-profile-form__grid">
          <Field error={errors.organizationName} label="Nombre de la organización *" name="organizationName" onChange={update} value={values.organizationName} />
          <Select error={errors.category} label="Categoría *" name="category" onChange={update} value={values.category}><option value="">Selecciona</option>{["Educación", "Salud", "Desarrollo comunitario", "Medio ambiente", "Infancia", "Otros"].map((item) => <option key={item}>{item}</option>)}</Select>
          <div className="ngo-profile-form__full"><Textarea error={errors.description} label="Descripción *" name="description" onChange={update} value={values.description} /></div>
          <Field error={errors.location} label="Ubicación *" name="location" onChange={update} value={values.location} />
          <Field error={errors.contactName} label="Persona de contacto *" name="contactName" onChange={update} value={values.contactName} />
          <Field error={errors.email} label="Correo institucional *" name="email" onChange={update} type="email" value={values.email} />
          <Field error={errors.phone} label="Teléfono *" name="phone" onChange={update} type="tel" value={values.phone} />
        </div>
        <div className="ngo-profile-form__actions"><Button disabled={logoProcessing} type="submit">Guardar cambios</Button></div>
      </form>
    </section>
  )
}

export default function NgoDashboard() {
  const { user, logout, updateNgoProfile, moneyDonations, productDonations, ngoCampaignsByOrganization, ngoProductsByOrganization, saveNgoCampaign, closeNgoCampaign, updateNgoReceivedProduct } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [notice, setNotice] = useState("")
  const navigate = useNavigate()
  if (!user) return <Navigate replace to="/iniciar-sesion" />
  if (user.role !== "ngo") return <Navigate replace to="/panel" />

  const baseData = demoNgoData[user.id] || emptyData
  const relatedMoney = moneyDonations.filter((item) => item.organization === user.name)
  const relatedProducts = productDonations.filter((item) => item.destinationName === user.name)
  const data = {
    ...baseData,
    campaigns: ngoCampaignsByOrganization[user.id] || [],
    moneyDonations: [...relatedMoney, ...baseData.moneyDonations.filter((item) => !relatedMoney.some((related) => related.id === item.id))],
    products: [
      ...relatedProducts.map((item) => ({
        id: item.id, name: item.productName, offeredQuantity: item.quantity, requested: item.quantity,
        received: item.status === "Entregado" ? item.quantity : 0, receivedQuantity: item.status === "Entregado" ? item.quantity : undefined,
        donor: item.donorName, campaign: item.destination?.startsWith("need:") ? item.destinationName : "Oferta directa",
        date: item.createdAt, location: `${item.district}, ${item.province}, ${item.department}`, modality: item.modality,
        status: item.status === "Entregado" ? "Recibido" : item.status, image: "",
      })),
      ...(ngoProductsByOrganization[user.id] || []).filter((item) => !relatedProducts.some((related) => related.id === item.id)),
    ],
  }
  const activeView = views.some((view) => view.id === searchParams.get("vista")) ? searchParams.get("vista") : "resumen"
  const canPublish = user.verificationStatus === "Verificada"

  const changeView = (view) => {
    setSearchParams(view === "resumen" ? {} : { vista: view })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const closeSession = () => {
    logout()
    navigate("/")
  }

  return (
    <div className="ngo-dashboard">
      <aside className="ngo-sidebar">
        <Link className="ngo-sidebar__brand" to="/"><Brand /></Link>
        <div className="ngo-sidebar__organization">{user.logo ? <img alt="" src={user.logo} /> : <span>{user.name.slice(0, 2).toUpperCase()}</span>}<div><small>Organización activa</small><strong>{user.name}</strong></div></div>
        <nav aria-label="Panel de la ONG">{views.map((view) => <button className={activeView === view.id ? "active" : ""} key={view.id} onClick={() => changeView(view.id)} type="button"><NgoIcon name={view.icon} />{view.label}</button>)}</nav>
        <button className="ngo-sidebar__logout" onClick={closeSession} type="button"><NgoIcon name="exit" />Cerrar sesión</button>
      </aside>
      <main className="ngo-dashboard__main">
        <header className="ngo-topbar"><div><span>Panel privado de organización</span><strong>Hola, {user.name}</strong></div><div><Button onClick={() => changeView("perfil")} variant="ghost">Perfil de la ONG</Button><button onClick={closeSession} type="button">Cerrar sesión</button></div></header>
        <div className="ngo-mobile-nav"><select aria-label="Sección del panel" onChange={(event) => changeView(event.target.value)} value={activeView}>{views.map((view) => <option key={view.id} value={view.id}>{view.label}</option>)}</select><button aria-label="Cerrar sesión" onClick={closeSession} type="button"><NgoIcon name="exit" /></button></div>
        <div className="ngo-dashboard__content">
          <VerificationNotice status={user.verificationStatus} />
          {activeView === "resumen" && <SummaryView data={data} />}
          {activeView === "campanas" && <NgoCampaignManagement campaigns={data.campaigns} canPublish={canPublish} onClose={(campaignId) => closeNgoCampaign(user.id, campaignId)} onSave={(campaign) => saveNgoCampaign(user.id, campaign)} organization={user} />}
          {activeView === "donaciones" && <NgoDonationsReceived moneyDonations={data.moneyDonations} onUpdateProduct={(productId, changes) => updateNgoReceivedProduct(user.id, productId, changes)} products={data.products} />}
          {activeView === "productos" && <NgoDonationsReceived initialTab="products" moneyDonations={data.moneyDonations} onUpdateProduct={(productId, changes) => updateNgoReceivedProduct(user.id, productId, changes)} products={data.products} />}
          {activeView === "perfil" && <NgoProfileView onSave={updateNgoProfile} user={user} />}
        </div>
      </main>
      {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
    </div>
  )
}
