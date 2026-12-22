import { useEffect, useState } from "react"
import { api, session } from "../checkout"
import { useAuth } from "../auth/AuthContext"
import { formatPEN } from "../utils/currency"
import { Badge, Button } from "./ui"
import "../money-donation.css"

export function TestProgress({ campaign }) {
  const { progress } = useAuth()
  const amount = progress[campaign.id]
  if (!amount) return null
  const percentage = campaign.goal ? " · " + (amount * 100 / campaign.goal).toFixed(1) + "% de la meta" : ""
  return <small>Pruebas de Mercado Pago: {formatPEN(amount)}{percentage}</small>
}

export default function CheckoutHistory() {
  const { user } = useAuth()
  const connected = Boolean(session())
  const [rows, setRows] = useState([])
  const [error, setError] = useState("")
  useEffect(() => {
    if (!connected) return
    let active = true
    async function load() {
      try {
        const data = await api("/checkout/history")
        if (active) {
          setRows(data)
          setError("")
        }
      } catch (cause) {
        if (active) setError(cause.message)
      }
    }
    load()
    const timer = setInterval(load, 30000)
    window.addEventListener("focus", load)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener("focus", load)
    }
  }, [connected, user.id])

  const total = rows.filter((row) => row.result === "approved").reduce((sum, row) => sum + row.amount, 0)
  return (
    <section className="payment-summary-card mb-6" aria-label="Mercado Pago de prueba">
      <Badge tone="accent">Mercado Pago · Pruebas</Badge>
      {!connected ? <p>Inicia sesión con tu correo y contraseña para consultar las operaciones de prueba.</p> :
        <>
          <h3>{formatPEN(total)} en pagos de prueba aprobados</h3>
          <p>Estos aportes se excluyen de la recaudación real.</p>
          {error && <p role="alert">{error}</p>}
          <dl>{rows.map((row) => (
            <div key={row.id}>
              <dt>{row.campaign}<br /><small>{row.date} · {row.organization}</small></dt>
              <dd>{formatPEN(row.amount)} · {row.status}
                {row.draftId && <Button variant="ghost" to={"/donar/comprobante/" + row.draftId}>Ver estado</Button>}
              </dd>
            </div>
          ))}</dl>
        </>}
    </section>
  )
}
