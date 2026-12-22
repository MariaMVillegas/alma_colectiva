import { useMemo, useState } from "react"
import { Badge, Button, Card, Field, Select, Textarea } from "../components/ui"
import { formatPEN } from "../utils/currency"

const moneyTones = { Confirmada: "success", "En revisión": "accent", Rechazada: "neutral" }
const productTones = {
  "Pendiente de coordinación": "accent",
  "En coordinación": "accent",
  Recibido: "success",
  Cancelado: "neutral",
}

function ModuleEmpty({ title, children }) {
  return <div className="received-empty"><span aria-hidden="true">○</span><h3>{title}</h3><p>{children}</p></div>
}

function ReceivedStat({ label, value, detail }) {
  return <Card className="received-stat"><small>{label}</small><strong>{value}</strong><p>{detail}</p></Card>
}

function MoneyTable({ donations, onOpen }) {
  if (!donations.length) return <ModuleEmpty title="No hay donaciones monetarias">No existen aportes que coincidan con los filtros seleccionados.</ModuleEmpty>
  return (
    <div className="received-money-table">
      <table>
        <thead><tr><th>Código</th><th>Fecha</th><th>Donante</th><th>Campaña</th><th>Monto</th><th>Método seleccionado</th><th>Estado</th><th /></tr></thead>
        <tbody>{donations.map((donation) => (
          <tr key={donation.id}>
            <td><strong>{donation.id}</strong></td><td>{donation.date}</td><td>{donation.donor || donation.donorName}</td>
            <td>{donation.campaign}</td><td><strong>{formatPEN(donation.amount)}</strong></td>
            <td>{donation.method || donation.paymentMethod || "No indicado"}</td>
            <td><Badge tone={moneyTones[donation.status]}>{donation.status}</Badge></td>
            <td><Button onClick={() => onOpen(donation)} variant="ghost">Detalle</Button></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

function ProductCards({ products, onOpen }) {
  if (!products.length) return <ModuleEmpty title="No hay ofertas de productos">No existen artículos que coincidan con los filtros seleccionados.</ModuleEmpty>
  return (
    <div className="received-products-grid">
      {products.map((product) => (
        <Card className="received-product" key={product.id}>
          <div className="received-product__image">{product.image ? <img alt="" src={product.image} /> : <span>{product.name.slice(0, 2).toUpperCase()}</span>}<Badge tone={productTones[product.status]}>{product.status}</Badge></div>
          <div className="received-product__body"><span>{product.date}</span><h3>{product.name}</h3><p>{product.campaign}</p><dl><div><dt>Cantidad ofrecida</dt><dd>{product.offeredQuantity}</dd></div><div><dt>Donante</dt><dd>{product.donor}</dd></div><div><dt>Modalidad</dt><dd>{product.modality}</dd></div></dl><Button onClick={() => onOpen(product)} variant="outline">Ver seguimiento</Button></div>
        </Card>
      ))}
    </div>
  )
}

function MoneyDetail({ donation, onClose }) {
  return (
    <div aria-modal="true" className="received-detail-backdrop" role="dialog">
      <section className="received-detail">
        <div className="received-detail__head"><div><Badge tone={moneyTones[donation.status]}>{donation.status}</Badge><h2>Detalle de donación</h2></div><button aria-label="Cerrar detalle" onClick={onClose} type="button">×</button></div>
        <dl>
          <div><dt>Código de registro</dt><dd>{donation.id}</dd></div><div><dt>Fecha</dt><dd>{donation.date}</dd></div>
          <div><dt>Donante</dt><dd>{donation.donor || donation.donorName}</dd></div><div><dt>Campaña</dt><dd>{donation.campaign}</dd></div>
          <div><dt>Monto</dt><dd>{formatPEN(donation.amount)}</dd></div><div><dt>Método seleccionado</dt><dd>{donation.method || donation.paymentMethod || "No indicado"}</dd></div>
        </dl>
        <div className="received-academic-note"><strong>Protección de datos</strong><span>No se muestran ni almacenan tarjetas, cuentas o credenciales bancarias.</span></div>
        <Button onClick={onClose}>Cerrar</Button>
      </section>
    </div>
  )
}

function ProductDetail({ product, onClose, onUpdate }) {
  const [receiving, setReceiving] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [values, setValues] = useState({
    receivedDate: new Date().toISOString().slice(0, 10),
    receivedQuantity: String(product.offeredQuantity || ""),
    observations: product.observations || "",
  })
  const [errors, setErrors] = useState({})
  const isPending = product.status === "Pendiente de coordinación"
  const isCoordinating = product.status === "En coordinación"
  const isFinal = product.status === "Recibido" || product.status === "Cancelado"

  const updateField = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: "" }))
  }

  const confirmReception = () => {
    const nextErrors = {}
    const quantity = Number(values.receivedQuantity)
    if (!values.receivedDate) nextErrors.receivedDate = "Indica la fecha de recepción."
    if (!values.receivedQuantity || quantity <= 0) nextErrors.receivedQuantity = "La cantidad debe ser mayor que cero."
    else if (quantity > Number(product.offeredQuantity)) nextErrors.receivedQuantity = `No puede superar las ${product.offeredQuantity} unidades ofrecidas.`
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    const formattedDate = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${values.receivedDate}T12:00:00`))
    setReceiving(false)
    onUpdate(product.id, { status: "Recibido", receivedQuantity: quantity, receivedDate: formattedDate, observations: values.observations.trim() })
  }

  return (
    <div aria-modal="true" className="received-detail-backdrop" role="dialog">
      <section className="received-detail received-detail--product">
        <div className="received-detail__head"><div><Badge tone={productTones[product.status]}>{product.status}</Badge><h2>{product.name}</h2></div><button aria-label="Cerrar detalle" onClick={onClose} type="button">×</button></div>
        <div className="product-tracking-summary">
          {product.image && <img alt="" src={product.image} />}
          <dl><div><dt>Cantidad ofrecida</dt><dd>{product.offeredQuantity}</dd></div><div><dt>Donante</dt><dd>{product.donor}</dd></div><div><dt>Campaña o necesidad</dt><dd>{product.campaign}</dd></div><div><dt>Ubicación</dt><dd>{product.location}</dd></div><div><dt>Modalidad</dt><dd>{product.modality}</dd></div></dl>
        </div>
        {product.status === "Recibido" && <div className="reception-record"><strong>Recepción registrada</strong><span>{product.receivedQuantity} unidades · {product.receivedDate}</span>{product.observations && <p>{product.observations}</p>}</div>}
        {!isFinal && !receiving && !confirmCancel && <div className="tracking-actions">{isPending && <Button onClick={() => onUpdate(product.id, { status: "En coordinación" })}>Iniciar coordinación</Button>}{isCoordinating && <Button onClick={() => setReceiving(true)}>Marcar como recibido</Button>}<Button onClick={() => setConfirmCancel(true)} variant="outline">Cancelar oferta</Button></div>}
        {confirmCancel && <div className="tracking-confirm"><p>¿Confirmas la cancelación? Este registro ya no podrá avanzar a recibido.</p><Button onClick={() => { setConfirmCancel(false); onUpdate(product.id, { status: "Cancelado" }) }} variant="outline">Sí, cancelar</Button><Button onClick={() => setConfirmCancel(false)} variant="ghost">Volver</Button></div>}
        {receiving && (
          <div className="reception-form">
            <div><strong>Confirmar recepción</strong><span>Registra únicamente la cantidad efectivamente recibida.</span></div>
            <div className="reception-form__grid"><Field error={errors.receivedDate} label="Fecha de recepción *" name="receivedDate" onChange={updateField} type="date" value={values.receivedDate} /><Field error={errors.receivedQuantity} label="Cantidad recibida *" max={product.offeredQuantity} min="1" name="receivedQuantity" onChange={updateField} type="number" value={values.receivedQuantity} /><div><Textarea label="Observaciones" name="observations" onChange={updateField} value={values.observations} /></div></div>
            <div className="reception-form__actions"><Button onClick={confirmReception}>Confirmar como recibido</Button><Button onClick={() => setReceiving(false)} variant="ghost">Cancelar</Button></div>
          </div>
        )}
        <Button onClick={onClose} variant="ghost">Cerrar detalle</Button>
      </section>
    </div>
  )
}

export default function NgoDonationsReceived({ initialTab = "all", moneyDonations, products, onUpdateProduct }) {
  const [tab, setTab] = useState(initialTab)
  const [search, setSearch] = useState("")
  const [date, setDate] = useState("")
  const [campaign, setCampaign] = useState("")
  const [status, setStatus] = useState("")
  const [moneyDetail, setMoneyDetail] = useState(null)
  const [productDetail, setProductDetail] = useState(null)

  const campaigns = useMemo(() => [...new Set([...moneyDonations.map((item) => item.campaign), ...products.map((item) => item.campaign)])].filter(Boolean), [moneyDonations, products])
  const dates = useMemo(() => [...new Set([...moneyDonations.map((item) => item.date), ...products.map((item) => item.date)])].filter(Boolean), [moneyDonations, products])
  const statuses = useMemo(() => [...new Set([...moneyDonations.map((item) => item.status), ...products.map((item) => item.status)])], [moneyDonations, products])
  const term = search.trim().toLocaleLowerCase("es")
  const matchCommon = (item) => (!term || Object.values(item).some((value) => String(value).toLocaleLowerCase("es").includes(term))) && (!date || item.date === date) && (!campaign || item.campaign === campaign) && (!status || item.status === status)
  const filteredMoney = moneyDonations.filter(matchCommon)
  const filteredProducts = products.filter(matchCommon)
  const total = moneyDonations.reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const productsReceived = products.filter((item) => item.status === "Recibido").reduce((sum, item) => sum + Number(item.receivedQuantity || item.offeredQuantity || 0), 0)
  const pendingDeliveries = products.filter((item) => item.status === "Pendiente de coordinación" || item.status === "En coordinación").length

  const updateProduct = (productId, changes) => {
    onUpdateProduct(productId, changes)
    setProductDetail((current) => current?.id === productId ? { ...current, ...changes } : current)
  }

  return (
    <section className="received-module">
      <div className="ngo-section-heading"><div><span className="eyebrow">Resumen de registros</span><h2>Donaciones recibidas</h2><p>Consulta aportes asociados únicamente a la organización activa.</p></div></div>
      <div className="received-stats"><ReceivedStat detail="Importe registrado" label="Total monetario" value={formatPEN(total)} /><ReceivedStat detail="Registros monetarios" label="Cantidad de aportes" value={moneyDonations.length} /><ReceivedStat detail="Unidades confirmadas" label="Productos recibidos" value={productsReceived} /><ReceivedStat detail="Ofertas por coordinar" label="Entregas pendientes" value={pendingDeliveries} /></div>
      <div className="received-tabs" role="tablist">{[["all", "Todas"], ["money", "Monetarias"], ["products", "Productos"]].map(([id, label]) => <button aria-selected={tab === id} className={tab === id ? "active" : ""} key={id} onClick={() => setTab(id)} role="tab" type="button">{label}</button>)}</div>
      <div className="received-filters">
        <Field label="Buscar" onChange={(event) => setSearch(event.target.value)} placeholder="Código, donante, artículo o campaña" type="search" value={search} />
        <Select label="Fecha" onChange={(event) => setDate(event.target.value)} value={date}><option value="">Todas</option>{dates.map((item) => <option key={item}>{item}</option>)}</Select>
        <Select label="Campaña" onChange={(event) => setCampaign(event.target.value)} value={campaign}><option value="">Todas</option>{campaigns.map((item) => <option key={item}>{item}</option>)}</Select>
        <Select label="Estado" onChange={(event) => setStatus(event.target.value)} value={status}><option value="">Todos</option>{statuses.map((item) => <option key={item}>{item}</option>)}</Select>
      </div>
      {(tab === "all" || tab === "money") && <div className="received-section"><div><span className="eyebrow">Aportes en soles</span><h3>Donaciones monetarias</h3></div><MoneyTable donations={filteredMoney} onOpen={setMoneyDetail} /></div>}
      {(tab === "all" || tab === "products") && <div className="received-section"><div><span className="eyebrow">Aportes materiales</span><h3>Ofertas de productos</h3></div><ProductCards onOpen={setProductDetail} products={filteredProducts} /></div>}
      {moneyDetail && <MoneyDetail donation={moneyDetail} onClose={() => setMoneyDetail(null)} />}
      {productDetail && <ProductDetail onClose={() => setProductDetail(null)} onUpdate={updateProduct} product={productDetail} />}
    </section>
  )
}
