import { useEffect, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import CampaignCatalogCard from "../components/CampaignCatalogCard"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Field, Select } from "../components/ui"
import { campaignFilters } from "../data/campaigns"
import { useAuth } from "../auth/AuthContext"
import "../campaigns.css"

const emptyFilters = {
  search: "",
  category: "",
  location: "",
  type: "",
  status: "",
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" className="icon" fill="none" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  )
}

function FilterSelect({ label, name, options, value, onChange }) {
  return (
    <Select label={label} name={name} onChange={onChange} value={value}>
      <option value="">Todas</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </Select>
  )
}

export default function CampaignsPage() {
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get("categoria") || ""
  const [draft, setDraft] = useState({ ...emptyFilters, category: initialCategory })
  const [applied, setApplied] = useState({ ...emptyFilters, category: initialCategory })
  const [sort, setSort] = useState("recent")
  const [notice, setNotice] = useState("")
  const navigate = useNavigate()
  const { campaignCatalog, publicNgoCampaigns } = useAuth()
  const allCampaigns = useMemo(() => [...campaignCatalog, ...publicNgoCampaigns.filter((campaign) => !campaignCatalog.some((item) => item.id === campaign.id))], [campaignCatalog, publicNgoCampaigns])
  const availableFilters = useMemo(() => ({
    categories: [...new Set([...campaignFilters.categories, ...allCampaigns.map((campaign) => campaign.category)])],
    locations: [...new Set([...campaignFilters.locations, ...allCampaigns.map((campaign) => campaign.location)])],
    types: [...new Set([...campaignFilters.types, ...allCampaigns.map((campaign) => campaign.type)])],
    statuses: [...new Set([...campaignFilters.statuses, ...allCampaigns.map((campaign) => campaign.status)])],
  }), [allCampaigns])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(""), 5000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const filteredCampaigns = useMemo(() => {
    const normalizedSearch = applied.search.trim().toLocaleLowerCase("es")
    return allCampaigns
      .filter((campaign) => {
        const matchesSearch =
          !normalizedSearch ||
          campaign.title.toLocaleLowerCase("es").includes(normalizedSearch) ||
          campaign.organization.toLocaleLowerCase("es").includes(normalizedSearch)
        return (
          matchesSearch &&
          (!applied.category || campaign.category === applied.category) &&
          (!applied.location || campaign.location === applied.location) &&
          (!applied.type || campaign.type === applied.type) &&
          (!applied.status || campaign.status === applied.status)
        )
      })
      .sort((first, second) => {
        if (sort === "progress") {
          const getProgress = (campaign) => {
            if (campaign.type === "Productos") {
              const received = campaign.requestedItems.reduce((total, item) => total + item.received, 0)
              const needed = campaign.requestedItems.reduce((total, item) => total + item.needed, 0)
              return received / needed
            }
            return campaign.raised / campaign.goal
          }
          return getProgress(second) - getProgress(first)
        }
        return new Date(second.publishedAt) - new Date(first.publishedAt)
      })
  }, [allCampaigns, applied, sort])

  const updateDraft = (event) => {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))
  }

  const applyFilters = (event) => {
    event.preventDefault()
    setApplied(draft)
    navigate("/campanas", { replace: true })
  }

  const clearFilters = () => {
    setDraft(emptyFilters)
    setApplied(emptyFilters)
    setSort("recent")
    navigate("/campanas", { replace: true })
  }

  const openCampaign = (campaign) => {
    navigate(`/campanas/${campaign.id}`)
  }

  return (
    <div className="app-shell">
      <Header onUnavailable={setNotice} />
      <main>
        <section className="catalog-hero">
          <div className="container catalog-hero__inner">
            <div>
              <Badge tone="accent">Campañas del catálogo</Badge>
              <h1>Encuentra una causa para transformar vidas</h1>
              <p>Explora iniciativas locales, conoce sus necesidades y elige cómo quieres sumar.</p>
            </div>
            <div className="catalog-count">
              <strong>{allCampaigns.length}</strong>
              <span>campañas disponibles</span>
              <small>En el catálogo</small>
            </div>
          </div>
        </section>

        <section className="catalog-main">
          <div className="container">
            <form className="filter-panel" onSubmit={applyFilters}>
              <div className="filter-panel__search">
                <SearchIcon />
                <Field
                  label="Buscar campañas"
                  name="search"
                  onChange={updateDraft}
                  placeholder="Nombre de campaña u organización"
                  type="search"
                  value={draft.search}
                />
              </div>
              <div className="filter-panel__selects">
                <FilterSelect label="Categoría" name="category" onChange={updateDraft} options={availableFilters.categories} value={draft.category} />
                <FilterSelect label="Ubicación" name="location" onChange={updateDraft} options={availableFilters.locations} value={draft.location} />
                <FilterSelect label="Tipo de donación" name="type" onChange={updateDraft} options={availableFilters.types} value={draft.type} />
                <FilterSelect label="Estado" name="status" onChange={updateDraft} options={availableFilters.statuses} value={draft.status} />
              </div>
              <div className="filter-panel__actions">
                <Button type="submit">Aplicar filtros</Button>
                <Button onClick={clearFilters} variant="ghost">Limpiar filtros</Button>
              </div>
            </form>

            <div className="catalog-toolbar">
              <p><strong>{filteredCampaigns.length}</strong> {filteredCampaigns.length === 1 ? "campaña encontrada" : "campañas encontradas"}</p>
              <Select label="Ordenar por" onChange={(event) => setSort(event.target.value)} value={sort}>
                <option value="recent">Más recientes</option>
                <option value="progress">Mayor progreso</option>
              </Select>
            </div>

            {filteredCampaigns.length > 0 ? (
              <div className="catalog-grid">
                {filteredCampaigns.map((campaign) => (
                  <CampaignCatalogCard campaign={campaign} key={campaign.id} onOpen={openCampaign} />
                ))}
              </div>
            ) : (
              <div className="empty-results">
                <span><SearchIcon /></span>
                <h2>No encontramos una causa con esos filtros</h2>
                <p>Prueba con otros criterios o vuelve a explorar todas las campañas disponibles.</p>
                <Button onClick={clearFilters}>Ver todas las campañas</Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
      {notice && (
        <div aria-live="polite" className="toast" role="status">
          <span aria-hidden="true">i</span>
          <p>{notice}</p>
          <button aria-label="Cerrar mensaje" onClick={() => setNotice("")} type="button">×</button>
        </div>
      )}
    </div>
  )
}
