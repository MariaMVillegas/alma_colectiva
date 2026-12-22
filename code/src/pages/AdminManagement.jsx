import { useEffect, useId, useRef, useState } from "react"
import { Badge, Button, Card, Field, Select, Textarea } from "../components/ui"
import { formatPEN } from "../utils/currency"

const tones = {
  Verificada: "success",
  "Pendiente de verificación": "accent",
  Rechazada: "neutral",
  Publicada: "success",
  "Pendiente de revisión": "accent",
  Borrador: "neutral",
  Suspendida: "accent",
  Cerrada: "neutral",
  Activo: "success",
  Inactivo: "neutral",
  Pendiente: "accent",
  "En revisión": "accent",
  Resuelto: "success",
  Desestimado: "neutral",
}

function ManagementEmpty({ title, children }) {
  return <div className="management-empty"><span aria-hidden="true">○</span><h3>{title}</h3><p>{children}</p></div>
}

function ManagementRegister({ label, actionLabel, records, onSelect }) {
  return (
    <ul aria-label={label} className="m-0 list-none divide-y divide-(--border) rounded-2xl border border-(--border) bg-(--white) p-0" role="list">
      {records.map(({ item, title, context, details }) => (
        <li className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3.5 sm:px-5" key={item.id}>
          <div className="min-w-0 grow basis-72">
            <h3 className="m-0 font-(family-name:--serif) text-lg leading-snug font-semibold wrap-anywhere">{title}</h3>
            <p className="mt-0.5 mb-0 text-sm text-(--text-secondary) wrap-anywhere">{context}</p>
            <ul className="m-0 mt-1 flex list-none flex-wrap gap-x-4 gap-y-0.5 p-0 text-sm text-(--text-secondary)" role="list">
              {details.map(({ label, value }) => <li className="max-w-full wrap-anywhere" key={label}><span className="sr-only">{label}: </span>{value}</li>)}
            </ul>
          </div>
          <div className="management-register__actions flex max-w-full flex-wrap items-center gap-x-3 gap-y-2">
            <Badge tone={tones[item.status]}>{item.status}</Badge>
            <Button aria-label={`${actionLabel}: ${title}`} onClick={() => onSelect(item)} variant="outline">{actionLabel}</Button>
          </div>
        </li>
      ))}
    </ul>
  )
}

function DetailDialog({ children, onClose, title }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog aria-labelledby={titleId} className="admin-management-dialog" onCancel={(event) => { event.preventDefault(); onClose() }} ref={dialogRef}>
      <div className="admin-management-dialog__head"><h2 id={titleId}>{title}</h2><button aria-label="Cerrar diálogo" onClick={onClose} type="button">×</button></div>
      {children}
    </dialog>
  )
}

function ConfirmationDialog({ action, onCancel, onConfirm }) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const confirm = () => {
    if (!reason.trim()) {
      setError("Registra un motivo para completar esta acción.")
      return
    }
    onConfirm(reason.trim())
  }
  return (
    <DetailDialog onClose={onCancel} title="Confirmar acción administrativa">
      <div className="admin-confirmation">
        <Badge tone="accent">Gestión administrativa</Badge>
        <h3>{action.label}</h3>
        <p>Elemento afectado: <strong>{action.target}</strong>. El cambio se guardará en la base de datos.</p>
        <Textarea error={error} label="Motivo de la decisión *" onChange={(event) => { setReason(event.target.value); setError("") }} placeholder="Describe brevemente el criterio utilizado." value={reason} />
        <div><Button onClick={confirm}>{action.confirmLabel || "Confirmar"}</Button><Button onClick={onCancel} variant="ghost">Cancelar</Button></div>
      </div>
    </DetailDialog>
  )
}

