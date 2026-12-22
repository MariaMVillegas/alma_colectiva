import { useEffect, useRef } from "react"
import { useParams } from "react-router"
import { useAuth } from "../auth/AuthContext"
import { Header, Footer } from "../components/Layout"
import { Badge, Button, Card } from "../components/ui"
import { campaignCatalog } from "../data/campaigns"
import { organizations } from "../data/home"

export default function OrganizationPage() {
  const { organizationId } = useParams()
  const { publicNgoCampaigns } = useAuth()
  const organization = organizations.find((item) => item.id === organizationId)
  const campaigns = organization
    ? [...campaignCatalog, ...publicNgoCampaigns].filter((item) => item.organization === organization.name && item.status !== "Finalizada")
    : []
  const heading = useRef(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
    heading.current?.focus({ preventScroll: true })
  }, [organizationId])

  return (
    <div className="app-shell">
      <Header />
      <main>
        <section className="bg-(--sand) py-8 sm:py-12">
          <div className="container">
            <Button className="mb-6" to="/#organizaciones" variant="outline">← Volver a organizaciones</Button>
            {organization && (
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-(--mauve) font-(family-name:--serif) text-xl text-(--on-mauve)">{organization.initials}</span>
                <Badge tone="success">{organization.focus}</Badge>
              </div>
            )}
            <h1 className="m-0 font-(family-name:--serif) text-[clamp(2rem,5vw,3.75rem)] leading-tight font-medium" ref={heading} tabIndex={-1}>{organization?.name || "Organización no encontrada"}</h1>
            <p className="mt-3 mb-0 max-w-[58ch] text-base text-(--text-secondary)">{organization?.description || "La ficha que buscas no está disponible. Puedes volver al listado de organizaciones."}</p>
          </div>
        </section>
        {organization && (
          <section aria-labelledby="organization-campaigns" className="container py-8 sm:py-12">
            <h2 className="mt-0 mb-5 font-(family-name:--serif) text-[clamp(1.5rem,3vw,2.125rem)] leading-tight font-medium" id="organization-campaigns">Campañas de la organización</h2>
            {campaigns.length ? (
              <div className="grid gap-4">
                {campaigns.map((campaign) => (
                  <Card className="flex min-w-0 flex-wrap items-center justify-between gap-4 p-5" key={campaign.id}>
                    <div className="min-w-0 grow basis-72">
                      <Badge tone="accent">{campaign.category}</Badge>
                      <h3 className="mt-2 mb-1 text-xl font-semibold wrap-anywhere">{campaign.title}</h3>
                      <p className="m-0 text-base text-(--text-secondary) wrap-anywhere">{campaign.description}</p>
                    </div>
                    <Button aria-label={`Ver campaña: ${campaign.title}`} to={`/campanas/${campaign.id}`} variant="outline">Ver campaña</Button>
                  </Card>
                ))}
              </div>
            ) : <p className="m-0 text-base text-(--text-secondary)">Esta organización no tiene campañas activas en el catálogo.</p>}
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
