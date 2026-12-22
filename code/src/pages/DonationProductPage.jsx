import { useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Field, Select, Textarea } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import "../donation-form.css"

const categories = [
  "Ropa",
  "Libros",
  "Útiles escolares",
  "Tecnología",
  "Muebles",
  "Electrodomésticos",
  "Higiene",
  "Equipos médicos",
  "Otros",
]

const departments = ["Amazonas", "Áncash", "Arequipa", "Cusco", "Junín", "La Libertad", "Lambayeque", "Lima", "Loreto", "Piura"]
const conditions = ["Nuevo", "Muy buen estado", "Usado en buen estado"]

function getInitialDestination(sourceId, campaigns, productNeeds) {
  if (productNeeds.some((need) => need.id === sourceId)) return `need:${sourceId}`
  const campaign = campaigns.find((item) => item.id === sourceId)
  return campaign ? `org:${campaign.organization}` : ""
}

function getInitialProduct(sourceId, productNeeds) {
  const need = productNeeds.find((item) => item.id === sourceId)
  if (!need) return { productName: "", description: "", category: "", quantity: "1" }

  const categoryMap = {
    "Ropa y calzado": "Ropa",
    "Libros y útiles escolares": need.name.toLowerCase().includes("libro") ? "Libros" : "Útiles escolares",
    "Computadoras y tecnología": "Tecnología",
    "Muebles y electrodomésticos": "Muebles",
    "Higiene y cuidado personal": "Higiene",
    "Equipos médicos": "Equipos médicos",
    "Otros productos": "Otros",
  }
  return {
    productName: need.name,
    description: "",
    category: categoryMap[need.category] || "",
    quantity: "1",
  }
}

function validate(values, photos) {
  const errors = {}
  if (!values.productName.trim()) errors.productName = "Indica qué producto quieres donar."
  if (!values.description.trim()) errors.description = "Describe brevemente el producto."
  if (!values.category) errors.category = "Selecciona una categoría."
  if (!values.quantity || Number(values.quantity) <= 0) errors.quantity = "La cantidad debe ser mayor que cero."
  if (!values.condition) errors.condition = "Selecciona el estado del producto."
  if (photos.length === 0) errors.photos = "Añade al menos una fotografía del producto."
  if (!values.department) errors.department = "Selecciona un departamento."
  if (!values.province.trim()) errors.province = "Indica la provincia."
  if (!values.district.trim()) errors.district = "Indica el distrito."
  if (!values.modality) errors.modality = "Selecciona una modalidad de entrega."
  if (!values.destination) errors.destination = "Selecciona una ONG o necesidad publicada."
  if (!values.donorName.trim()) errors.donorName = "Indica tu nombre."
  if (!values.phone.trim()) errors.phone = "Indica un teléfono de contacto."
  else if (!/^[0-9+()\s-]{7,18}$/.test(values.phone)) errors.phone = "Introduce un teléfono válido."
  if (!values.email.trim()) errors.email = "Indica tu correo electrónico."
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = "Introduce un correo válido."
  if (!values.accepted) errors.accepted = "Debes aceptar las condiciones para continuar."
  return errors
}