export function OrganizationsManagement({ organizations, onReview }) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("")
  const [status, setStatus] = useState("")
  const [selected, setSelected] = useState(null)
  const [action, setAction] = useState(null)
  const categories = [...new Set(organizations.map((item) => item.category))]
  const filtered = organizations.filter((item) => {
    const term = search.trim().toLocaleLowerCase("es")
    return (!term || `${item.name} ${item.email} ${item.location}`.toLocaleLowerCase("es").includes(term)) && (!category || item.category === category) && (!status || item.status === status)
  })

  const requestAction = (organization, nextStatus) => {
    setSelected(null)
    setAction({
      organization,
      status: nextStatus,
      target: organization.name,
      label: nextStatus === "Verificada" ? "Aprobar solicitud de ONG" : "Rechazar solicitud de ONG",
      confirmLabel: nextStatus === "Verificada" ? "Aprobar organización" : "Rechazar solicitud",
    })
  }

  return (
    <section>
      <div className="admin-section-heading"><div><span className="eyebrow">Gestión institucional</span><h2>Organizaciones</h2><p>Consulta la información presentada y revisa solicitudes pendientes.</p></div></div>
      <div className="management-filters"><Field label="Buscar" onChange={(event) => setSearch(event.target.value)} placeholder="Nombre, correo o ubicación" type="search" value={search} /><Select label="Categoría" onChange={(event) => setCategory(event.target.value)} value={category}><option value="">Todas</option>{categories.map((item) => <option key={item}>{item}</option>)}</Select><Select label="Estado" onChange={(event) => setStatus(event.target.value)} value={status}><option value="">Todos</option><option>Verificada</option><option>Pendiente de verificación</option><option>Rechazada</option></Select></div>
      {filtered.length ? (
        <ManagementRegister
          actionLabel="Ver detalles"
          label="Organizaciones"
          onSelect={setSelected}
          records={filtered.map((item) => ({
            item,
            title: item.name,
            context: [item.category, item.location].filter(Boolean).join(" · "),
            details: [{ label: "Correo institucional", value: item.email }, { label: "Fecha de registro", value: `Registro: ${item.registeredAt}` }],
          }))}
        />
      ) : <ManagementEmpty title="Sin organizaciones">No encontramos solicitudes con estos filtros.</ManagementEmpty>}
      {selected && <DetailDialog onClose={() => setSelected(null)} title={selected.name}><div className="organization-detail"><div><span>{selected.name.slice(0, 2).toUpperCase()}</span><div><Badge tone={tones[selected.status]}>{selected.status}</Badge><p>{selected.description}</p></div></div><dl><div><dt>Categoría</dt><dd>{selected.category}</dd></div><div><dt>Ubicación</dt><dd>{selected.location}</dd></div><div><dt>Correo institucional</dt><dd>{selected.email}</dd></div><div><dt>Teléfono</dt><dd>{selected.phone}</dd></div><div><dt>Representante</dt><dd>{selected.representative}</dd></div><div><dt>Fecha de registro</dt><dd>{selected.registeredAt}</dd></div>{selected.reviewReason && <div><dt>Último motivo registrado</dt><dd>{selected.reviewReason}</dd></div>}</dl>{selected.status === "Pendiente de verificación" && <div className="admin-detail-actions"><Button onClick={() => requestAction(selected, "Verificada")}>Aprobar ONG</Button><Button onClick={() => requestAction(selected, "Rechazada")} variant="outline">Rechazar solicitud</Button></div>}</div></DetailDialog>}
      {action && <ConfirmationDialog action={action} onCancel={() => setAction(null)} onConfirm={async (reason) => { if (!await onReview(action.organization.id, action.status, reason)) return; setAction(null) }} />}
    </section>
  )
}

