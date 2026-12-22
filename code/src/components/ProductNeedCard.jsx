import { Badge, Button, Card } from "./ui"

export default function ProductNeedCard({ need, onOpen }) {
  const pending = need.requested - need.received
  const progress = Math.round((need.received / need.requested) * 100)
  const counts = [
    { label: "Solicitados", value: need.requested },
    { label: "Recibidos", value: need.received },
    { label: "Pendientes", value: pending },
  ]

  return (
    <Card className="product-card">
      <div className="product-card__image">
        <img alt={need.alt} loading="lazy" src={need.image} />
        <Badge tone={need.urgency === "Alta" ? "accent" : "neutral"}>Prioridad {need.urgency.toLowerCase()}</Badge>
      </div>
      <div className="product-card__body">
        <span className="product-card__category">{need.category}</span>
        <h2>{need.name}</h2>
        <p>{need.description}</p>
        <div className="product-card__org">
          <span>{need.organization}</span>
          <small>{need.location}</small>
        </div>
        <dl className="product-card__counts">
          {counts.map(({ label, value }) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <div className="product-card__progress">
          <div aria-label={`${progress}% recibido`} aria-valuemax="100" aria-valuemin="0" aria-valuenow={progress} className="progress" role="progressbar">
            <span style={{ width: `${progress}%` }} />
          </div>
          <span>{progress}% cubierto · {need.unit}</span>
        </div>
        <Button onClick={() => onOpen(need)} variant="outline">Ver necesidad →</Button>
      </div>
    </Card>
  )
}
