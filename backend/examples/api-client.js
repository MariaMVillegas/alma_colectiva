// Cliente opcional. No está instalado ni importado en tu frontend original.
// Funciona en navegador con fetch. Conserva el token en memoria.
export function createAlmaApi(baseUrl = 'http://localhost:3001/api') {
  let token = '';
  async function request(path, method = 'GET', data) {
    const response = await fetch(baseUrl + path, {
      method,
      headers: { ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (response.status === 204) return null;
    const payload = await response.json();
    if (!response.ok) throw Object.assign(new Error(payload.error?.message || 'No se pudo completar la petición.'), { status: response.status });
    return payload;
  }
  const key = encodeURIComponent;
  async function authenticate(path, body) { const result = await request(path, 'POST', body); token = result.token; return result.user; }
  return {
    request,
    home: () => request('/home'),
    catalogs: () => request('/catalogs'),
    campaigns: (filters = {}) => request('/campaigns?' + new URLSearchParams(filters)),
    campaign: id => request(`/campaigns/${key(id)}`),
    updates: id => request(`/campaigns/${key(id)}/updates`),
    productNeeds: (filters = {}) => request('/product-needs?' + new URLSearchParams(filters)),
    productNeed: id => request(`/product-needs/${key(id)}`),
    organizations: () => request('/organizations'),
    login: (email, password) => authenticate('/auth/login', { email, password }),
    registerDonor: values => authenticate('/auth/register/donor', values),
    registerNgo: values => authenticate('/auth/register/ngo', values),
    forgotPassword: email => request('/auth/forgot-password','POST',{ email }),
    me: () => request('/auth/me'),
    logout: async () => { try { await request('/auth/logout','POST',{}); } finally { token = ''; } },
    updateProfile: profile => request('/me/profile','PATCH',profile),
    updateNgoProfile: profile => request('/me/profile','PATCH',profile),
    favorites: () => request('/me/favorites'),
    addFavorite: id => request(`/me/favorites/${key(id)}`,'PUT',{}),
    removeFavorite: id => request(`/me/favorites/${key(id)}`,'DELETE'),
    productDonations: () => request('/me/product-donations'),
    addProductDonation: donation => request('/product-donations','POST',donation),
    cancelProductDonation: id => request(`/me/product-donations/${key(id)}/cancel`,'PATCH',{}),
    moneyDonations: () => request('/me/money-donations'),
    saveMoneyDraft: draft => request('/money-donation-drafts','POST',draft),
    moneyDraft: () => request('/me/money-donation-draft'),
    simulatePayment: values => request('/payment-attempts','POST',values),
    paymentAttempt: id => request(`/payment-attempts/${key(id)}`),
    donorDashboard: () => request('/me/dashboard'),
    ngoDashboard: () => request('/ngo/dashboard'),
    ngoCampaigns: () => request('/ngo/campaigns'),
    createNgoCampaign: campaign => request('/ngo/campaigns','POST',campaign),
    updateNgoCampaign: campaign => request(`/ngo/campaigns/${key(campaign.id)}`,'PUT',campaign),
    closeNgoCampaign: id => request(`/ngo/campaigns/${key(id)}/close`,'PATCH',{}),
    deleteNgoDraft: id => request(`/ngo/campaigns/${key(id)}`,'DELETE'),
    ngoProducts: () => request('/ngo/product-donations'),
    ngoMoney: () => request('/ngo/money-donations'),
    updateNgoReceivedProduct: (id,changes) => request(`/ngo/product-donations/${key(id)}`,'PATCH',changes),
    adminDashboard: () => request('/admin/dashboard'),
    adminOrganizations: () => request('/admin/organizations'),
    adminCampaigns: () => request('/admin/campaigns'),
    adminUsers: () => request('/admin/users'),
    adminReports: () => request('/admin/reports'),
    adminHistory: () => request('/admin/history'),
    reviewOrganization: (id,status,reason='') => request(`/admin/organizations/${key(id)}`,'PATCH',{status,reason}),
    reviewCampaign: (id,status,reason='') => request(`/admin/campaigns/${key(id)}`,'PATCH',{status,reason}),
    updateAdminUserStatus: (id,status) => request(`/admin/users/${key(id)}`,'PATCH',{status}),
    updateModerationReport: (id,status,note='') => request(`/admin/reports/${key(id)}`,'PATCH',{status,note}),
  };
}