export function CampaignsManagement({ campaigns, organizations, onReview }) {
  const [search, setSearch] = useState("")
  const [organization, setOrganization] = useState("")
  const [status, setStatus] = useState("")
  const [selected, setSelected] = useState(null)
  const [action, setAction] = useState(null)
  const organizationNames = [...new Set(campaigns.map((item) => item.organization))]
  const filtered = campaigns.filter((item) => {
    const term = search.trim().toLocaleLowerCase("es")
    return (!term || `${item.title} ${item.organization}`.toLocaleLowerCase("es").includes(term)) && (!organization || item.organization === organization) && (!status || item.status === status)
  })
  const isOrganizationVerified = (campaign) => organizations.some((item) => item.name === campaign.organization && item.status === "Verificada")

  const requestAction = (campaign, nextStatus) => {
    if (nextStatus === "Publicada" && !isOrganizationVerified(campaign)) return
    setSelected(null)
    const labels = {
      Publicada: "Aprobar y publicar campaña",
      Rechazada: "Rechazar campaña",
      Suspendida: "Suspender campaña publicada",
      Cerrada: "Cerrar campaña",
    }
    setAction({ campaign, status: nextStatus, target: campaign.title, label: labels[nextStatus], confirmLabel: labels[nextStatus] })
  }

  return (
    <section>
      <div className="admin-section-heading"><div><span className="eyebrow">Moderación de campañas</span><h2>Campañas</h2><p>Revisa contenido de todas las organizaciones y controla su publicación.</p></div></div>
      <div className="management-filters"><Field label="Buscar" onChange={(event) => setSearch(event.target.value)} placeholder="Campaña u organización" type="search" value={search} /><Select label="Organización" onChange={(event) => setOrganization(event.target.value)} value={organization}><option value="">Todas</option>{organizationNames.map((item) => <option key={item}>{item}</option>)}</Select><Select label="Estado" onChange={(event) => setStatus(event.target.value)} value={status}><option value="">Todos</option>{["Borrador", "Pendiente de revisión", "Publicada", "Rechazada", "Suspendida", "Cerrada"].map((item) => <option key={item}>{item}</option>)}</Select></div>
      {filtered.length ? (
        <ManagementRegister
          actionLabel="Revisar"
          label="Campañas"
          onSelect={setSelected}
          records={filtered.map((item) => ({
            item,
            title: item.title,
            context: [item.organization, item.type].filter(Boolean).join(" · "),
            details: [
              { label: "Objetivo", value: item.goal ? `Objetivo: ${formatPEN(item.goal)}` : "Objetivo material" },
              { label: "Fecha de inicio", value: item.startDate ? `Inicio: ${item.startDate}` : "Sin fecha de inicio" },
            ],
          }))}
        />
      ) : <ManagementEmpty title="Sin campañas">No existen campañas con los criterios seleccionados.</ManagementEmpty>}
      {selected && <DetailDialog onClose={() => setSelected(null)} title={selected.title}><div className="campaign-review-detail">{selected.image && <img alt={selected.imageAlt || selected.title} src={selected.image} />}<Badge tone={tones[selected.status]}>{selected.status}</Badge><p>{selected.description}</p><dl><div><dt>Organización</dt><dd>{selected.organization}</dd></div><div><dt>Categoría</dt><dd>{selected.category}</dd></div><div><dt>Tipo</dt><dd>{selected.type}</dd></div><div><dt>Ubicación</dt><dd>{selected.location}</dd></div><div><dt>Objetivo</dt><dd>{selected.goal ? formatPEN(selected.goal) : "Campaña material"}</dd></div><div><dt>Fechas</dt><dd>{selected.startDate || "—"} — {selected.endDate || "—"}</dd></div>{selected.reviewReason && <div><dt>Último motivo</dt><dd>{selected.reviewReason}</dd></div>}</dl>{selected.status === "Pendiente de revisión" && <>{!isOrganizationVerified(selected) && <div className="admin-inline-warning">La ONG debe estar verificada antes de publicar esta campaña.</div>}<div className="admin-detail-actions"><Button disabled={!isOrganizationVerified(selected)} onClick={() => requestAction(selected, "Publicada")}>Aprobar y publicar</Button><Button onClick={() => requestAction(selected, "Rechazada")} variant="outline">Rechazar</Button></div></>}{selected.status === "Publicada" && <div className="admin-detail-actions"><Button onClick={() => requestAction(selected, "Suspendida")} variant="outline">Suspender</Button><Button onClick={() => requestAction(selected, "Cerrada")} variant="ghost">Cerrar campaña</Button></div>}{(selected.status === "Rechazada" || selected.status === "Suspendida") && <div className="admin-detail-actions"><Button disabled={!isOrganizationVerified(selected)} onClick={() => requestAction(selected, "Publicada")}>Aprobar publicación</Button></div>}</div></DetailDialog>}
      {action && <ConfirmationDialog action={action} onCancel={() => setAction(null)} onConfirm={async (reason) => { if (!await onReview(action.campaign.organizationId, action.campaign.id, action.status, reason)) return; setAction(null) }} />}
    </section>
  )
}

