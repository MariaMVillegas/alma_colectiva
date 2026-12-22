import { createContext, useContext, useEffect, useRef, useState } from "react"
import { api, authenticate, disconnect, session } from "../checkout"

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)
export const useOptionalAuth = useAuth
const empty = {
  user: null, productDonations: [], moneyDonations: [], favoriteCampaignIds: [],
  ngoCampaignsByOrganization: {}, ngoProductsByOrganization: {}, adminOrganizations: [],
  adminUsers: [], adminReports: [], adminHistory: [], monthlyEvolution: [], productDistribution: [],
}

async function accountData(user) {
  if (!user) return empty
  if (user.role === "donor") {
    const dashboard = await api("/me/dashboard")
    return { ...empty, ...dashboard }
  }
  if (user.role === "ngo") {
    const dashboard = await api("/ngo/dashboard")
    return {
      ...empty, user: { ...user, verificationStatus: dashboard.organization.status },
      moneyDonations: dashboard.moneyDonations.map(d => ({ ...d, donor: d.donorName || d.donor, method: d.paymentMethod || d.method })),
      monthlyEvolution: dashboard.monthlyEvolution,
      ngoCampaignsByOrganization: { [user.id]: dashboard.campaigns },
      ngoProductsByOrganization: { [user.id]: dashboard.products },
    }
  }
  const [dashboard, donations] = await Promise.all([api("/admin/dashboard"), api("/admin/donations")])
  return {
    ...empty, user, monthlyEvolution: dashboard.monthlyEvolution, productDistribution: dashboard.productDistribution,
    adminOrganizations: dashboard.organizations, adminUsers: dashboard.users,
    adminReports: dashboard.reports, adminHistory: dashboard.history,
    ngoCampaignsByOrganization: Object.groupBy(dashboard.campaigns, campaign => campaign.organizationId),
    moneyDonations: donations.filter(item => item.donationType === "money"),
    productDonations: donations.filter(item => item.donationType === "product"),
  }
}

async function publicData() {
  const [campaigns, productNeeds, organizations] = await Promise.all([
    api("/campaigns"), api("/product-needs"), api("/organizations"),
  ])
  return {
    campaignCatalog: campaigns.filter(item => !item.ngoManaged),
    publicNgoCampaigns: campaigns.filter(item => item.ngoManaged),
    productNeeds,
    organizations: organizations.map(org => ({
      ...org, focus: org.category, initials: org.name.split(" ").slice(0, 2).map(word => word[0]).join(""),
    })),
    progress: Object.fromEntries(campaigns.map(item => [item.id, item.testRaised || 0])),
  }
}

export function AuthProvider({ children }) {
  const [catalog, setCatalog] = useState(null)
  const [data, setData] = useState(empty)
  const [error, setError] = useState("")
  const [moneyDonationDraft, setMoneyDonationDraft] = useState(null)
  const version = useRef(0)

  function reset() {
    version.current++
    setData(empty)
    setMoneyDonationDraft(null)
  }

  async function refresh() {
    const id = ++version.current
    const user = session() ? await api("/auth/me") : null
    const [next, publicLists] = await Promise.all([accountData(user), publicData()])
    if (id !== version.current) return
    setCatalog(publicLists)
    setData(next)
    setError("")
  }

  useEffect(() => {
    function load() {
      refresh().catch(cause => {
        if (cause.status === 401) {
          reset()
          publicData().then(setCatalog).catch(e => setError(e.message))
        }
        setError(cause.message)
      })
    }
    load()
    window.addEventListener("session-ended", reset)
    window.addEventListener("checkout-updated", load)
    window.addEventListener("focus", load)
    return () => {
      version.current++
      window.removeEventListener("session-ended", reset)
      window.removeEventListener("checkout-updated", load)
      window.removeEventListener("focus", load)
    }
  }, [])

  async function signIn(path, fields) {
    const user = await authenticate(path, fields)
    const id = ++version.current
    setData({ ...empty, user })
    setError("")
    try {
      const account = await accountData(user)
      if (id === version.current) setData(account)
    } catch (cause) {
      setError("Cuenta autenticada. No se pudo cargar el panel. " + cause.message)
    }
    return user
  }

  function logout() {
    reset()
    disconnect()?.catch(() => setError("La sesión se cerró en este navegador. El servidor no confirmó el cierre."))
  }

  async function save(path, body, method = "PATCH") {
    setError("")
    const token = session()?.token
    try {
      const saved = await api(path, body, method)
      if (token !== session()?.token) return null
      try {
        await refresh()
      } catch (cause) {
        setError("Cambio guardado. No se pudo actualizar la vista. " + cause.message)
      }
      return saved ?? true
    } catch (cause) {
      setError(cause.message)
      return null
    }
  }

  const profile = fields => save("/me/profile", fields)
  const value = {
    ...data, ...catalog, moneyDonations: data.moneyDonations.filter(item => !item.isTest),
    moneyDonationDraft, setMoneyDonationDraft, logout,
    login: (email, password) => signIn("/auth/login", { email: email.trim(), password }),
    registerDonor: fields => signIn("/auth/register/donor", fields),
    registerNgo: fields => signIn("/auth/register/ngo", fields),
    updateProfile: profile, updateNgoProfile: profile,
    addProductDonation: fields => save("/product-donations", fields, "POST"),
    cancelProductDonation: id => save("/me/product-donations/" + id + "/cancel", {}),
    toggleFavoriteCampaign: id => save("/me/favorites/" + id, {}, data.favoriteCampaignIds.includes(id) ? "DELETE" : "PUT"),
    saveNgoCampaign: (_, campaign) => campaign.id
      ? save("/ngo/campaigns/" + campaign.id, campaign, "PUT")
      : save("/ngo/campaigns", campaign, "POST"),
    closeNgoCampaign: (_, id) => save("/ngo/campaigns/" + id + "/close", {}),
    updateNgoReceivedProduct: (_, id, changes) => save("/ngo/product-donations/" + id, changes),
    reviewOrganization: (id, status, reason) => save("/admin/organizations/" + id, { status, reason }),
    reviewCampaign: (_, id, status, reason) => save("/admin/campaigns/" + id, { status, reason }),
    updateAdminUserStatus: (id, status) => save("/admin/users/" + id, { status }),
    updateModerationReport: (id, status, note) => save("/admin/reports/" + id, { status, note }),
  }
  if (!catalog) return <main className="container" role="status">{error || "Cargando…"}
    {error && <button className="button button--primary" onClick={() => window.location.reload()}>Reintentar</button>}
  </main>
  return <AuthContext.Provider value={value}>
    {children}
    {error && <div className="toast" role="alert">{error}<button onClick={() => setError("")} aria-label="Cerrar">×</button></div>}
  </AuthContext.Provider>
}
