import CheckoutHistory from "../components/CheckoutHistory"
import { useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import Brand from "../components/Brand"
import { Badge, Button, Card } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import { formatPEN } from "../utils/currency"
import { AdminHistoryView, CampaignsManagement, ModerationManagement, OrganizationsManagement, UsersManagement } from "./AdminManagement"
import "../admin-dashboard.css"

const views = [
  { id: "resumen", label: "Resumen", icon: "grid" },
  { id: "organizaciones", label: "Organizaciones", icon: "organization" },
  { id: "usuarios", label: "Usuarios", icon: "users" },
  { id: "campanas", label: "Campañas", icon: "campaign" },
  { id: "donaciones", label: "Donaciones", icon: "money" },
  { id: "verificaciones", label: "Verificaciones", icon: "check" },
  { id: "moderacion", label: "Moderación", icon: "check" },
  { id: "historial", label: "Historial", icon: "campaign" },
]

const activityTone = { Pendiente: "accent", Revisión: "accent", Completado: "success", Confirmada: "success" }

function AdminIcon({ name }) {
  const paths = {
    grid: <><rect height="7" rx="1" width="7" x="3" y="3" /><rect height="7" rx="1" width="7" x="14" y="3" /><rect height="7" rx="1" width="7" x="3" y="14" /><rect height="7" rx="1" width="7" x="14" y="14" /></>,
    organization: <><path d="M4 21V5l8-3 8 3v16" /><path d="M8 8h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2M2 21h20" /></>,
    users: <><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0m1-16a4 4 0 0 1 0 7m1 3a6 6 0 0 1 4 6" /></>,
    campaign: <><path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16" /><path d="M8 7h8M8 11h8M8 15h5" /></>,
    money: <><rect height="14" rx="2" width="20" x="2" y="5" /><path d="M16 9h2M6 15H4m8-6a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" /></>,
    check: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-5" /></>,
    exit: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M14 3h7v18h-7" /></>,
  }
  return <svg aria-hidden="true" className="admin-icon" fill="none" viewBox="0 0 24 24">{paths[name]}</svg>
}

function AdminSummary({ groups }) {
  return (
    <section aria-labelledby="admin-summary-title" className="admin-summary">
      <div className="admin-section-heading">
        <div>
          <span className="eyebrow">Indicadores generales</span>
          <h2 id="admin-summary-title">Resumen de la plataforma</h2>
          <p>Consulta los registros disponibles.</p>
        </div>
      </div>
      <div className="admin-summary__groups">
        {groups.map(({ title, icon, metrics }) => (
          <section className="admin-summary__group" key={title}>
            <h3 className="m-0 flex items-center gap-2.5 text-base leading-snug font-semibold">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--sand) text-(--text-accent)"><AdminIcon name={icon} /></span>
              {title}
            </h3>
            <dl className="m-0 mt-3 divide-y divide-(--border)">
              {metrics.map(({ label, value, detail, pending }) => (
                <div className="admin-summary__metric" key={label}>
                  <dt className="min-w-0 text-sm leading-snug font-semibold wrap-anywhere">
                    {label}
                    {detail && <span className="mt-0.5 block font-normal text-(--text-secondary)">{detail}</span>}
                  </dt>
                  <dd className={`admin-summary__value${pending && value > 0 ? " admin-summary__value--pending" : ""}`}>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </section>
  )
}

function GlobalCharts({ campaigns }) {
  const { monthlyEvolution, productDistribution: distribution } = useAuth()
  const max = Math.max(1, ...monthlyEvolution.map((item) => item.amount))
  const categories = Object.entries(campaigns.reduce((result, campaign) => ({ ...result, [campaign.category]: (result[campaign.category] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maxCategory = Math.max(...categories.map(([, value]) => value), 1)
  const maxProducts = Math.max(1, ...distribution.map((item) => item.value))

  return (
    <section className="admin-charts">
      <Card className="admin-chart admin-chart--evolution">
        <div><span className="eyebrow">Resumen de registros</span><h3>Evolución monetaria</h3></div>
        <div className="admin-line-chart">
          <svg aria-label="Evolución de aportes monetarios" preserveAspectRatio="none" role="img" viewBox="0 0 600 190">
            <polyline fill="none" points={monthlyEvolution.map((item, index) => `${index * 120},${180 - (item.amount / max) * 160}`).join(" ")} />
            {monthlyEvolution.map((item, index) => <circle cx={index * 120} cy={180 - (item.amount / max) * 160} key={item.month} r="5" />)}
          </svg>
          <div>{monthlyEvolution.map((item) => <span key={item.month}><strong>{formatPEN(item.amount)}</strong><small>{item.month}</small></span>)}</div>
        </div>
      </Card>
      <Card className="admin-chart">
        <div><span className="eyebrow">Catálogo global</span><h3>Campañas por categoría</h3></div>
        <div className="admin-horizontal-bars">{categories.map(([category, value]) => <div key={category}><span>{category}</span><div><i style={{ width: `${(value / maxCategory) * 100}%` }} /></div><strong>{value}</strong></div>)}</div>
      </Card>
      <Card className="admin-chart">
        <div><span className="eyebrow">Aportes materiales</span><h3>Distribución de productos</h3></div>
        <div className="admin-horizontal-bars admin-horizontal-bars--products">{distribution.map((item) => <div key={item.label}><span>{item.label}</span><div><i style={{ width: `${(item.value / maxProducts) * 100}%` }} /></div><strong>{item.value}</strong></div>)}</div>
      </Card>
    </section>
  )
}

function AdminAlerts({ organizations, pendingCampaigns, onNavigate }) {
  const { moneyDonations } = useAuth()
  const pendingOrganizations = organizations.filter((item) => item.status === "Pendiente de verificación")
  const alerts = [
    { id: "organizations", count: pendingOrganizations.length, title: "ONG por verificar", text: "Solicitudes institucionales pendientes de revisión.", view: "verificaciones", priority: "Alta" },
    { id: "campaigns", count: pendingCampaigns.length, title: "Campañas por revisar", text: "Contenido enviado por organizaciones verificadas.", view: "campanas", priority: "Media" },
    { id: "donations", count: moneyDonations.filter(row => row.status === "En revisión").length, title: "Aportes en revisión", text: "Registros pendientes de clasificación.", view: "donaciones", priority: "Baja" },
  ]
  return (
    <section className="admin-alerts">
      <div className="admin-section-heading"><div><span className="eyebrow">Atención requerida</span><h2>Alertas administrativas</h2></div></div>
      <div>{alerts.map((alert) => <Card className="admin-alert-card" key={alert.id}><span>{alert.count}</span><div><Badge tone={alert.priority === "Alta" ? "accent" : "neutral"}>Prioridad {alert.priority.toLowerCase()}</Badge><h3>{alert.title}</h3><p>{alert.text}</p></div><Button onClick={() => onNavigate(alert.view)} variant="outline">Revisar</Button></Card>)}</div>
    </section>
  )
}

function RecentActivity() {
  const { adminHistory } = useAuth()
  return (
    <section className="admin-activity">
      <div className="admin-section-heading"><div><span className="eyebrow">Plataforma</span><h2>Actividad reciente</h2></div></div>
      <div>{adminHistory.slice(0, 5).map((item) => <article key={item.id}><span>{(item.action || "A").slice(0, 1)}</span><div><small>{item.date} · {item.action}</small><h3>{item.target}</h3></div><Badge tone={activityTone[item.status]}>{item.actor}</Badge></article>)}</div>
    </section>
  )
}

const donationTone = {
  Confirmada: "success",
  Entregado: "success",
  "En revisión": "accent",
  "Pendiente de coordinación": "accent",
  "En coordinación": "accent",
}

function DonationRegister({ id, title, total, description, empty, records }) {
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-2xl border border-(--border) bg-(--white)">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-t-2xl border-b border-(--border) bg-(--sand) px-4 py-4 sm:px-5">
        <div>
          <h3 className="m-0 font-(family-name:--serif) text-xl leading-tight font-semibold" id={id}>{title}</h3>
          <p className="mt-1 mb-0 text-sm text-(--text-secondary)">{description}</p>
        </div>
        <p className="m-0 font-(family-name:--serif) text-[1.375rem] leading-tight font-semibold tabular-nums lining-nums">{total}</p>
      </header>
      {records.length ? (
        <ul className="m-0 list-none divide-y divide-(--border) p-0" role="list">
          {records.map(({ code, name, destination, date, value, status }) => (
            <li className="grid min-w-0 gap-x-6 gap-y-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,240px)] sm:items-center sm:px-5" key={code}>
              <div className="min-w-0 wrap-anywhere">
                <h4 className="m-0 text-base leading-snug font-semibold">{name}</h4>
                <p className="mt-0.5 mb-0 text-sm text-(--text-secondary)">{destination || "Destino sin indicar"}</p>
                <p className="mt-0.5 mb-0 text-sm text-(--text-secondary)">{date} · {code}</p>
              </div>
              <div className="admin-donation-record__status flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 sm:justify-end">
                <strong className="text-base font-semibold tabular-nums">{value}</strong>
                <Badge tone={donationTone[status]}>{status || "Sin estado"}</Badge>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="m-0 px-4 py-5 text-sm text-(--text-secondary) sm:px-5">{empty}</p>}
    </section>
  )
}

function DonationsAdminView({ moneyDonations, products }) {
  const total = moneyDonations.reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const productUnits = products.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  const unitLabel = (quantity) => `${quantity} ${Number(quantity) === 1 ? "unidad" : "unidades"}`
  return (
    <section aria-labelledby="admin-donations-title">
      <div className="admin-section-heading"><div><span className="eyebrow">Vista global</span><h2 id="admin-donations-title">Donaciones</h2><p>Consulta los aportes y las ofertas de productos registrados.</p></div></div>
      <div className="grid gap-5">
        <DonationRegister
          description={`${moneyDonations.length} ${moneyDonations.length === 1 ? "aporte registrado" : "aportes registrados"} · Sin cobros`}
          empty="Todavía no hay aportes monetarios registrados."
          id="admin-money-register"
          records={moneyDonations.map((item) => ({
            code: item.id, name: item.campaign, destination: item.organization, date: item.date,
            value: formatPEN(item.amount), status: item.status,
          }))}
          title="Aportes monetarios"
          total={formatPEN(total)}
        />
        <DonationRegister
          description={`${products.length} ${products.length === 1 ? "oferta registrada" : "ofertas registradas"}`}
          empty="Todavía no hay ofertas de productos registradas."
          id="admin-product-register"
          records={products.map((item) => ({
            code: item.id, name: item.productName, destination: item.destinationName, date: item.createdAt,
            value: unitLabel(item.quantity), status: item.status,
          }))}
          title="Ofertas de productos"
          total={unitLabel(productUnits)}
        />
      </div>
    </section>
  )
}

export default function AdminDashboard() {
  const {
    user, logout, campaignCatalog, ngoCampaignsByOrganization, moneyDonations, productDonations,
    adminOrganizations, adminUsers, adminReports, adminHistory,
    reviewOrganization, reviewCampaign, updateAdminUserStatus, updateModerationReport,
  } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  if (!user) return <Navigate replace to="/iniciar-sesion" />
  if (user.role !== "admin") return <Navigate replace to="/panel" />

  const campaigns = Object.values(ngoCampaignsByOrganization).flat()
  const registeredOrganizations = adminOrganizations
  const activeView = views.some((item) => item.id === searchParams.get("vista")) ? searchParams.get("vista") : "resumen"
  const publishedCampaigns = campaignCatalog.filter((item) => item.status !== "Finalizada").length + campaigns.filter((item) => item.status === "Publicada").length
  const pendingCampaigns = campaigns.filter((item) => item.status === "Pendiente de revisión")
  const totalRaised = campaignCatalog.reduce((sum, item) => sum + Number(item.raised || 0), 0) + campaigns.reduce((sum, item) => sum + Number(item.raised || 0), 0)
  const productsDonated = productDonations.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  const summaryGroups = [
    { title: "Organizaciones y usuarios", icon: "organization", metrics: [
      { label: "ONG registradas", value: registeredOrganizations.length },
      { label: "ONG pendientes", value: registeredOrganizations.filter((item) => item.status === "Pendiente de verificación").length, pending: true },
      { label: "Usuarios registrados", value: adminUsers.length },
    ] },
    { title: "Campañas", icon: "campaign", metrics: [
      { label: "Campañas publicadas", value: publishedCampaigns },
      { label: "Campañas pendientes", value: pendingCampaigns.length, pending: true },
    ] },
    { title: "Aportes", icon: "money", metrics: [
      { label: "Total monetario", value: formatPEN(totalRaised) },
      { label: "Productos donados", detail: "Unidades ofrecidas", value: productsDonated },
    ] },
  ]

  const changeView = (view) => {
    setSearchParams(view === "resumen" ? {} : { vista: view })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const closeSession = () => {
    logout()
    navigate("/")
  }

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <Link className="admin-sidebar__brand" to="/"><Brand /></Link>
        <div className="admin-sidebar__profile"><span>AD</span><div><small>Administrador general</small><strong>{user.name}</strong></div></div>
        <nav aria-label="Panel de administración">{views.map((view) => <button className={activeView === view.id ? "active" : ""} key={view.id} onClick={() => changeView(view.id)} type="button"><AdminIcon name={view.icon} />{view.label}</button>)}</nav>
        <button className="admin-sidebar__logout" onClick={closeSession} type="button"><AdminIcon name="exit" />Cerrar sesión</button>
      </aside>
      <main className="admin-dashboard__main">
        <header className="admin-topbar"><div><span>Administración general</span><strong>Vista global de Alma Colectiva</strong></div><div><Badge>Sesión actual</Badge><button onClick={closeSession} type="button">Cerrar sesión</button></div></header>
        <div className="admin-mobile-nav"><select aria-label="Sección administrativa" onChange={(event) => changeView(event.target.value)} value={activeView}>{views.map((view) => <option key={view.id} value={view.id}>{view.label}</option>)}</select><button aria-label="Cerrar sesión" onClick={closeSession} type="button"><AdminIcon name="exit" /></button></div>
        <div className="admin-dashboard__content">
          {activeView === "resumen" && <>
            <AdminSummary groups={summaryGroups} />
            <GlobalCharts campaigns={[...campaignCatalog, ...campaigns]} />
            <div className="admin-overview-grid"><RecentActivity /><AdminAlerts onNavigate={changeView} organizations={registeredOrganizations} pendingCampaigns={pendingCampaigns} /></div>
          </>}
          {activeView === "organizaciones" && <OrganizationsManagement onReview={reviewOrganization} organizations={registeredOrganizations} />}
          {activeView === "usuarios" && <UsersManagement currentUser={user} onUpdateStatus={updateAdminUserStatus} users={adminUsers} />}
          {activeView === "campanas" && <CampaignsManagement campaigns={campaigns} onReview={reviewCampaign} organizations={registeredOrganizations} />}
          {activeView === "donaciones" && <CheckoutHistory />}
          {activeView === "donaciones" && <DonationsAdminView moneyDonations={moneyDonations} products={productDonations} />}
          {activeView === "verificaciones" && <div className="verification-management-stack"><OrganizationsManagement onReview={reviewOrganization} organizations={registeredOrganizations.filter((item) => item.status === "Pendiente de verificación")} /><CampaignsManagement campaigns={campaigns.filter((item) => item.status === "Pendiente de revisión")} onReview={reviewCampaign} organizations={registeredOrganizations} /></div>}
          {activeView === "moderacion" && <ModerationManagement onUpdate={updateModerationReport} reports={adminReports} />}
          {activeView === "historial" && <AdminHistoryView history={adminHistory} />}
        </div>
      </main>
    </div>
  )
}