export function UsersManagement({ currentUser, onUpdateStatus, users }) {
  const [search, setSearch] = useState("")
  const [role, setRole] = useState("")
  const [status, setStatus] = useState("")
  const [selected, setSelected] = useState(null)
  const [confirming, setConfirming] = useState(null)
  const filtered = users.filter((item) => {
    const term = search.trim().toLocaleLowerCase("es")
    return (!term || `${item.name} ${item.email}`.toLocaleLowerCase("es").includes(term)) && (!role || item.role === role) && (!status || item.status === status)
  })
  return (
    <section>
      <div className="admin-section-heading"><div><span className="eyebrow">Gestión de cuentas</span><h2>Usuarios</h2><p>Los representantes de una ONG nueva quedan en revisión hasta que se resuelva la solicitud de su organización.</p></div></div>
      <div className="management-filters"><Field label="Buscar" onChange={(event) => setSearch(event.target.value)} placeholder="Nombre o correo" type="search" value={search} /><Select label="Rol" onChange={(event) => setRole(event.target.value)} value={role}><option value="">Todos</option><option>Donante</option><option>Representante ONG</option><option>Administrador</option></Select><Select label="Estado" onChange={(event) => setStatus(event.target.value)} value={status}><option value="">Todos</option><option>Activo</option><option>Inactivo</option><option>En revisión</option></Select></div>
      {filtered.length ? (
        <div className="user-management-grid">{filtered.map((item) => <Card className="managed-user" key={item.id}><span>{item.name.slice(0, 2).toUpperCase()}</span><h3>{item.name}</h3><p>{item.email}</p><div><Badge>{item.role}</Badge><Badge tone={tones[item.status]}>{item.status}</Badge></div><small>Registro: {item.registeredAt}</small><Button onClick={() => setSelected(item)} variant="outline">Consultar perfil</Button></Card>)}</div>
      ) : <ManagementEmpty title="No hay usuarios con estos filtros">{status === "En revisión" ? "Los representantes pendientes aparecen aquí al registrar una ONG y desaparecen al resolver su solicitud." : "Cambia los filtros para ver otros usuarios."}</ManagementEmpty>}
      {selected && <DetailDialog onClose={() => setSelected(null)} title={selected.name}><div className="user-detail"><span>{selected.name.slice(0, 2).toUpperCase()}</span><dl><div><dt>Correo</dt><dd>{selected.email}</dd></div><div><dt>Rol</dt><dd>{selected.role}</dd></div><div><dt>Estado</dt><dd>{selected.status}</dd></div><div><dt>Fecha de registro</dt><dd>{selected.registeredAt}</dd></div></dl>{selected.isPrimaryAdmin || selected.id === currentUser.id ? <div className="admin-inline-warning">La cuenta del administrador principal no puede desactivarse desde su propia sesión.</div> : selected.status === "En revisión" ? <div className="admin-inline-warning">Resuelve la solicitud de su ONG desde Verificaciones para actualizar el estado de esta cuenta.</div> : <Button onClick={() => { setConfirming(selected); setSelected(null) }} variant="outline">{selected.status === "Activo" ? "Desactivar cuenta" : "Activar cuenta"}</Button>}</div></DetailDialog>}
      {confirming && <ConfirmationDialog action={{ target: confirming.name, label: confirming.status === "Activo" ? "Desactivar cuenta" : "Activar cuenta", confirmLabel: "Confirmar cambio" }} onCancel={() => setConfirming(null)} onConfirm={async () => { if (!await onUpdateStatus(confirming.id, confirming.status === "Activo" ? "Inactivo" : "Activo")) return; setConfirming(null) }} />}
    </section>
  )
}

export function ModerationManagement({ onUpdate, reports }) {
  const [status, setStatus] = useState("")
  const [selected, setSelected] = useState(null)
  const [action, setAction] = useState(null)
  const filtered = reports.filter((item) => !status || item.status === status)
  return (
    <section>
      <div className="admin-section-heading"><div><span className="eyebrow">Gestión de incidencias</span><h2>Moderación</h2><p>Revisa reportes de campañas y contenido que requieren atención.</p></div><Select label="Estado" onChange={(event) => setStatus(event.target.value)} value={status}><option value="">Todos</option><option>Pendiente</option><option>En revisión</option><option>Resuelto</option><option>Desestimado</option></Select></div>
      <div className="moderation-list">{filtered.map((report) => <Card key={report.id}><div><Badge tone={tones[report.status]}>{report.status}</Badge><small>{report.id} · {report.date}</small></div><h3>{report.target}</h3><span>{report.type}</span><p>{report.reason}</p><Button onClick={() => setSelected(report)} variant="outline">Revisar incidencia</Button></Card>)}</div>
      {selected && <DetailDialog onClose={() => setSelected(null)} title={selected.target}><div className="report-detail"><Badge tone={tones[selected.status]}>{selected.status}</Badge><p>{selected.reason}</p>{selected.note && <div><strong>Nota administrativa</strong><span>{selected.note}</span></div>}<div className="admin-detail-actions"><Button onClick={() => { setSelected(null); setAction({ report: selected, status: "Resuelto", target: selected.target, label: "Resolver incidencia" }) }}>Marcar resuelto</Button><Button onClick={() => { setSelected(null); setAction({ report: selected, status: "Desestimado", target: selected.target, label: "Desestimar incidencia" }) }} variant="outline">Desestimar</Button></div></div></DetailDialog>}
      {action && <ConfirmationDialog action={action} onCancel={() => setAction(null)} onConfirm={async (reason) => { if (!await onUpdate(action.report.id, action.status, reason)) return; setAction(null) }} />}
    </section>
  )
}

export function AdminHistoryView({ history }) {
  return (
    <section>
      <div className="admin-section-heading"><div><span className="eyebrow">Registro de actividad</span><h2>Historial administrativo</h2><p>Acciones registradas por el equipo de administración.</p></div></div>
      {history.length ? <div className="admin-history-list">{history.map((item) => <article key={item.id}><span>{item.action.slice(0, 1)}</span><div><small>{item.date} · {item.actor}</small><h3>{item.action}</h3><p>{item.target}</p>{item.detail && <blockquote>{item.detail}</blockquote>}</div></article>)}</div> : <ManagementEmpty title="Sin acciones registradas">Las aprobaciones, rechazos y cambios de estado aparecerán aquí.</ManagementEmpty>}
    </section>
  )
}
