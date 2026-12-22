import { TestProgress } from "../components/CheckoutHistory"
import { Badge, Button, Card } from "./ui"
import { formatPEN } from "../utils/currency"

function CardIcon({ name }) {
  const paths = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    location: <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
    package: <path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7m-9 4v10" />,
  }
  return <svg aria-hidden="true" className="icon" fill="none" viewBox="0 0 24 24">{paths[name]}</svg>
}

export default function CampaignCatalogCard({ campaign, onOpen }) {
  const isProduct = campaign.type === "Productos"
  const received = isProduct
    ? campaign.requestedItems.reduce((total, item) => total + item.received, 0)
    : campaign.raised
  const goal = isProduct
    ? campaign.requestedItems.reduce((total, item) => total + item.needed, 0)
    : campaign.goal
  const progress = Math.min(100, Math.round((received / goal) * 100))

  return (
    <Card className="catalog-card">
      <div className="catalog-card__media">
        <img alt={campaign.alt} loading="lazy" src={campaign.image} />
        <div className="catalog-card__badges">
          <Badge tone="accent">{campaign.category}</Badge>
          <Badge>{campaign.type}</Badge>
        </div>
      </div>
      <div className="catalog-card__content">
        <div className="catalog-card__meta">
          <span>{campaign.organization}</span>
          <span><CardIcon name="location" />{campaign.location}</span>
        </div>
        <h2>{campaign.title}</h2>
        <p>{campaign.description}</p>

        {isProduct ? (
          <div className="catalog-card__needs">
            <span className="catalog-card__section-label"><CardIcon name="package" /> Artículos solicitados</span>
            {campaign.requestedItems.map((item) => (
              <div className="need-row" key={item.name}>
                <span>{item.name}</span>
                <strong>{item.needed - item.received} pendientes</strong>
              </div>
            ))}
          </div>
        ) : (
          <div className="catalog-card__amounts">
            <span><strong>{formatPEN(campaign.raised)}</strong> recaudados</span>
            <span>Meta: {formatPEN(campaign.goal)}</span>
          </div>
        )}

        <TestProgress campaign={campaign} />
        <div className="catalog-card__progress">
          <div aria-label={`${progress}% completado`} aria-valuemax="100" aria-valuemin="0" aria-valuenow={progress} className="progress" role="progressbar">
            <span style={{ width: `${progress}%` }} />
          </div>
          <div><span>{progress}% completado</span><span className={`status status--${campaign.status === "Finalizada" ? "closed" : "open"}`}>{campaign.status}</span></div>
        </div>
        <Button onClick={() => onOpen(campaign)} variant="outline">
          Ver campaña <CardIcon name="arrow" />
        </Button>
      </div>
    </Card>
  )
}
