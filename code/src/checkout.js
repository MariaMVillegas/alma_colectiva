const origin = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "")
const base = origin.endsWith("/api") ? origin : origin + "/api"
const key = "alma.api.session"

export function session() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null")
    if (saved?.token && Date.parse(saved.expiresAt) > Date.now()) return saved
  } catch { /* Una sesión ilegible no autentica al visitante. */ }
  return null
}

export async function api(path, body, method = body ? "POST" : "GET") {
  if (!origin) throw new Error("Falta configurar VITE_API_URL.")
  const token = session()?.token
  let response
  try {
    response = await fetch(base + path, {
      method, cache: "no-store",
      headers: {
        ...(token && { Authorization: "Bearer " + token }),
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    })
  } catch {
    throw new Error("No se pudo contactar con el servidor. Comprueba la conexión antes de reintentar.")
  }
  if (response.status === 204) return
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("La API no devolvió una respuesta válida.")
  }
  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401 && token && token === session()?.token && path !== "/auth/login") {
      sessionStorage.removeItem(key)
      window.dispatchEvent(new Event("session-ended"))
    }
    const message = response.status >= 500 ? "El servidor no pudo confirmar la operación." : data.error?.message
    throw Object.assign(new Error(message || "No se pudo completar la operación."), { status: response.status })
  }
  return data
}

export async function authenticate(path, fields) {
  const { token, expiresAt, user } = await api(path, fields)
  if (!token || !user?.id || !(Date.parse(expiresAt) > Date.now())) throw new Error("Sesión inválida.")
  sessionStorage.setItem(key, JSON.stringify({ token, expiresAt }))
  return user
}

export function disconnect() {
  const request = session() && api("/auth/logout", {})
  sessionStorage.removeItem(key)
  return request
}

export async function startCheckout(draft) {
  const saved = await api("/money-donation-drafts", draft)
  const attempt = await api("/payment-attempts", { draftId: saved.draftId })
  const url = new URL(attempt.checkoutUrl)
  if (url.protocol !== "https:" || !/(^|\.)mercadopago\.com\.pe$/.test(url.hostname)) {
    throw new Error("El destino de pago no es válido.")
  }
  return url.href
}
