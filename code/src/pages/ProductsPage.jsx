import { useAuth } from "../auth/AuthContext"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import ProductNeedCard from "../components/ProductNeedCard"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Field, Select } from "../components/ui"
import { productFilters } from "../data/products"
import "../products.css"

const emptyFilters = { search: "", category: "", condition: "", urgency: "" }
const urgencyOrder = { Alta: 3, Media: 2, Baja: 1 }

function ProductFilterSelect({ label, name, options, value, onChange }) {
  return (
    <Select label={label} name={name} onChange={onChange} value={value}>
      <option value="">Todos</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </Select>
  )
}

export default function ProductsPage() {
  const { productNeeds } = useAuth()
  const [draft, setDraft] = useState(emptyFilters)
  const [applied, setApplied] = useState(emptyFilters)
  const [sort, setSort] = useState("urgency")
  const [notice, setNotice] = useState("")
  const navigate = useNavigate()

  const results = useMemo(() => {
    const search = applied.search.trim().toLocaleLowerCase("es")
    return productNeeds
      .filter((need) => {
        const matchesSearch =
          !search ||
          need.name.toLocaleLowerCase("es").includes(search) ||
          need.organization.toLocaleLowerCase("es").includes(search) ||
          need.location.toLocaleLowerCase("es").includes(search)
        return (
          matchesSearch &&
          (!applied.category || need.category === applied.category) &&
          (!applied.condition || need.condition === applied.condition) &&
          (!applied.urgency || need.urgency === applied.urgency)
        )
      })
      .sort((first, second) => {
        if (sort === "pending") {
          return (second.requested - second.received) - (first.requested - first.received)
        }
        if (sort === "progress") {
          return second.received / second.requested - first.received / first.requested
        }
        return urgencyOrder[second.urgency] - urgencyOrder[first.urgency]
      })
  }, [applied, sort, productNeeds])

  const updateDraft = (event) => {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))
  }

  const applyFilters = (event) => {
    event.preventDefault()
    setApplied(draft)
  }

  const selectCategory = (category) => {
    setDraft((current) => ({ ...current, category }))
    setApplied((current) => ({ ...current, category }))
  }

  const clearFilters = () => {
    setDraft(emptyFilters)
    setApplied(emptyFilters)
    setSort("urgency")
  }

  return (
    <div className="app-shell">
      <Header onUnavailable={setNotice} />
      <main>
        <section className="products-hero">
          <div className="container products-hero__inner">
            <Badge tone="accent">Donaciones en especie</Badge>
            <h1>Dona algo que pueda cambiar una vida</h1>
            <p>Encuentra productos que necesitan las ONG locales y dales una nueva historia a través de tu aporte.</p>
            <div className="products-hero__summary">
              <strong>{productNeeds.length}</strong>
              <span>necesidades activas de ejemplo en distintas ciudades del Perú</span>
            </div>
          </div>
        </section>

        <section className="products-main">
          <div className="container">
            <form className="product-filters" onSubmit={applyFilters}>
              <Field
                label="Buscar una necesidad"
                name="search"
                onChange={updateDraft}
                placeholder="Producto, ONG o ubicación"
                type="search"
                value={draft.search}
              />
              <div className="product-filters__selects">
                <ProductFilterSelect label="Categoría" name="category" onChange={updateDraft} options={productFilters.categories} value={draft.category} />
                <ProductFilterSelect label="Estado solicitado" name="condition" onChange={updateDraft} options={productFilters.conditions} value={draft.condition} />
                <ProductFilterSelect label="Urgencia" name="urgency" onChange={updateDraft} options={productFilters.urgencies} value={draft.urgency} />
              </div>
              <div className="product-filters__actions">
                <Button type="submit">Aplicar filtros</Button>
                <Button onClick={clearFilters} variant="ghost">Limpiar</Button>
              </div>
            </form>

            <div className="product-categories" aria-label="Categorías de productos">
              <button className={!applied.category ? "active" : ""} onClick={() => selectCategory("")} type="button">Todas</button>
              {productFilters.categories.map((category) => (
                <button className={applied.category === category ? "active" : ""} key={category} onClick={() => selectCategory(category)} type="button">{category}</button>
              ))}
            </div>

            <div className="products-toolbar">
              <p><strong>{results.length}</strong> {results.length === 1 ? "necesidad encontrada" : "necesidades encontradas"}</p>
              <Select label="Ordenar por" onChange={(event) => setSort(event.target.value)} value={sort}>
                <option value="urgency">Mayor urgencia</option>
                <option value="pending">Mayor cantidad pendiente</option>
                <option value="progress">Mayor avance</option>
              </Select>
            </div>

            {results.length > 0 ? (
              <div className="products-grid">
                {results.map((need) => <ProductNeedCard key={need.id} need={need} onOpen={(item) => navigate(`/productos/${item.id}`)} />)}
              </div>
            ) : (
              <div className="products-empty">
                <span aria-hidden="true">○</span>
                <h2>No encontramos productos con esos criterios</h2>
                <p>Prueba otra categoría o limpia los filtros para descubrir todas las necesidades.</p>
                <Button onClick={clearFilters}>Ver todas las necesidades</Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
      {notice && <div aria-live="polite" className="toast" role="status"><span aria-hidden="true">i</span><p>{notice}</p><button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button></div>}
    </div>
  )
}