export default function DonationProductPage({ onSubmitDonation }) {
  const { sourceId } = useParams()
  const { campaignCatalog, productNeeds, publicNgoCampaigns } = useAuth()
  const availableCampaigns = useMemo(
    () => [...campaignCatalog, ...publicNgoCampaigns.filter((campaign) => !campaignCatalog.some((item) => item.id === campaign.id))],
    [campaignCatalog, publicNgoCampaigns],
  )
  const source = publicNgoCampaigns.find(item => item.id === sourceId)
  const initialProduct = useMemo(() => getInitialProduct(sourceId, productNeeds), [sourceId, productNeeds])
  const [values, setValues] = useState({
    ...initialProduct,
    condition: "",
    department: "",
    province: "",
    district: "",
    modality: "",
    campaignProductId: source?.products?.[0]?.id || "",
    destination: getInitialDestination(sourceId, availableCampaigns, productNeeds),
    donorName: "",
    phone: "",
    email: "",
    accepted: false,
  })
  const [photos, setPhotos] = useState([])
  const [errors, setErrors] = useState({})
  const [submittedDonation, setSubmittedDonation] = useState(null)
  const [notice, setNotice] = useState("")

  const previewUrls = useMemo(() => photos.map((photo) => ({ file: photo, url: URL.createObjectURL(photo) })), [photos])

  useEffect(() => () => previewUrls.forEach((preview) => URL.revokeObjectURL(preview.url)), [previewUrls])

  const updateValue = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }))
    setErrors((current) => ({ ...current, [name]: "" }))
  }

  const addPhotos = (event) => {
    const selected = Array.from(event.target.files || []).filter((file) => file.type.startsWith("image/"))
    setPhotos((current) => [...current, ...selected].slice(0, 4))
    setErrors((current) => ({ ...current, photos: "" }))
    event.target.value = ""
  }

  const destinationName = (destination) => {
    if (destination.startsWith("need:")) {
      return productNeeds.find((need) => `need:${need.id}` === destination)?.organization || "ONG local"
    }
    return destination.replace("org:", "")
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = validate(values, photos)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      document.querySelector("[aria-invalid='true']")?.focus()
      return
    }

    const campaign = availableCampaigns.find(item => item.id === sourceId &&
      values.destination === "org:" + item.organization && (item.type === "Productos" || item.donationTypes === "Ambas"))
    const donation = {
      campaignId: campaign?.id,
      campaignProductId: values.campaignProductId,
      productName: values.productName.trim(),
      description: values.description.trim(),
      category: values.category,
      quantity: Number(values.quantity),
      condition: values.condition,
      department: values.department,
      province: values.province.trim(),
      district: values.district.trim(),
      modality: values.modality,
      destinationName: destinationName(values.destination),
      destination: values.destination,
      donorName: values.donorName.trim(),
      donorEmail: values.email.trim(),
      donorPhone: values.phone.trim(),
      status: "Pendiente de coordinación",
      photoNames: photos.map((photo) => photo.name),
      isDemo: false,
    }
    const saved = await onSubmitDonation(donation)
    if (!saved) return
    setSubmittedDonation(saved)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (submittedDonation) {
    return (
      <div className="app-shell">
        <Header onUnavailable={setNotice} />
        <main className="donation-success">
          <div className="container donation-success__inner">
            <span className="donation-success__check" aria-hidden="true">✓</span>
            <Badge tone="success">Oferta registrada</Badge>
            <h1>Gracias por convertir un objeto en una oportunidad</h1>
            <p>Tu ofrecimiento quedó registrado correctamente y ya puedes consultarlo en Mis donaciones.</p>
            <div className="donation-success__code"><span>Código de registro</span><strong>{submittedDonation.id}</strong></div>
            <div className="donation-success__summary">
              <div><span>Producto</span><strong>{submittedDonation.productName}</strong></div>
              <div><span>Cantidad</span><strong>{submittedDonation.quantity}</strong></div>
              <div><span>ONG destinataria</span><strong>{submittedDonation.destinationName}</strong></div>
              <div><span>Estado</span><strong>Pendiente de coordinación</strong></div>
            </div>
            <p className="session-note">Este registro está disponible en tu cuenta.</p>
            <div className="donation-success__actions">
              <Button to="/mis-donaciones">Ver mis donaciones</Button>
              <Button to="/productos" variant="outline">Regresar al catálogo</Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Header onUnavailable={setNotice} />
      <main>
        <section className="donation-form-hero">
          <div className="container donation-form-hero__inner">
            <Badge tone="accent">Donación de productos</Badge>
            <h1>Tu aporte puede hacer la diferencia</h1>
            <p>Cuéntanos qué deseas donar. La ONG podrá consultar el ofrecimiento y coordinar contigo la entrega o el recojo.</p>
            <div className="donation-steps" aria-label="Proceso de donación">
              <span><strong>1</strong>Describe</span><i /><span><strong>2</strong>Coordina</span><i /><span><strong>3</strong>Entrega</span>
            </div>
          </div>
        </section>

        <section className="donation-form-section">
          <form className="container donation-form" noValidate onSubmit={submit}>
            <div className="donation-form__main">
              <fieldset>
                <legend><span>01</span><div><strong>Sobre el producto</strong><small>Información para que la ONG pueda evaluar tu aporte.</small></div></legend>
                <div className="form-grid">
                  <Field error={errors.productName} label="Nombre del producto *" name="productName" onChange={updateValue} placeholder="Ej. Laptop con cargador" value={values.productName} />
                  <Select error={errors.category} label="Categoría *" name="category" onChange={updateValue} value={values.category}>
                    <option value="">Selecciona una categoría</option>
                    {categories.map((category) => <option key={category}>{category}</option>)}
                  </Select>
                  <div className="form-grid__full"><Textarea error={errors.description} label="Descripción *" name="description" onChange={updateValue} placeholder="Incluye características, medidas o cualquier detalle relevante." value={values.description} /></div>
                  <Field error={errors.quantity} label="Cantidad disponible *" min="1" name="quantity" onChange={updateValue} type="number" value={values.quantity} />
                  <Select error={errors.condition} label="Estado *" name="condition" onChange={updateValue} value={values.condition}>
                    <option value="">Selecciona el estado</option>
                    {conditions.map((condition) => <option key={condition}>{condition}</option>)}
                  </Select>
                </div>
              </fieldset>

              <fieldset>
                <legend><span>02</span><div><strong>Fotografías</strong><small>Puedes añadir hasta cuatro imágenes claras.</small></div></legend>
                <label className={`photo-upload ${errors.photos ? "photo-upload--error" : ""}`}>
                  <input accept="image/*" aria-describedby={errors.photos ? "photos-error" : undefined} aria-invalid={Boolean(errors.photos)} multiple onChange={addPhotos} type="file" />
                  <span aria-hidden="true">+</span>
                  <strong>Seleccionar fotografías</strong>
                  <small>JPG, PNG o WEBP · máximo 4 imágenes</small>
                </label>
                {errors.photos && <span className="field__help field__help--error" id="photos-error">{errors.photos}</span>}
                {previewUrls.length > 0 && (
                  <div className="photo-previews">
                    {previewUrls.map((preview, index) => (
                      <div key={`${preview.file.name}-${index}`}>
                        <img alt={`Vista previa de ${preview.file.name}`} src={preview.url} />
                        <button aria-label={`Eliminar ${preview.file.name}`} onClick={() => setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))} type="button">×</button>
                      </div>
                    ))}
                  </div>
                )}
              </fieldset>

              <fieldset>
                <legend><span>03</span><div><strong>Ubicación y entrega</strong><small>Estos datos permiten organizar la recepción del producto.</small></div></legend>
                <div className="form-grid form-grid--three">
                  <Select error={errors.department} label="Departamento *" name="department" onChange={updateValue} value={values.department}>
                    <option value="">Selecciona</option>
                    {departments.map((department) => <option key={department}>{department}</option>)}
                  </Select>
                  <Field error={errors.province} label="Provincia *" name="province" onChange={updateValue} value={values.province} />
                  <Field error={errors.district} label="Distrito *" name="district" onChange={updateValue} value={values.district} />
                </div>
                <div className="choice-group">
                  <span className="field__label">Modalidad *</span>
                  <div>
                    {["Entrega directa", "Coordinación de recojo"].map((modality) => (
                      <label key={modality}><input checked={values.modality === modality} name="modality" onChange={updateValue} type="radio" value={modality} /><span><strong>{modality}</strong><small>{modality === "Entrega directa" ? "Llevaré el producto al punto acordado." : "Necesito coordinar dónde recogerlo."}</small></span></label>
                    ))}
                  </div>
                  {errors.modality && <span className="field__help field__help--error">{errors.modality}</span>}
                </div>
              </fieldset>

              <fieldset>
                <legend><span>04</span><div><strong>Destino del aporte</strong><small>Elige una necesidad publicada o una organización.</small></div></legend>
                <Select error={errors.destination} label="ONG o necesidad destinataria *" name="destination" onChange={updateValue} value={values.destination}>
                  <option value="">Selecciona un destino</option>
                  <optgroup label="Necesidades publicadas">
                    {productNeeds.map((need) => <option key={need.id} value={`need:${need.id}`}>{need.name} · {need.organization}</option>)}
                  </optgroup>
                  <optgroup label="Organizaciones">
                    {[...new Set([...productNeeds.map((need) => need.organization), ...availableCampaigns.map((campaign) => campaign.organization)])].sort().map((organization) => <option key={organization} value={`org:${organization}`}>{organization}</option>)}
                  </optgroup>
                </Select>
                {source?.products?.length > 0 && values.destination === "org:" + source.organization &&
                  <Select label="Producto de la campaña" name="campaignProductId" onChange={updateValue} value={values.campaignProductId}>
                    {source.products.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </Select>}
              </fieldset>

              <fieldset>
                <legend><span>05</span><div><strong>Tus datos de contacto</strong><small>Se usarán únicamente para coordinar esta oferta.</small></div></legend>
                <div className="form-grid">
                  <Field error={errors.donorName} label="Nombre completo *" name="donorName" onChange={updateValue} value={values.donorName} />
                  <Field error={errors.phone} label="Teléfono *" name="phone" onChange={updateValue} placeholder="+51 999 999 999" type="tel" value={values.phone} />
                  <div className="form-grid__full"><Field error={errors.email} label="Correo electrónico *" name="email" onChange={updateValue} placeholder="tu@correo.com" type="email" value={values.email} /></div>
                </div>
              </fieldset>
            </div>

            <aside className="donation-form__aside">
              <Badge>Antes de enviar</Badge>
              <h2>Revisa tu ofrecimiento</h2>
              <dl>
                <div><dt>Producto</dt><dd>{values.productName || "Sin indicar"}</dd></div>
                <div><dt>Cantidad</dt><dd>{values.quantity || "—"}</dd></div>
                <div><dt>Estado</dt><dd>{values.condition || "Sin indicar"}</dd></div>
                <div><dt>Destino</dt><dd>{values.destination ? destinationName(values.destination) : "Sin seleccionar"}</dd></div>
              </dl>
              <label className={`terms-check ${errors.accepted ? "terms-check--error" : ""}`}>
                <input aria-describedby={errors.accepted ? "terms-error" : undefined} aria-invalid={Boolean(errors.accepted)} checked={values.accepted} name="accepted" onChange={updateValue} type="checkbox" />
                <span>Acepto las condiciones de donación y confirmo que la información es correcta.</span>
              </label>
              {errors.accepted && <span className="field__help field__help--error" id="terms-error">{errors.accepted}</span>}
              <p>No se realizará ningún cobro. Los productos donados no tienen precio dentro de Alma Colectiva.</p>
              <Button type="submit">Registrar ofrecimiento</Button>
              <Button to="/productos" variant="ghost">Cancelar y volver</Button>
            </aside>
          </form>
        </section>
      </main>
      <Footer />
      {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
    </div>
  )
}
