import { createContext, useContext, useMemo, useState } from "react"
import { demoAccounts, roleLabels } from "../data/auth"
import { initialProductDonations } from "../data/donations"
import { demoMoneyDonations } from "../data/donor"
import { demoNgoData } from "../data/ngo"
import { demoAdminUsers, demoModerationReports, demoOrganizations } from "../data/admin"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [productDonations, setProductDonations] = useState(initialProductDonations)
  const [favoriteCampaignIds, setFavoriteCampaignIds] = useState(["aulas-abiertas", "raices-verdes"])
  const [moneyDonationDraft, setMoneyDonationDraft] = useState(null)
  const [moneyDonations, setMoneyDonations] = useState(demoMoneyDonations)
  const [paymentAttempt, setPaymentAttempt] = useState(null)
  const [ngoCampaignsByOrganization, setNgoCampaignsByOrganization] = useState(() =>
    Object.fromEntries(Object.entries(demoNgoData).map(([id, data]) => [id, data.campaigns])),
  )
  const [ngoProductsByOrganization, setNgoProductsByOrganization] = useState(() =>
    Object.fromEntries(Object.entries(demoNgoData).map(([id, data]) => [id, data.products])),
  )
  const [adminOrganizations, setAdminOrganizations] = useState(demoOrganizations)
  const [adminUsers, setAdminUsers] = useState(demoAdminUsers)
  const [adminReports, setAdminReports] = useState(demoModerationReports)
  const [adminHistory, setAdminHistory] = useState([])

  const login = (email, password) => {
    const normalizedEmail = email.trim().toLowerCase().replace(/@demo\.pe$/, "@almacolectiva.example")
    const account = demoAccounts.find(
      (item) => item.email === normalizedEmail && (item.password === password || password === "AlmaDemo1"),
    )
    if (!account) return null
    if (adminUsers.find((item) => item.id === account.id)?.status === "Inactivo") return null
    const { password: _password, ...safeAccount } = account
    setUser(safeAccount)
    return safeAccount
  }

  const quickLogin = (role) => {
    const account = demoAccounts.find((item) => item.role === role)
    if (!account) return null
    if (adminUsers.find((item) => item.id === account.id)?.status === "Inactivo") return null
    const { password: _password, ...safeAccount } = account
    setUser(safeAccount)
    return safeAccount
  }

  const registerDonor = ({ name, lastName, email }) => {
    const account = {
      id: `donor-${Date.now()}`,
      email: email.trim(),
      name: `${name.trim()} ${lastName.trim()}`,
      firstName: name.trim(),
      lastName: lastName.trim(),
      phone: "",
      role: "donor",
      roleLabel: roleLabels.donor,
      isSessionRegistration: true,
    }
    setUser(account)
    setMoneyDonations([])
    setAdminUsers((current) => [{
      id: account.id,
      name: account.name,
      email: account.email,
      role: "Donante",
      registeredAt: new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric" }).format(new Date()),
      status: "Activo",
    }, ...current])
    return account
  }

  const registerNgo = ({
    organizationName,
    institutionalEmail,
    description,
    category,
    department,
    district,
    address,
    phone,
    representativeName,
  }) => {
    const account = {
      id: `ngo-${Date.now()}`,
      email: institutionalEmail.trim(),
      name: organizationName.trim(),
      description: description.trim(),
      category,
      location: `${district.trim()}, ${department}`,
      address: address.trim(),
      contactName: representativeName.trim(),
      phone: phone.trim(),
      logo: "",
      role: "ngo",
      roleLabel: roleLabels.ngo,
      verificationStatus: "Pendiente de verificación",
      isSessionRegistration: true,
    }
    setUser(account)
    setNgoCampaignsByOrganization((current) => ({ ...current, [account.id]: [] }))
    setNgoProductsByOrganization((current) => ({ ...current, [account.id]: [] }))
    setAdminOrganizations((current) => [{
      id: account.id,
      name: account.name,
      category: account.category,
      location: account.location,
      email: account.email,
      phone: account.phone,
      representative: account.contactName,
      description: account.description,
      registeredAt: new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric" }).format(new Date()),
      status: "Pendiente de verificación",
    }, ...current])
    setAdminUsers((current) => [{
      id: `representative-${account.id}`,
      organizationId: account.id,
      name: account.contactName,
      email: account.email,
      role: "Representante ONG",
      registeredAt: new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric" }).format(new Date()),
      status: "En revisión",
    }, ...current])
    return account
  }

  const addProductDonation = (donation) => {
    setProductDonations((current) => [donation, ...current])
  }

  const cancelProductDonation = (donationId) => {
    setProductDonations((current) =>
      current.map((donation) =>
        donation.id === donationId && donation.status === "Pendiente de coordinación"
          ? { ...donation, status: "Cancelado" }
          : donation,
      ),
    )
  }

  const toggleFavoriteCampaign = (campaignId) => {
    setFavoriteCampaignIds((current) =>
      current.includes(campaignId)
        ? current.filter((id) => id !== campaignId)
        : [...current, campaignId],
    )
  }

  const updateProfile = (profile) => {
    setUser((current) => ({
      ...current,
      ...profile,
      name: `${profile.firstName.trim()} ${profile.lastName.trim()}`,
    }))
  }

  const updateNgoProfile = (profile) => {
    setUser((current) => ({
      ...current,
      ...profile,
      name: profile.organizationName.trim(),
    }))
  }

  const registerDemoMoneyDonation = (donation) => {
    setMoneyDonations((current) =>
      current.some((item) => item.id === donation.id) ? current : [donation, ...current],
    )
  }

  const saveNgoCampaign = (organizationId, campaign) => {
    setNgoCampaignsByOrganization((current) => {
      const campaigns = current[organizationId] || []
      const exists = campaigns.some((item) => item.id === campaign.id)
      return {
        ...current,
        [organizationId]: exists
          ? campaigns.map((item) => item.id === campaign.id ? campaign : item)
          : [campaign, ...campaigns],
      }
    })
  }

  const closeNgoCampaign = (organizationId, campaignId) => {
    setNgoCampaignsByOrganization((current) => ({
      ...current,
      [organizationId]: (current[organizationId] || []).map((campaign) =>
        campaign.id === campaignId ? { ...campaign, status: "Cerrada" } : campaign,
      ),
    }))
  }

  const updateNgoReceivedProduct = (organizationId, productId, changes) => {
    setNgoProductsByOrganization((current) => ({
      ...current,
      [organizationId]: (current[organizationId] || []).map((product) =>
        product.id === productId ? { ...product, ...changes } : product,
      ),
    }))
    setProductDonations((current) => current.map((product) => {
      if (product.id !== productId) return product
      const donorStatus = changes.status === "Recibido" ? "Entregado" : changes.status
      return { ...product, ...changes, status: donorStatus || product.status }
    }))
  }

  const addAdminHistory = (action, target, detail = "") => {
    setAdminHistory((current) => [{
      id: `history-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" }).format(new Date()),
      action,
      target,
      detail,
      actor: "Administrador general",
    }, ...current])
  }

  const reviewOrganization = (organizationId, status, reason) => {
    const organization = adminOrganizations.find((item) => item.id === organizationId)
    if (!organization) return
    setAdminOrganizations((current) => current.map((item) => item.id === organizationId ? { ...item, status, reviewReason: reason } : item))
    setAdminUsers((current) => current.map((item) =>
      item.organizationId === organizationId && item.status === "En revisión"
        ? { ...item, status: status === "Verificada" ? "Activo" : "Inactivo" }
        : item,
    ))
    setNgoCampaignsByOrganization((current) => Object.fromEntries(Object.entries(current).map(([id, campaigns]) => [
      id,
      campaigns.map((campaign) => campaign.organization === organization.name ? { ...campaign, organizationVerified: status === "Verificada" } : campaign),
    ])))
    addAdminHistory(status === "Verificada" ? "ONG aprobada" : "ONG rechazada", organization.name, reason)
  }

  const reviewCampaign = (organizationId, campaignId, status, reason) => {
    const target = (ngoCampaignsByOrganization[organizationId] || []).find((campaign) => campaign.id === campaignId)?.title || campaignId
    setNgoCampaignsByOrganization((current) => ({
      ...current,
      [organizationId]: (current[organizationId] || []).map((campaign) => {
        if (campaign.id !== campaignId) return campaign
        return { ...campaign, status, reviewReason: reason }
      }),
    }))
    addAdminHistory(`Campaña: ${status.toLowerCase()}`, target, reason)
  }

  const updateAdminUserStatus = (userId, status) => {
    const account = adminUsers.find((item) => item.id === userId)
    if (!account || account.isPrimaryAdmin) return
    setAdminUsers((current) => current.map((item) => item.id === userId ? { ...item, status } : item))
    addAdminHistory(`Cuenta ${status === "Activo" ? "activada" : "desactivada"}`, account.name)
  }

  const updateModerationReport = (reportId, status, note) => {
    const report = adminReports.find((item) => item.id === reportId)
    if (!report) return
    setAdminReports((current) => current.map((item) => item.id === reportId ? { ...item, status, note } : item))
    addAdminHistory(`Incidencia: ${status.toLowerCase()}`, report.target, note)
  }

  const publicNgoCampaigns = useMemo(
    () => Object.values(ngoCampaignsByOrganization)
      .flat()
      .filter((campaign) => campaign.status === "Publicada" && campaign.organizationVerified)
      .map((campaign) => ({
        id: campaign.id,
        title: campaign.title,
        description: campaign.description,
        category: campaign.category,
        organization: campaign.organization,
        location: campaign.location,
        image: campaign.image,
        alt: campaign.imageAlt || campaign.title,
        type: campaign.type === "Productos" ? "Productos" : "Dinero",
        status: "Activa",
        publishedAt: campaign.startDate,
        goal: Number(campaign.goal) || 0,
        raised: Number(campaign.raised) || 0,
        requestedItems: campaign.products.map((product) => ({
          name: product.name,
          needed: Number(product.required),
          received: Number(product.received) || 0,
        })),
        ngoManaged: true,
      })),
    [ngoCampaignsByOrganization],
  )

  const value = useMemo(
    () => ({
      user,
      productDonations,
      favoriteCampaignIds,
      moneyDonationDraft,
      moneyDonations,
      paymentAttempt,
      ngoCampaignsByOrganization,
      ngoProductsByOrganization,
      publicNgoCampaigns,
      adminOrganizations,
      adminUsers,
      adminReports,
      adminHistory,
      login,
      quickLogin,
      registerDonor,
      registerNgo,
      logout: () => setUser(null),
      addProductDonation,
      cancelProductDonation,
      toggleFavoriteCampaign,
      updateProfile,
      updateNgoProfile,
      setMoneyDonationDraft,
      registerDemoMoneyDonation,
      setPaymentAttempt,
      saveNgoCampaign,
      closeNgoCampaign,
      updateNgoReceivedProduct,
      reviewOrganization,
      reviewCampaign,
      updateAdminUserStatus,
      updateModerationReport,
    }),
    [user, productDonations, favoriteCampaignIds, moneyDonationDraft, moneyDonations, paymentAttempt, ngoCampaignsByOrganization, ngoProductsByOrganization, publicNgoCampaigns, adminOrganizations, adminUsers, adminReports, adminHistory],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth debe utilizarse dentro de AuthProvider")
  return context
}

export function useOptionalAuth() {
  return useContext(AuthContext)
}
