import { useMemo, useState } from "react"
import { Badge, Button, Card, Field, Select, Textarea } from "../components/ui"
import { formatPEN } from "../utils/currency"

const campaignCategories = ["Educación", "Salud", "Infancia", "Medio ambiente", "Desarrollo comunitario", "Otros"]
const productCategories = ["Ropa", "Libros", "Útiles escolares", "Tecnología", "Higiene", "Equipos médicos", "Otros"]
const campaignStatuses = ["Borrador", "Pendiente de revisión", "Publicada", "Rechazada", "Cerrada"]
const statusTone = {
  Borrador: "neutral",
  "Pendiente de revisión": "accent",
  Publicada: "success",
  Rechazada: "neutral",
  Cerrada: "neutral",
}

const emptyCampaign = {
  title: "",
  description: "",
  category: "",
  location: "",
  image: "",
  imageAlt: "",
  startDate: "",
  endDate: "",
  type: "",
  goal: "",
  raised: 0,
  products: [],
  status: "Borrador",
  donations: 0,
}

function newProduct() {
  return {
    id: `product-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    category: "",
    description: "",
    required: "1",
    received: 0,
    conditions: "",
  }
}

function CampaignPreview({ campaign, organization }) {
  const hasMoney = campaign.type === "Dinero" || campaign.type === "Ambas"
  const hasProducts = campaign.type === "Productos" || campaign.type === "Ambas"
  const goal = Number(campaign.goal) || 0
  const raised = Number(campaign.raised) || 0
  const progress = goal ? Math.min(100, Math.round((raised / goal) * 100)) : 0

  return (
    <article className="campaign-public-preview">
      <div className="campaign-public-preview__media">
        {campaign.image ? <img alt={campaign.imageAlt || campaign.title} src={campaign.image} /> : <span>Vista previa de imagen</span>}
        <div><Badge tone="accent">{campaign.category || "Categoría"}</Badge><Badge>{campaign.type || "Tipo de campaña"}</Badge></div>
      </div>
      <div className="campaign-public-preview__body">
        <span>{organization}</span>
        <h3>{campaign.title || "Título de la campaña"}</h3>
        <p>{campaign.description || "La descripción pública de la campaña aparecerá aquí."}</p>
        <small>{campaign.location || "Ubicación por definir"}</small>
        {hasMoney && <div className="campaign-preview-money"><strong>{formatPEN(raised)}</strong><span>de {formatPEN(goal)}</span><div><i style={{ width: `${progress}%` }} /></div></div>}
        {hasProducts && (
          <div className="campaign-preview-products">
            <span>Productos solicitados</span>
            {campaign.products.length ? campaign.products.slice(0, 3).map((product) => <div key={product.id}><strong>{product.name || "Producto sin nombre"}</strong><small>{product.required || 0} necesarios</small></div>) : <p>Añade al menos un producto para ver las necesidades.</p>}
          </div>
        )}
      </div>
    </article>
  )
}

function ProductEditor({ product, index, errors, onChange, onRemove }) {
  const prefix = `product-${index}`
  return (
    <div className="campaign-product-editor">
      <div className="campaign-product-editor__head"><strong>Producto {index + 1}</strong><button onClick={onRemove} type="button">Eliminar</button></div>
      <div className="campaign-form__grid">
        <Field error={errors[`${prefix}-name`]} label="Nombre del producto *" onChange={(event) => onChange("name", event.target.value)} value={product.name} />
        <Select error={errors[`${prefix}-category`]} label="Categoría *" onChange={(event) => onChange("category", event.target.value)} value={product.category}><option value="">Selecciona</option>{productCategories.map((item) => <option key={item}>{item}</option>)}</Select>
        <div className="campaign-form__full"><Textarea error={errors[`${prefix}-description`]} label="Descripción *" onChange={(event) => onChange("description", event.target.value)} value={product.description} /></div>
        <Field error={errors[`${prefix}-required`]} label="Cantidad requerida *" min="1" onChange={(event) => onChange("required", event.target.value)} type="number" value={product.required} />
        <Field error={errors[`${prefix}-conditions`]} label="Condiciones de recepción *" onChange={(event) => onChange("conditions", event.target.value)} value={product.conditions} />
      </div>
    </div>
  )
}

function CampaignForm({ campaign, canSubmit, organization, onCancel, onSave, onSuccess }) {
  const [values, setValues] = useState(campaign)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState("")
  const hasMoney = values.type === "Dinero" || values.type === "Ambas"
  const hasProducts = values.type === "Productos" || values.type === "Ambas"

  const update = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: "" }))
    setMessage("")
  }

  const loadImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) return setErrors((current) => ({ ...current, image: "Selecciona un archivo de imagen." }))
    if (file.size > 3 * 1024 * 1024) return setErrors((current) => ({ ...current, image: "La imagen debe pesar menos de 3 MB." }))
    const reader = new FileReader()
    reader.onload = () => {
      setValues((current) => ({ ...current, image: String(reader.result), imageAlt: `Imagen de ${current.title || "la campaña"}` }))
      setErrors((current) => ({ ...current, image: "" }))
    }
    reader.readAsDataURL(file)
  }

  const updateProduct = (index, field, value) => {
    setValues((current) => ({ ...current, products: current.products.map((product, productIndex) => productIndex === index ? { ...product, [field]: value } : product) }))
    setErrors((current) => ({ ...current, [`product-${index}-${field}`]: "", products: "" }))
  }

  const validate = () => {
    const nextErrors = {}
    if (!values.title.trim()) nextErrors.title = "Indica el título de la campaña."
    if (!values.description.trim()) nextErrors.description = "Añade una descripción."
    if (!values.category) nextErrors.category = "Selecciona una categoría."
    if (!values.type) nextErrors.type = "Selecciona el tipo de donación."
    if (hasMoney && (!values.goal || Number(values.goal) <= 0)) nextErrors.goal = "El objetivo debe ser mayor que cero."
    if (hasProducts && values.products.length === 0) nextErrors.products = "Añade al menos un producto."
    if (!values.location.trim()) nextErrors.location = "Indica la ubicación."
    if (!values.startDate) nextErrors.startDate = "Indica la fecha de inicio."
    if (!values.endDate) nextErrors.endDate = "Indica la fecha de cierre."
    if (values.startDate && values.endDate && values.endDate < values.startDate) nextErrors.endDate = "La fecha de cierre debe ser posterior al inicio."
    if (hasProducts) {
      values.products.forEach((product, index) => {
        if (!product.name.trim()) nextErrors[`product-${index}-name`] = "Indica el nombre."
        if (!product.category) nextErrors[`product-${index}-category`] = "Selecciona una categoría."
        if (!product.description.trim()) nextErrors[`product-${index}-description`] = "Añade una descripción."
        if (!product.required || Number(product.required) <= 0) nextErrors[`product-${index}-required`] = "Debe ser mayor que cero."
        if (!product.conditions.trim()) nextErrors[`product-${index}-conditions`] = "Indica las condiciones."
      })
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const persist = async (status) => {
    if (!validate()) return
    if (status === "Pendiente de revisión" && !canSubmit) {
      setMessage("La ONG debe ser verificada antes de enviar campañas a revisión.")
      return
    }
    const saved = {
      ...values,
      status,
      goal: hasMoney ? Number(values.goal) : 0,
      raised: Number(values.raised) || 0,
      products: hasProducts ? values.products.map((product) => ({ ...product, required: Number(product.required), received: Number(product.received) || 0 })) : [],
      organization: organization.name,
      organizationId: organization.id,
      organizationVerified: organization.verificationStatus === "Verificada",
    }
    const result = await onSave(saved)
    if (!result) return
    setValues(result)
    onSuccess(status === "Borrador" ? "Borrador guardado correctamente." : status === "Pendiente de revisión" ? "Campaña enviada a revisión. La ONG no puede aprobarla." : "Cambios guardados correctamente.")
  }

  return (
    <div className="campaign-editor">
      <div className="campaign-editor__heading"><div><span className="eyebrow">{values.id ? "Editar campaña" : "Nueva campaña"}</span><h2>{values.id ? values.title : "Crea una nueva iniciativa"}</h2><p>Completa la información y revisa su apariencia pública antes de guardar.</p></div><Button onClick={onCancel} variant="ghost">Volver al listado</Button></div>
      <div className="campaign-editor__layout">
        <form className="campaign-form" noValidate onSubmit={(event) => event.preventDefault()}>
          {message && <div className="campaign-form__warning" role="alert">{message}</div>}
          <fieldset>
            <legend>Información principal</legend>
            <div className="campaign-form__grid">
              <div className="campaign-form__full"><Field error={errors.title} label="Título *" name="title" onChange={update} value={values.title} /></div>
              <div className="campaign-form__full"><Textarea error={errors.description} label="Descripción *" name="description" onChange={update} value={values.description} /></div>
              <Select error={errors.category} label="Categoría *" name="category" onChange={update} value={values.category}><option value="">Selecciona</option>{campaignCategories.map((item) => <option key={item}>{item}</option>)}</Select>
              <Field error={errors.location} label="Ubicación *" name="location" onChange={update} value={values.location} />
              <Select error={errors.type} label="Tipo de campaña *" name="type" onChange={update} value={values.type}><option value="">Selecciona</option><option value="Dinero">Monetaria</option><option>Productos</option><option>Ambas</option></Select>
              <div className="campaign-image-field"><label>Imagen de campaña</label><input accept="image/*" onChange={loadImage} type="file" />{errors.image && <span>{errors.image}</span>}</div>
              <Field error={errors.startDate} label="Fecha de inicio *" name="startDate" onChange={update} type="date" value={values.startDate} />
              <Field error={errors.endDate} label="Fecha de cierre" name="endDate" onChange={update} type="date" value={values.endDate} />
            </div>
          </fieldset>
          {hasMoney && <fieldset><legend>Necesidad económica</legend><div className="campaign-form__grid"><Field error={errors.goal} label="Objetivo en S/ *" min="0.01" name="goal" onChange={update} step="0.01" type="number" value={values.goal} /><Field hint="No se actualiza mediante pagos" label="Monto registrado" name="raised" onChange={update} type="number" value={values.raised} /></div></fieldset>}
          {hasProducts && (
            <fieldset>
              <div className="campaign-products-heading"><legend>Necesidades de productos</legend><Button onClick={() => setValues((current) => ({ ...current, products: [...current.products, newProduct()] }))} variant="outline">Añadir producto</Button></div>
              {errors.products && <span className="field__help field__help--error">{errors.products}</span>}
              <div className="campaign-product-list">{values.products.map((product, index) => <ProductEditor errors={errors} index={index} key={product.id} onChange={(field, value) => updateProduct(index, field, value)} onRemove={() => setValues((current) => ({ ...current, products: current.products.filter((_, productIndex) => productIndex !== index) }))} product={product} />)}</div>
            </fieldset>
          )}
          <div className="campaign-form__actions">
            <Button onClick={() => persist("Borrador")} variant="outline">Guardar borrador</Button>
            {values.id && values.status === "Publicada" && <Button onClick={() => persist("Pendiente de revisión")} variant="outline">Guardar y enviar a revisión</Button>}
            <Button disabled={!canSubmit} onClick={() => persist("Pendiente de revisión")}>Enviar a revisión</Button>
          </div>
          <p className="campaign-form__note">Enviar a revisión no publica ni aprueba la campaña. Solo un administrador podría cambiarla a “Publicada”.</p>
        </form>
        <aside className="campaign-editor__preview"><span>Vista previa pública</span><CampaignPreview campaign={values} organization={organization.name} /></aside>
      </div>
    </div>
  )
}

export default function NgoCampaignManagement({ campaigns, canPublish, organization, onClose, onSave }) {
  const [mode, setMode] = useState("list")
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("")
  const [status, setStatus] = useState("")
  const [message, setMessage] = useState("")
  const [pendingClose, setPendingClose] = useState(null)

  const filtered = useMemo(() => campaigns.filter((campaign) => {
    const term = search.trim().toLocaleLowerCase("es")
    return (!term || campaign.title.toLocaleLowerCase("es").includes(term)) && (!category || campaign.category === category) && (!status || campaign.status === status)
  }), [campaigns, category, search, status])

  const openForm = (campaign = null) => {
    setSelected(campaign ? { ...campaign, goal: String(campaign.goal || ""), products: campaign.products.map((product) => ({ ...product, required: String(product.required) })) } : { ...emptyCampaign })
    setMode("form")
    setMessage("")
  }

  const save = async (campaign) => {
    const result = await onSave(campaign)
    if (result) setSelected(result)
    return result
  }

  const success = (text) => {
    setMessage(text)
    setMode("list")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (mode === "form") return <CampaignForm campaign={selected} canSubmit={canPublish} onCancel={() => setMode("list")} onSave={save} onSuccess={success} organization={organization} />
  if (mode === "preview") return <div className="campaign-preview-page"><div className="campaign-editor__heading"><div><span className="eyebrow">Vista previa</span><h2>{selected.title}</h2><p>Representación local de cómo podría verse la campaña públicamente.</p></div><div><Button onClick={() => openForm(selected)}>Editar</Button><Button onClick={() => setMode("list")} variant="ghost">Volver</Button></div></div><CampaignPreview campaign={selected} organization={organization.name} /></div>

  return (
    <section className="campaign-management">
      <div className="ngo-section-heading ngo-section-heading--actions"><div><span className="eyebrow">Gestión de campañas</span><h2>Mis campañas</h2><p>Crea borradores, prepara necesidades y envía contenido a revisión.</p></div><Button onClick={() => openForm()}>Nueva campaña</Button></div>
      {message && <div aria-live="polite" className="campaign-success" role="status">{message}</div>}
      {!canPublish && <div className="ngo-limited"><strong>Pendiente de verificación</strong><span>Puedes guardar borradores, pero no enviarlos a revisión ni publicarlos.</span></div>}
      <div className="campaign-management__filters">
        <Field label="Buscar campaña" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre" type="search" value={search} />
        <Select label="Categoría" onChange={(event) => setCategory(event.target.value)} value={category}><option value="">Todas</option>{campaignCategories.map((item) => <option key={item}>{item}</option>)}</Select>
        <Select label="Estado" onChange={(event) => setStatus(event.target.value)} value={status}><option value="">Todos</option>{campaignStatuses.map((item) => <option key={item}>{item}</option>)}</Select>
      </div>
      {filtered.length ? (
        <div className="managed-campaigns">
          {filtered.map((campaign) => {
            const goal = Number(campaign.goal) || 0
            const progress = goal ? Math.min(100, Math.round((Number(campaign.raised) / goal) * 100)) : 0
            return (
              <Card className="managed-campaign" key={campaign.id}>
                <div className="managed-campaign__image">{campaign.image ? <img alt={campaign.imageAlt || campaign.title} src={campaign.image} /> : <span>Sin imagen</span>}<Badge tone={statusTone[campaign.status]}>{campaign.status}</Badge></div>
                <div className="managed-campaign__content">
                  <div><span>{campaign.category}</span><span>{campaign.type}</span></div>
                  <h3>{campaign.title}</h3>
                  <p>{campaign.description}</p>
                  <div className="managed-campaign__dates"><span>Inicio: {campaign.startDate || "Sin definir"}</span><span>Cierre: {campaign.endDate || "Sin definir"}</span></div>
                  {(campaign.type === "Dinero" || campaign.type === "Ambas") ? <div className="managed-campaign__money"><div><span>Objetivo</span><strong>{formatPEN(goal)}</strong></div><div><span>Recaudado</span><strong>{formatPEN(Number(campaign.raised) || 0)}</strong></div></div> : <div className="managed-campaign__money"><div><span>Productos solicitados</span><strong>{campaign.products.length}</strong></div></div>}
                  <div className="managed-campaign__progress"><div><span style={{ width: `${progress}%` }} /></div><small>{campaign.type === "Productos" ? `${campaign.products.length} necesidades materiales` : `${progress}% recaudado`}</small></div>
                  {pendingClose === campaign.id && <div className="campaign-close-confirm"><p>¿Cerrar esta campaña? Dejará de mostrarse públicamente.</p><Button onClick={async () => { if (!await onClose(campaign.id)) return; setPendingClose(null); setMessage("La campaña fue cerrada.") }} variant="outline">Confirmar cierre</Button><Button onClick={() => setPendingClose(null)} variant="ghost">Cancelar</Button></div>}
                  <div className="managed-campaign__actions"><Button onClick={() => { setSelected(campaign); setMode("preview") }} variant="ghost">Vista previa</Button><Button onClick={() => openForm(campaign)} variant="outline">Editar</Button>{campaign.status !== "Cerrada" && <Button onClick={() => setPendingClose(campaign.id)} variant="ghost">Cerrar</Button>}</div>
                </div>
              </Card>
            )
          })}
        </div>
      ) : <div className="ngo-empty"><span aria-hidden="true">○</span><h3>No hay campañas con estos criterios</h3><p>Cambia los filtros o crea una nueva campaña para comenzar.</p></div>}
    </section>
  )
}
