import CheckoutHistory from "../components/CheckoutHistory"
import { useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import Brand from "../components/Brand"
import { Badge, Button, Card, Field, Select } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import { formatPEN } from "../utils/currency"
import "../donor-dashboard.css"

const views = [
  { id: "resumen", label: "Resumen", icon: "grid" },
  { id: "dinero", label: "Donaciones monetarias", icon: "money" },
  { id: "productos", label: "Productos ofrecidos", icon: "box" },
  { id: "favoritos", label: "Campañas favoritas", icon: "heart" },
  { id: "perfil", label: "Mi perfil", icon: "user" },
]

const moneyStatusTone = { Confirmada: "success", "En revisión": "accent" }
const productStatusTone = {
  "Pendiente de coordinación": "accent",
  "En coordinación": "accent",
  Entregado: "success",
  Cancelado: "neutral",
}

function DashboardIcon({ name }) {
  const paths = {
    grid: <><rect height="7" rx="1" width="7" x="3" y="3" /><rect height="7" rx="1" width="7" x="14" y="3" /><rect height="7" rx="1" width="7" x="3" y="14" /><rect height="7" rx="1" width="7" x="14" y="14" /></>,
    money: <><rect height="14" rx="2" width="20" x="2" y="5" /><path d="M16 9h2M6 15H4m8-6a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" /></>,
    box: <path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7m-9 4v10" />,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    exit: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M14 3h7v18h-7" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  }
  return <svg aria-hidden="true" className="donor-icon" fill="none" viewBox="0 0 24 24">{paths[name]}</svg>
}

function EmptyState({ title, children, action }) {
  return (
    <div className="donor-empty">
      <span aria-hidden="true">○</span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

function SummaryCard({ label, value, detail, icon }) {
  return (
    <Card className="donor-stat">
      <span><DashboardIcon name={icon} /></span>
      <small>{label}</small>
      <strong>{value}</strong>
      <p>{detail}</p>
    </Card>
  )
}

const moneyColumns = [
  { key: "organization", label: "ONG destinataria", render: (donation) => donation.organization },
  { key: "amount", label: "Monto", render: (donation) => <strong className="money-amount">{formatPEN(donation.amount)}</strong> },
  { key: "date", label: "Fecha", render: (donation) => donation.date },
  { key: "status", label: "Estado", render: (donation) => <Badge tone={moneyStatusTone[donation.status]}>{donation.status}</Badge> },
]

function DonationCampaignLink({ donation }) {
  return (
    <Link className="money-history-campaign" to={`/campanas/${donation.campaignId}`}>
      <strong>{donation.campaign}</strong>
      <small>{donation.id}</small>
    </Link>
  )
}

function MoneyDonationsView({ donations }) {
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const filtered = donations.filter((donation) => {
    const term = search.trim().toLocaleLowerCase("es")
    return (
      (!term || `${donation.campaign} ${donation.organization}`.toLocaleLowerCase("es").includes(term)) &&
      (!status || donation.status === status)
    )
  })

  return (
    <section className="donor-view">
      <div className="donor-view__heading"><div><span className="eyebrow">Historial de aportes</span><h2>Mis donaciones monetarias</h2><p>Los registros no acreditan cobros.</p></div></div>
      <div className="donor-filters">
        <div className="donor-search"><DashboardIcon name="search" /><Field aria-label="Buscar por campaña u ONG" name="search" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar campaña u ONG" type="search" value={search} /></div>
        <Select aria-label="Filtrar por estado" label="Estado" onChange={(event) => setStatus(event.target.value)} value={status}>
          <option value="">Todos los estados</option>
          <option>Confirmada</option>
          <option>En revisión</option>
        </Select>
      </div>
      {filtered.length ? (
        <div className="money-table-wrap">
          <table aria-label="Historial de aportes monetarios" className="money-table">
            <thead>
              <tr>
                <th scope="col">Campaña</th>
                {moneyColumns.map(({ key, label }) => <th key={key} scope="col">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map((donation) => (
                <tr key={donation.id}>
                  <td><DonationCampaignLink donation={donation} /></td>
                  {moneyColumns.map(({ key, render }) => <td className={`money-cell--${key}`} key={key}>{render(donation)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <ul aria-label="Historial de aportes monetarios" className="money-records" role="list">
            {filtered.map((donation) => (
              <li key={donation.id}>
                <DonationCampaignLink donation={donation} />
                <dl>
                  {moneyColumns.map(({ key, label, render }) => (
                    <div key={key}><dt>{label}</dt><dd>{render(donation)}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <EmptyState title="No encontramos aportes">Prueba con otra búsqueda o cambia el filtro de estado.</EmptyState>
      )}
    </section>
  )
}

function ProductDonationsView({ donations }) {
  const { productNeeds } = useAuth()
  return (
    <section className="donor-view">
      <div className="donor-view__heading donor-view__heading--actions">
        <div><span className="eyebrow">Aportes materiales</span><h2>Mis productos ofrecidos</h2><p>Los nuevos registros se incorporan aquí.</p></div>
        <Button to="/donar/productos">Ofrecer un producto</Button>
      </div>
      {donations.length ? (
        <div className="donor-products">
          {donations.map((donation, index) => {
            const image = productNeeds[index % productNeeds.length]
            return (
              <Card className="donor-product" key={donation.id}>
                <img alt="" src={image?.image} />
                <div className="donor-product__body">
                  <div><span>{donation.createdAt}</span><Badge tone={productStatusTone[donation.status]}>{donation.status}</Badge></div>
                  <h3>{donation.productName}</h3>
                  <dl>
                    <div><dt>Cantidad</dt><dd>{donation.quantity}</dd></div>
                    <div><dt>ONG destinataria</dt><dd>{donation.destinationName}</dd></div>
                  </dl>
                  <Button to="/mis-donaciones" variant="ghost">Ver detalles</Button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <EmptyState action={<Button to="/productos">Explorar necesidades</Button>} title="Aún no has ofrecido productos">Cuando registres un aporte material, podrás seguir su estado desde aquí.</EmptyState>
      )}
    </section>
  )
}

function FavoriteButton({ campaign, isFavorite, onToggle }) {
  return (
    <button
      aria-label={isFavorite ? `Quitar ${campaign.title} de favoritos` : `Guardar ${campaign.title} en favoritos`}
      aria-pressed={isFavorite}
      className={`favorite-button ${isFavorite ? "favorite-button--active" : ""}`}
      onClick={() => onToggle(campaign.id)}
      type="button"
    >
      <DashboardIcon name="heart" />
    </button>
  )
}

function FavoritesView({ favoriteIds, onToggle }) {
  const { campaignCatalog: base, publicNgoCampaigns } = useAuth()
  const campaignCatalog = [...base, ...publicNgoCampaigns]
  const favorites = campaignCatalog.filter((campaign) => favoriteIds.includes(campaign.id))
  return (
    <section className="donor-view">
      <div className="donor-view__heading donor-view__heading--actions">
        <div><span className="eyebrow">Tu selección</span><h2>Campañas favoritas</h2><p>Guarda iniciativas para volver a ellas fácilmente.</p></div>
        <Button to="/campanas" variant="outline">Explorar campañas</Button>
      </div>
      {favorites.length ? (
        <div className="favorite-grid">
          {favorites.map((campaign) => (
            <Card className="favorite-card" key={campaign.id}>
              <div className="favorite-card__image"><img alt={campaign.alt} src={campaign.image} /><FavoriteButton campaign={campaign} isFavorite onToggle={onToggle} /></div>
              <div className="favorite-card__body"><Badge tone="accent">{campaign.category}</Badge><h3>{campaign.title}</h3><p>{campaign.organization}</p><Button to={`/campanas/${campaign.id}`} variant="outline">Ver campaña</Button></div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState action={<Button to="/campanas">Descubrir campañas</Button>} title="No tienes campañas favoritas">Explora las iniciativas activas y guarda las que quieras seguir.</EmptyState>
      )}
      <div className="favorite-discover">
        <h3>También podría interesarte</h3>
        <div>
          {campaignCatalog.filter((campaign) => !favoriteIds.includes(campaign.id)).slice(0, 3).map((campaign) => (
            <button key={campaign.id} onClick={() => onToggle(campaign.id)} type="button"><DashboardIcon name="heart" /><span>Guardar</span><strong>{campaign.title}</strong></button>
          ))}
        </div>
      </div>
    </section>
  )
}

function ProfileView({ user, onSave }) {
  const [values, setValues] = useState({
    firstName: user.firstName || user.name.split(" ")[0] || "",
    lastName: user.lastName || user.name.split(" ").slice(1).join(" "),
    email: user.email || "",
    phone: user.phone || "",
  })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState("")

  const update = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: "" }))
    setMessage("")
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!values.firstName.trim()) nextErrors.firstName = "Indica tu nombre."
    if (!values.lastName.trim()) nextErrors.lastName = "Indica tus apellidos."
    if (!values.email.trim()) nextErrors.email = "Indica tu correo."
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = "Introduce un correo válido."
    if (values.phone && !/^[0-9+()\s-]{7,18}$/.test(values.phone)) nextErrors.phone = "Introduce un teléfono válido."
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setMessage("")
      return
    }
    if (!await onSave(values)) return
    setMessage("Tus datos se actualizaron correctamente.")
  }

  return (
    <section className="donor-view donor-profile-view">
      <div className="donor-view__heading"><div><span className="eyebrow">Datos personales</span><h2>Mi perfil</h2><p>Consulta y actualiza la información de tu cuenta.</p></div></div>
      <form className="donor-profile-form" noValidate onSubmit={submit}>
        <div className="donor-profile-form__avatar">{values.firstName.slice(0, 1)}{values.lastName.slice(0, 1)}</div>
        {message && <div aria-live="polite" className="profile-success" role="status">{message}</div>}
        <div className="auth-form__grid">
          <Field error={errors.firstName} label="Nombre *" name="firstName" onChange={update} value={values.firstName} />
          <Field error={errors.lastName} label="Apellidos *" name="lastName" onChange={update} value={values.lastName} />
          <Field error={errors.email} label="Correo electrónico *" name="email" onChange={update} type="email" value={values.email} />
          <Field error={errors.phone} hint="Opcional" label="Teléfono" name="phone" onChange={update} type="tel" value={values.phone} />
        </div>
        <div className="donor-profile-form__actions"><Button type="submit">Guardar cambios</Button></div>
        <p>Los cambios se guardan en tu cuenta.</p>
      </form>
    </section>
  )
}

function RecentActivity({ products, moneyDonations }) {
  const productActivity = products.slice(0, 3).map((donation) => ({
    id: donation.id,
    date: donation.createdAt,
    title: donation.productName,
    text: `Oferta para ${donation.destinationName}`,
    status: donation.status,
    tone: productStatusTone[donation.status],
  }))
  const moneyActivity = moneyDonations.slice(0, 3).map((donation) => ({
    id: donation.id,
    date: donation.date,
    title: donation.campaign,
    text: `Aporte de ${formatPEN(donation.amount)}`,
    status: donation.status,
    tone: moneyStatusTone[donation.status],
  }))
  const activity = [...productActivity, ...moneyActivity]
  return (
    <section aria-labelledby="recent-activity-title" className="recent-activity">
      <div className="donor-section-title"><div><span className="eyebrow">Últimos movimientos</span><h2 id="recent-activity-title">Actividad reciente</h2></div></div>
      {activity.length ? (
        <ol className="activity-list m-0 list-none divide-y divide-(--border) rounded-[20px] border border-(--border) bg-(--white) p-0" role="list">
          {activity.map((item, index) => (
            <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 px-4 py-5 min-[640px]:grid-cols-[auto_minmax(0,1fr)_fit-content(40%)] min-[640px]:items-center min-[640px]:px-6" key={item.id}>
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-(--sand) text-sm font-semibold tabular-nums text-(--brown)">{index + 1}</span>
              <div className="min-w-0 wrap-anywhere">
                <p className="m-0 text-sm leading-snug text-[#6B5550]">{item.date}</p>
                <h3 className="mt-1 mb-0 font-(family-name:--serif) text-xl leading-tight font-medium text-(--brown) min-[640px]:text-[22px]">{item.title}</h3>
                <p className="mt-1 mb-0 text-base leading-snug text-[#6B5550]">{item.text}</p>
              </div>
              <Badge tone={item.tone}>{item.status}</Badge>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState title="Todavía no hay actividad">Tus aportes y cambios de estado aparecerán aquí.</EmptyState>
      )}
    </section>
  )
}

function Overview({ favoriteIds, moneyDonations, products, onToggle }) {
  const { campaignCatalog: base, publicNgoCampaigns } = useAuth()
  const campaignCatalog = [...base, ...publicNgoCampaigns]
  const total = moneyDonations.reduce((sum, donation) => sum + donation.amount, 0)
  const supportedCampaigns = new Set(moneyDonations.map((donation) => donation.campaignId)).size
  const firstFavorite = campaignCatalog.find((campaign) => favoriteIds.includes(campaign.id))

  return (
    <>
      <section className="donor-view">
        <div className="donor-view__heading"><div><span className="eyebrow">Resumen de tu cuenta</span><h2>Tu impacto en un vistazo</h2><p>Los importes corresponden a los registros de tu cuenta, no a cobros.</p></div></div>
        <div className="donor-stats">
          <SummaryCard detail="Importe registrado" icon="money" label="Dinero donado" value={formatPEN(total)} />
          <SummaryCard detail="Aportes registrados" icon="grid" label="Donaciones monetarias" value={moneyDonations.length} />
          <SummaryCard detail="Registros" icon="box" label="Productos ofrecidos" value={products.length} />
          <SummaryCard detail="Iniciativas diferentes" icon="heart" label="Campañas apoyadas" value={supportedCampaigns} />
        </div>
      </section>
      <RecentActivity moneyDonations={moneyDonations} products={products} />
      {firstFavorite && (
        <section className="favorite-highlight">
          <img alt={firstFavorite.alt} src={firstFavorite.image} />
          <div><Badge tone="accent">Favorita destacada</Badge><h2>{firstFavorite.title}</h2><p>{firstFavorite.description}</p><div><Button to={`/campanas/${firstFavorite.id}`}>Ver campaña</Button><FavoriteButton campaign={firstFavorite} isFavorite onToggle={onToggle} /></div></div>
        </section>
      )}
    </>
  )
}

export default function DonorDashboard() {
  const { user, logout, productDonations, moneyDonations, favoriteCampaignIds, toggleFavoriteCampaign, updateProfile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const requestedView = searchParams.get("vista") || "resumen"
  const activeView = views.some((view) => view.id === requestedView) ? requestedView : "resumen"

  if (!user) return <Navigate replace to="/iniciar-sesion" />
  if (user.role !== "donor") return <Navigate replace to="/panel" />

  const changeView = (view) => {
    setSearchParams(view === "resumen" ? {} : { vista: view })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const closeSession = () => {
    logout()
    navigate("/")
  }

  return (
    <div className="donor-dashboard">
      <aside className="donor-sidebar">
        <Link aria-label="Alma Colectiva, inicio" className="donor-sidebar__brand" to="/"><Brand /></Link>
        <nav aria-label="Panel del donante">
          {views.map((view) => (
            <button className={activeView === view.id ? "active" : ""} key={view.id} onClick={() => changeView(view.id)} type="button"><DashboardIcon name={view.icon} />{view.label}</button>
          ))}
        </nav>
        <div className="donor-sidebar__explore">
          <span>¿Quieres seguir ayudando?</span>
          <Link to="/campanas">Explorar campañas</Link>
          <Link to="/productos">Donar productos</Link>
        </div>
        <button className="donor-sidebar__logout" onClick={closeSession} type="button"><DashboardIcon name="exit" />Cerrar sesión</button>
      </aside>
      <main className="donor-dashboard__main">
        <header className="donor-topbar">
          <div><span>Panel privado del donante</span><strong>Hola, {user.firstName || user.name.split(" ")[0]}</strong></div>
          <div className="donor-topbar__actions">
            <Button onClick={() => changeView("perfil")} variant="ghost">Mi perfil</Button>
            <button aria-label="Abrir perfil" onClick={() => changeView("perfil")} type="button">{user.name.slice(0, 2).toUpperCase()}</button>
          </div>
        </header>
        <div className="donor-mobile-nav">
          <label htmlFor="donor-view">Sección del panel</label>
          <select id="donor-view" onChange={(event) => changeView(event.target.value)} value={activeView}>
            {views.map((view) => <option key={view.id} value={view.id}>{view.label}</option>)}
          </select>
          <button onClick={closeSession} type="button"><DashboardIcon name="exit" /><span>Cerrar sesión</span></button>
        </div>
        <div className="donor-dashboard__content">
          {activeView === "resumen" && <Overview favoriteIds={favoriteCampaignIds} moneyDonations={moneyDonations} onToggle={toggleFavoriteCampaign} products={productDonations} />}
          {activeView === "dinero" && <CheckoutHistory />}
          {activeView === "dinero" && <MoneyDonationsView donations={moneyDonations} />}
          {activeView === "productos" && <ProductDonationsView donations={productDonations} />}
          {activeView === "favoritos" && <FavoritesView favoriteIds={favoriteCampaignIds} onToggle={toggleFavoriteCampaign} />}
          {activeView === "perfil" && <ProfileView onSave={updateProfile} user={user} />}
        </div>
      </main>
    </div>
  )
}
