import express from 'express';
import cors from 'cors';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { createStore, createMysqlStore, snapshot, hashPassword, verifyPassword } from './store.js';
import { fail, text, number, choice, email, date, pick, find, displayDate } from './validation.js';

function accountRows(db) {
  const accounts = new Map(db.users.map(user => [user.id, user]));
  return db.adminUsers.filter(row => accounts.has(row.id)).map(row => {
    const { firstName, lastName, name, email, status } = accounts.get(row.id);
    return { ...row, firstName, lastName, name, email, status };
  });
}
const safeUser = ({ passwordHash, ...user }) => user;
const id = prefix => `${prefix}-${randomUUID()}`;
const organizationFor = (db, user) => db.organizations.find(o => o.accountId === user.id);
function publicCampaigns(db) {
  const verified = c => db.organizations.some(o => o.id === c.organizationId && o.status === 'Verificada');
  return [...db.campaigns.filter(verified), ...db.ngoCampaigns.filter(c => c.status === 'Publicada' && verified(c)).map(c => ({ ...c, status: 'Activa', managementStatus: c.status, type: c.type === 'Productos' ? 'Productos' : 'Dinero', donationTypes: c.type, alt: c.imageAlt || c.title, publishedAt: c.startDate, requestedItems: c.products.map(p => ({ name: p.name, needed: p.required, received: p.received })), ngoManaged: true }))];
}
function list(rows, query) {
  const term = typeof query.search === 'string' ? query.search.toLocaleLowerCase('es') : '';
  let result = rows.filter(r => (!term || `${r.title || ''} ${r.name || ''} ${r.description || ''} ${r.organization || ''}`.toLocaleLowerCase('es').includes(term)) && ['category','location','type','status','condition','urgency','organizationId'].every(k => !query[k] || r[k] === query[k]));
  if (query.sort === 'recent') result = result.toSorted((a,b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  if (query.sort === 'title') result = result.toSorted((a,b) => (a.title || a.name).localeCompare(b.title || b.name));
  return result;
}
function campaignInput(body, previous) {
  const result = { ...pick(body, ['title','description','category','location','image','imageAlt','startDate','endDate','type','goal','products']), status: body.status ?? 'Borrador' };
  for (const key of ['title','description','category','location']) result[key] = text(result[key], key);
  result.type = choice(result.type, ['Dinero','Productos','Ambas'], 'type');
  choice(result.status, ['Borrador','Pendiente de revisión']);
  date(result.startDate, 'startDate'); date(result.endDate, 'endDate');
  if (result.endDate < result.startDate) fail(400, 'endDate debe ser posterior a startDate.');
  result.goal = number(result.goal ?? 0, 'goal', result.type === 'Productos' ? 0 : 1);
  result.image = result.image === undefined ? '' : text(result.image, 'image', 0, 3000000);
  result.imageAlt = result.imageAlt === undefined ? result.title : text(result.imageAlt, 'imageAlt');
  if (!Array.isArray(result.products ?? [])) fail(400, 'products debe ser una lista.');
  if ((result.products || []).length > 100) fail(400, 'Máximo 100 productos.');
  result.products = (result.products || []).map(p => {
    if (!p || typeof p !== 'object') fail(400, 'Producto inválido.');
    const old = previous?.products.find(x => x.id === p.id);
    return { id: old?.id || id('prod'), name: text(p.name, 'products.name'), category: text(p.category, 'products.category'), description: text(p.description ?? '', 'products.description', 0), conditions: text(p.conditions ?? '', 'conditions', 0), required: number(p.required, 'required', 1, 1000000, true), received: old?.received || 0 };
  });
  if (result.type !== 'Dinero' && !result.products.length) fail(400, 'La campaña necesita al menos un producto.');
  if (previous?.products.some(p => p.received > 0 && !result.products.some(n => n.id === p.id))) fail(409, 'No puedes eliminar productos con recepciones registradas.');
  if (result.products.some(p => p.required < p.received)) fail(400, 'required no puede ser menor que received.');
  return result;
}
export function createApp({ dataFile = resolve(process.env.DATA_FILE || 'data/db.json'), driver = process.env.DB_DRIVER || 'json', origins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost:4200,http://localhost:5174,http://localhost:8443,http://127.0.0.1:8443').split(',').map(s => s.trim()) } = {}) {
  const store = driver === 'mysql' ? createMysqlStore() : createStore(dataFile), sessions = new Map();
  const app = express();
  app.locals.ready = store.ready || Promise.resolve();
  app.locals.closeStore = () => store.close?.();
  app.disable('x-powered-by');
  app.use(cors({ origin(origin, callback) { if (!origin || origins.includes(origin)) callback(null, true); else callback(Object.assign(new Error('Origen CORS no permitido.'), { status: 403 })); }, methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization'], maxAge: 600 }));
  app.use(express.json({ limit: '4mb' }));
  app.use((req, res, next) => { res.set('Cache-Control','no-store'); if (['POST','PUT','PATCH'].includes(req.method) && (!req.body || Array.isArray(req.body) || typeof req.body !== 'object')) return next(Object.assign(new Error('Envía un objeto JSON con Content-Type: application/json.'), { status: 400 })); next(); });
  function auth(...roles) { return (req, res, next) => {
    const token = req.get('Authorization')?.replace(/^Bearer /, '');
    const session = sessions.get(token);
    if (!session || session.expiresAt <= Date.now()) { if (session) sessions.delete(token); return next(Object.assign(new Error('Inicia sesión nuevamente.'), { status: 401 })); }
    const user = store.data.users.find(u => u.id === session.userId);
    if (!user || user.status === 'Inactivo') return next(Object.assign(new Error('Cuenta inactiva.'), { status: 401 }));
    if (roles.length && !roles.includes(user.role)) return next(Object.assign(new Error('No tienes permiso para esta operación.'), { status: 403 }));
    req.user = user; req.token = token; next();
  }; }
  function sessionFor(user) {
    for (const [key, value] of sessions) if (value.expiresAt <= Date.now()) sessions.delete(key);
    const token = randomBytes(32).toString('hex'); const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
    sessions.set(token, { userId: user.id, expiresAt });
    return { user: safeUser(user), token, expiresAt: new Date(expiresAt).toISOString() };
  }
  function history(db, user, action, target, detail = '') { db.history.unshift({ id: id('history'), date: displayDate(), action, target, detail, actor: user.name }); }
  function ngo(db, user) { const o = organizationFor(db,user); if (!o) fail(404, 'ONG no encontrada.'); return o; }
  const ok = (res, value, status = 200) => res.status(status).json(value);
  app.get('/api/health', (req,res) => ok(res,{ status: 'ok', project: 'Alma Colectiva', version: '1.0.0', persistence: driver === 'mysql' ? 'MySQL' : 'JSON', payments: 'simulation' }));
  app.get('/api/home', (req,res) => ok(res,{ ...snapshot.home, campaigns: publicCampaigns(store.data).filter(c => snapshot.home.campaigns.some(s => s.id === c.id)) }));
  app.get('/api/catalogs', (req,res) => ok(res,{ categories: snapshot.home.categories, campaignFilters: { ...snapshot.campaigns.campaignFilters, categories: [...new Set(publicCampaigns(store.data).map(c => c.category))], locations: [...new Set(publicCampaigns(store.data).map(c => c.location))] }, productFilters: snapshot.products.productFilters, productDonationForm: { categories: ['Ropa','Libros','Útiles escolares','Tecnología','Muebles','Electrodomésticos','Higiene','Equipos médicos','Otros'], conditions: ['Nuevo','Muy buen estado','Usado en buen estado'], departments: ['Amazonas','Áncash','Arequipa','Cusco','Junín','La Libertad','Lambayeque','Lima','Loreto','Piura'], modalities: ['Entrega directa','Coordinación de recojo'] }, frequencies: ['Donación única','Donación recurrente'], paymentMethods: ['card','wallet','transfer'], roleLabels: snapshot.auth.roleLabels }));
  app.get('/api/campaigns', (req,res) => ok(res,list(publicCampaigns(store.data),req.query)));
  app.get('/api/campaigns/:id', (req,res) => ok(res,find(publicCampaigns(store.data),req.params.id)));
  app.get('/api/campaigns/:id/updates', (req,res) => { find(publicCampaigns(store.data),req.params.id); ok(res,snapshot.campaigns.demoUpdates); });
  app.get('/api/product-needs', (req,res) => ok(res,list(store.data.productNeeds,req.query)));
  app.get('/api/product-needs/:id', (req,res) => ok(res,find(store.data.productNeeds,req.params.id)));
  app.get('/api/organizations', (req,res) => ok(res,store.data.organizations.filter(o => o.status === 'Verificada').map(o => pick(o,['id','name','category','location','description','status']))));
  app.post('/api/auth/login', (req,res) => {
    const e = email(req.body.email), password = text(req.body.password,'password',1,128);
    const user = store.data.users.find(u => u.email === e);
    if (!user || !verifyPassword(password,user.passwordHash) || user.status === 'Inactivo') fail(401,'Correo o contraseña incorrectos, o cuenta inactiva.');
    ok(res,sessionFor(user));
  });
  for (const role of ['donor','ngo']) app.post(`/api/auth/register/${role}`, async (req,res) => {
    const b = req.body, e = email(role === 'ngo' ? b.institutionalEmail : b.email);
    const password = text(b.password,'password',8,128);
    if (store.data.users.some(u => u.email === e)) fail(409,'Ya existe una cuenta con este correo.');
    const user = { id: id(role), email: e, passwordHash: hashPassword(password), role, roleLabel: snapshot.auth.roleLabels[role], status: 'Activo', phone: text(b.phone ?? '', 'phone', 0, 50) };
    if (role === 'donor') { user.firstName = text(b.name,'name'); user.lastName = text(b.lastName,'lastName'); user.name = `${user.firstName} ${user.lastName}`; }
    else Object.assign(user, { name: text(b.organizationName,'organizationName'), description: text(b.description,'description'), category: text(b.category,'category'), location: `${text(b.district,'district')}, ${text(b.department,'department')}`, address: text(b.address,'address'), contactName: text(b.representativeName,'representativeName'), representativeRole: text(b.representativeRole ?? '', 'representativeRole',0), representativePhone: text(b.representativePhone ?? '', 'representativePhone',0,50), verificationStatus: 'Pendiente de verificación', logo: '' });
    await store.change(db => { if (db.users.some(u => u.email === e)) fail(409,'Ya existe una cuenta con este correo.'); db.users.push(user); db.favorites[user.id] = []; db.adminUsers.push({ id: user.id, name: user.name, email: e, role: role === 'ngo' ? 'Representante ONG' : 'Donante', registeredAt: displayDate(), status: 'Activo' }); if (role === 'ngo') db.organizations.push({ id: user.id, accountId: user.id, name: user.name, ...pick(user,['category','location','email','phone','description']), representative: user.contactName, registeredAt: displayDate(), status: user.verificationStatus }); });
    ok(res,sessionFor(user),201);
  });
  app.post('/api/auth/forgot-password', (req,res) => { email(req.body.email); ok(res,{ simulated: true, emailSent: false, message: 'Solicitud simulada. No se ha enviado ningún correo ni cambiado la contraseña.' },202); });
  app.get('/api/auth/me', auth(), (req,res) => ok(res,safeUser(req.user)));
  app.post('/api/auth/logout', auth(), (req,res) => { sessions.delete(req.token); res.status(204).end(); });
  app.patch('/api/me/profile', auth('donor','ngo'), async (req,res) => {
    const keys = req.user.role === 'donor' ? ['firstName','lastName','phone','email'] : ['email','organizationName','description','category','location','address','contactName','phone','logo'];
    const changes = pick(req.body,keys); for (const k of Object.keys(changes)) changes[k] = text(changes[k], k, ['phone','logo','address'].includes(k) ? 0 : 1, k === 'logo' ? 3000000 : 4000);
    if (changes.email !== undefined) { changes.email = email(changes.email); if (store.data.users.some(u => u.id !== req.user.id && u.email === changes.email)) fail(409,'Ya existe una cuenta con este correo.'); }
    const result = await store.change(db => { const user = find(db.users,req.user.id); Object.assign(user,changes); user.name = user.role === 'donor' ? `${user.firstName} ${user.lastName}` : (changes.organizationName || user.name); db.adminUsers.filter(x => x.id === user.id).forEach(x => { x.name = user.name; x.email = user.email; }); if (user.role === 'ngo') { const o = ngo(db,user); Object.assign(o,pick(user,['name','description','category','location','address','phone','email']),{ representative: user.contactName }); db.ngoCampaigns.filter(c => c.organizationId === o.id).forEach(c => c.organization = user.name); } return safeUser(user); }); ok(res,result);
  });
  app.get('/api/me/favorites', auth('donor'), (req,res) => ok(res,store.data.favorites[req.user.id] || []));
  app.put('/api/me/favorites/:id', auth('donor'), async (req,res) => { find(publicCampaigns(store.data),req.params.id); ok(res,await store.change(db => { const a = db.favorites[req.user.id] ||= []; if (!a.includes(req.params.id)) a.push(req.params.id); return a; })); });
  app.delete('/api/me/favorites/:id', auth('donor'), async (req,res) => ok(res,await store.change(db => db.favorites[req.user.id] = (db.favorites[req.user.id] || []).filter(x => x !== req.params.id))));
  app.get('/api/me/product-donations', auth('donor'), (req,res) => ok(res,store.data.productDonations.filter(d => d.donorId === req.user.id)));
  app.post('/api/product-donations', auth('donor'), async (req,res) => {
    const b = req.body, db = store.data;
    if (b.destination !== undefined) text(b.destination, 'destination');
    let need, campaign, o;
    if (b.destination?.startsWith('need:')) need = find(db.productNeeds,b.destination.slice(5));
    if (b.needId) need = find(db.productNeeds,b.needId);
    if (b.campaignId) campaign = find(publicCampaigns(db),b.campaignId);
    const name = b.destination?.startsWith('org:') ? b.destination.slice(4) : b.destinationName;
    o = need || campaign ? find(db.organizations,(need || campaign).organizationId) : b.organizationId ? find(db.organizations,b.organizationId) : db.organizations.find(x => x.name === name);
    if (!o || o.status !== 'Verificada') fail(400,'Selecciona una organización verificada o needId/campaignId válido.');
    if (campaign && (campaign.status === 'Finalizada' || (campaign.type === 'Dinero' && campaign.donationTypes !== 'Ambas'))) fail(409,'La campaña no recibe productos.');
    let campaignProduct;
    if (campaign?.ngoManaged) { campaignProduct = find(campaign.products,b.campaignProductId); }
    const d = { id: id('AC-PROD'), donorId: req.user.id, organizationId: o.id, destinationName: o.name, needId: need?.id, campaignId: campaign?.id, campaignProductId: campaignProduct?.id, createdAt: displayDate(), status: 'Pendiente de coordinación', isDemo: true, quantity: number(b.quantity,'quantity',1,1000000,true) };
    for (const key of ['productName','description','category','condition','department','province','district','modality']) d[key] = text(b[key],key);
    choice(d.modality,['Entrega directa','Coordinación de recojo'],'modality');
    d.donorName = text(b.donorName ?? req.user.name,'donorName'); d.donorEmail = email(b.donorEmail ?? b.email ?? req.user.email); d.donorPhone = text(b.donorPhone ?? b.phone ?? req.user.phone,'donorPhone');
    if (!Array.isArray(b.photoNames) || b.photoNames.length < 1 || b.photoNames.length > 4) fail(400,'photoNames: entre 1 y 4 nombres de fotografías.');
    d.photoNames = b.photoNames.map(n => text(n,'photoNames',1,255));
    await store.change(db => db.productDonations.unshift(d)); ok(res,d,201);
  });
  app.patch('/api/me/product-donations/:id/cancel', auth('donor'), async (req,res) => ok(res,await store.change(db => { const d = find(db.productDonations,req.params.id); if (d.donorId !== req.user.id) fail(403,'Donación ajena.'); if (d.status !== 'Pendiente de coordinación') fail(409,'Solo puedes cancelar donaciones pendientes.'); d.status = 'Cancelado'; return d; })));
  app.get('/api/me/money-donations', auth('donor'), (req,res) => ok(res,store.data.moneyDonations.filter(d => d.donorId === req.user.id)));
  app.post('/api/money-donation-drafts', auth('donor'), async (req,res) => {
    const b = req.body, c = find(publicCampaigns(store.data),b.campaignId);
    if (c.type === 'Productos' || c.status === 'Finalizada') fail(409,'La campaña no recibe dinero.');
    const amount = number(b.amount,'amount',1,1000000); if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-7) fail(400,'amount admite hasta dos decimales.');
    const d = { draftId: id('draft'), donorId: req.user.id, campaignId: c.id, amount, frequency: choice(b.frequency ?? 'Donación única',['Donación única','Donación recurrente'],'frequency'), firstName: text(b.firstName ?? req.user.firstName,'firstName'), lastName: text(b.lastName ?? req.user.lastName,'lastName'), email: email(b.email ?? req.user.email), createdAt: new Date().toISOString() };
    await store.change(db => db.drafts.push(d)); ok(res,d,201);
  });
  app.get('/api/me/money-donation-draft', auth('donor'), (req,res) => ok(res,store.data.drafts.filter(d => d.donorId === req.user.id).at(-1) || null));
  app.post('/api/payment-attempts', auth('donor'), async (req,res) => {
    const b = req.body; choice(b.method,['card','wallet','transfer'],'method'); choice(b.testResult,['approved','rejected','pending'],'testResult');
    if (b.academicConsent !== true) fail(400,'academicConsent debe ser true.');
    if (b.method === 'card') { text(b.cardHolder,'cardHolder'); choice(b.cardType,['Crédito ficticia','Débito ficticia'],'cardType'); }
    if (b.method === 'wallet') text(b.walletAlias,'walletAlias');
    if (b.method === 'transfer') { text(b.transferBank,'transferBank'); text(b.transferReference,'transferReference'); }
    const result = await store.change(db => {
      const draft = db.drafts.find(d => d.draftId === b.draftId && d.donorId === req.user.id); if (!draft) fail(404,'Borrador no encontrado.');
      // Una confirmación por borrador; reintentar no incrementa el dinero dos veces.
      const confirmed = db.attempts.find(a => a.draftId === draft.draftId && a.result === 'approved'); if (confirmed) return confirmed;
      const c = find(publicCampaigns(db),draft.campaignId); if (c.status === 'Finalizada' || c.type === 'Productos') fail(409,'La campaña ya no recibe dinero.');
      const previous = db.attempts.find(a => a.draftId === draft.draftId && a.result === b.testResult); if (previous) return previous;
      const attempt = { id: id('AC-INT'), draftId: draft.draftId, donorId: req.user.id, campaignId: c.id, campaign: c.title, organizationId: c.organizationId, organization: c.organization, amount: draft.amount, date: displayDate(), frequency: draft.frequency, donorName: `${draft.firstName} ${draft.lastName}`, donorEmail: draft.email, paymentMethod: { card: 'Tarjeta ficticia', wallet: 'Billetera digital simulada', transfer: 'Transferencia simulada' }[b.method], result: b.testResult, status: { approved: 'Confirmada', pending: 'En revisión', rejected: 'Rechazada' }[b.testResult], isDemo: true };
      if (b.testResult === 'approved') { attempt.id = id('AC-DEMO'); db.moneyDonations.unshift({ ...attempt }); const original = [...db.campaigns,...db.ngoCampaigns].find(x => x.id === c.id); original.raised = Math.round(((original.raised || 0) + draft.amount) * 100) / 100; original.donations = (original.donations || 0) + 1; }
      db.attempts.unshift(attempt); return attempt;
    }); ok(res,result,201);
  });
  app.get('/api/payment-attempts/:id', auth('donor'), (req,res) => { const a = find(store.data.attempts,req.params.id); if (a.donorId !== req.user.id) fail(403,'Comprobante ajeno.'); ok(res,a); });
  app.get('/api/ngo/campaigns', auth('ngo'), (req,res) => ok(res,store.data.ngoCampaigns.filter(c => c.organizationId === ngo(store.data,req.user).id)));
  app.post('/api/ngo/campaigns', auth('ngo'), async (req,res) => { const o = ngo(store.data,req.user), input = campaignInput(req.body); if (input.status === 'Pendiente de revisión' && o.status !== 'Verificada') fail(409,'La ONG debe estar verificada antes de enviar a revisión.'); const c = { ...input, id: id('campaign'), organizationId: o.id, organization: o.name, organizationVerified: o.status === 'Verificada', raised: 0, donations: 0 }; await store.change(db => db.ngoCampaigns.unshift(c)); ok(res,c,201); });
  app.put('/api/ngo/campaigns/:id', auth('ngo'), async (req,res) => ok(res,await store.change(db => { const c = find(db.ngoCampaigns,req.params.id); if (c.organizationId !== ngo(db,req.user).id) fail(403,'Campaña ajena.'); if (c.status === 'Cerrada') fail(409,'Campaña cerrada.'); const input = campaignInput(req.body,c); if (input.status === 'Pendiente de revisión' && ngo(db,req.user).status !== 'Verificada') fail(409,'La ONG debe estar verificada antes de enviar a revisión.'); Object.assign(c,input); return c; })));
  app.patch('/api/ngo/campaigns/:id/close', auth('ngo'), async (req,res) => ok(res,await store.change(db => { const c = find(db.ngoCampaigns,req.params.id); if (c.organizationId !== ngo(db,req.user).id) fail(403,'Campaña ajena.'); c.status = 'Cerrada'; return c; })));
  app.delete('/api/ngo/campaigns/:id', auth('ngo'), async (req,res) => { await store.change(db => { const c = find(db.ngoCampaigns,req.params.id); if (c.organizationId !== ngo(db,req.user).id) fail(403,'Campaña ajena.'); if (c.status !== 'Borrador' || c.donations > 0 || c.products.some(p => p.received > 0)) fail(409,'Solo se eliminan borradores sin aportes.'); db.ngoCampaigns = db.ngoCampaigns.filter(x => x.id !== c.id); }); res.status(204).end(); });
  const ngoProduct = d => ({ ...d, name: d.productName, offeredQuantity: d.quantity, donor: d.donorName, date: d.createdAt, status: d.status === 'Entregado' ? 'Recibido' : d.status });
  app.get('/api/ngo/product-donations', auth('ngo'), (req,res) => ok(res,store.data.productDonations.filter(d => d.organizationId === ngo(store.data,req.user).id).map(ngoProduct)));
  app.get('/api/ngo/money-donations', auth('ngo'), (req,res) => ok(res,store.data.moneyDonations.filter(d => d.organizationId === ngo(store.data,req.user).id).map(d => ({ ...d, donor: d.donorName || d.donor, method: d.paymentMethod || d.method }))));
  app.patch('/api/ngo/product-donations/:id', auth('ngo'), async (req,res) => ok(res,await store.change(db => {
    const d = find(db.productDonations,req.params.id); if (d.organizationId !== ngo(db,req.user).id) fail(403,'Donación ajena.');
    const status = choice(req.body.status,['En coordinación','Recibido','Cancelado']);
    const transitions = { 'Pendiente de coordinación': ['En coordinación','Cancelado'], 'En coordinación': ['Recibido','Cancelado'] };
    if (!transitions[d.status]?.includes(status)) fail(409,'Transición de estado no permitida.');
    if (status === 'Recibido') { d.receivedQuantity = number(req.body.receivedQuantity,'receivedQuantity',1,d.quantity,true); d.receivedDate = date(req.body.receivedDate,'receivedDate'); d.observations = text(req.body.observations ?? '', 'observations',0); if (d.needId) find(db.productNeeds,d.needId).received += d.receivedQuantity; if (d.campaignProductId) find(find(db.ngoCampaigns,d.campaignId).products,d.campaignProductId).received += d.receivedQuantity; }
    d.status = status === 'Recibido' ? 'Entregado' : status; return ngoProduct(d);
  })));
  for (const [path, key] of [['organizations','organizations'],['users','adminUsers'],['reports','reports'],['history','history'],['campaigns','ngoCampaigns']]) app.get(`/api/admin/${path}`, auth('admin'), (req,res) => ok(res,key === 'adminUsers' ? accountRows(store.data) : store.data[key]));
  app.patch('/api/admin/organizations/:id', auth('admin'), async (req,res) => ok(res,await store.change(db => { const o = find(db.organizations,req.params.id); o.status = choice(req.body.status,['Verificada','Rechazada','Pendiente de verificación']); o.reviewReason = text(req.body.reason ?? '', 'reason',0); const u = db.users.find(x => x.id === o.accountId); if (u) u.verificationStatus = o.status; db.ngoCampaigns.filter(c => c.organizationId === o.id).forEach(c => c.organizationVerified = o.status === 'Verificada'); history(db,req.user,`ONG: ${o.status}`,o.name,o.reviewReason); return o; })));
  app.patch('/api/admin/campaigns/:id', auth('admin'), async (req,res) => ok(res,await store.change(db => { const c = find(db.ngoCampaigns,req.params.id); const status = choice(req.body.status,['Publicada','Rechazada','Suspendida','Cerrada']); const allowed = { 'Pendiente de revisión': ['Publicada','Rechazada'], 'Publicada': ['Suspendida','Cerrada'], 'Rechazada': ['Publicada'], 'Suspendida': ['Publicada','Cerrada'] }; if (!allowed[c.status]?.includes(status)) fail(409,'Transición de revisión no permitida.'); if (status === 'Publicada' && find(db.organizations,c.organizationId).status !== 'Verificada') fail(409,'Primero verifica la ONG.'); c.status = status; c.reviewReason = text(req.body.reason ?? '', 'reason',0); history(db,req.user,`Campaña: ${status}`,c.title,c.reviewReason); return c; })));
  function accountResult(res, account) {
    if (account.deleted || account.status === 'Inactivo') {
      for (const [token, session] of sessions) {
        if (session.userId === account.id) sessions.delete(token);
      }
    }
    return ok(res, account);
  }
  app.patch('/api/admin/users/:id', auth('admin'), async (req,res) => accountResult(res,await store.change(db => { const u = find(db.adminUsers,req.params.id); if (u.isPrimaryAdmin || u.id === req.user.id) fail(409,'No puedes desactivar al administrador principal.'); u.status = choice(req.body.status,['Activo','Inactivo']); const account = db.users.find(x => x.id === u.id); if (account) account.status = u.status; history(db,req.user,`Cuenta: ${u.status}`,u.name); return u; })));
  app.post('/api/admin/users', auth('admin'), async (req,res) => {
    const b = req.body, role = choice(b.role,['donor','ngo','admin'],'role'), e = email(b.email);
    if (store.data.users.some(u => u.email === e)) fail(409,'Ya existe una cuenta con este correo.');
    const password = text(b.password,'password',8,128);
    const user = { id: id(role), email: e, passwordHash: hashPassword(password), role, roleLabel: snapshot.auth.roleLabels[role], status: choice(b.status ?? 'Activo',['Activo','Inactivo'],'status'), phone: text(b.phone ?? '', 'phone',0,50) };
    if (role === 'donor') { user.firstName = text(b.firstName ?? b.name,'firstName'); user.lastName = text(b.lastName ?? '','lastName',0); user.name = `${user.firstName} ${user.lastName}`.trim(); }
    else if (role === 'ngo') Object.assign(user,{ name: text(b.name,'name'), description: text(b.description ?? '','description',0), category: text(b.category ?? 'Otros','category'), location: text(b.location ?? 'Lima','location'), address: text(b.address ?? '','address',0), contactName: text(b.contactName ?? b.name,'contactName'), representativeRole: text(b.representativeRole ?? 'Representante','representativeRole',0), verificationStatus: 'Pendiente de verificación' });
    else user.name = text(b.name,'name');
    const result = await store.change(db => {
      if (db.users.some(u => u.email === e)) fail(409,'Ya existe una cuenta con este correo.'); db.users.push(user); db.favorites[user.id] = [];
      const adminUser = { id:user.id, name:user.name, email:e, role:role === 'ngo' ? 'Representante ONG' : role === 'donor' ? 'Donante' : 'Administrador', registeredAt:displayDate(), status:user.status };
      db.adminUsers.push(adminUser);
      if (role === 'ngo') db.organizations.push({ id:user.id, accountId:user.id, name:user.name, email:e, phone:user.phone, description:user.description, category:user.category, location:user.location, address:user.address, representative:user.contactName, registeredAt:displayDate(), status:user.verificationStatus });
      history(db,req.user,'Usuario creado',user.name,adminUser.role);
      return { ...adminUser, firstName:user.firstName, lastName:user.lastName };
    });
    ok(res,result,201);
  });
  app.put('/api/admin/users/:id', auth('admin'), async (req,res) => accountResult(res,await store.change(db => {
    const item = find(db.adminUsers,req.params.id), user = find(db.users,req.params.id);
    if (item.isPrimaryAdmin && item.id !== req.user.id) fail(409,'No se puede editar la cuenta administradora principal.');
    if (user.id === req.user.id && req.body.status === 'Inactivo') fail(409,'No puedes desactivar tu propia cuenta de administrador.');
    const nextEmail = req.body.email === undefined ? item.email : email(req.body.email);
    if (db.users.some(account => account.id !== user.id && account.email === nextEmail)) fail(409,'Ya existe una cuenta con este correo.');
    item.email = user.email = nextEmail;
    if (req.body.status !== undefined) item.status = user.status = choice(req.body.status,['Activo','Inactivo'],'status');
    if (user.role === 'donor') {
      const firstName = text(req.body.firstName ?? user.firstName,'firstName'), lastName = text(req.body.lastName ?? user.lastName,'lastName',0);
      user.firstName = firstName; user.lastName = lastName; user.name = `${firstName} ${lastName}`.trim();
    } else user.name = text(req.body.name ?? user.name,'name');
    item.name = user.name;
    if (user.role === 'ngo') { const org = organizationFor(db,user); if (org) { org.name = user.name; org.email = user.email; org.phone = user.phone; } }
    history(db,req.user,'Usuario actualizado',user.name);
    return { ...item, firstName:user.firstName, lastName:user.lastName };
  })));
  app.delete('/api/admin/users/:id', auth('admin'), async (req,res) => accountResult(res,await store.change(db => {
    const item = find(db.adminUsers,req.params.id), user = find(db.users,req.params.id);
    if (item.isPrimaryAdmin || user.id === req.user.id) fail(409,'No puedes eliminar la cuenta administradora principal ni tu propia cuenta.');
    const organization = organizationFor(db,user);
    if (organization) { organization.accountId = null; organization.status = 'Pendiente de verificación'; db.ngoCampaigns.filter(c => c.organizationId === organization.id).forEach(c => { c.organizationVerified = false; if (c.status === 'Publicada') c.status = 'Suspendida'; }); }
    db.productDonations.filter(d => d.donorId === user.id).forEach(d => { d.donorId = null; });
    db.moneyDonations.filter(d => d.donorId === user.id).forEach(d => { d.donorId = null; });
    db.favorites && delete db.favorites[user.id];
    const draftIds = new Set(db.drafts.filter(d => d.donorId === user.id).map(d => d.draftId));
    db.drafts = db.drafts.filter(d => d.donorId !== user.id);
    db.attempts = db.attempts.filter(a => a.donorId !== user.id && !draftIds.has(a.draftId));
    db.users = db.users.filter(account => account.id !== user.id); db.adminUsers = db.adminUsers.filter(account => account.id !== user.id);
    history(db,req.user,'Usuario eliminado',item.name);
    return { id:user.id, deleted:true };
  })));
  app.get('/api/admin/donations', auth('admin'), (req,res) => ok(res,[...store.data.moneyDonations.map(item => ({...item,donationType:'money'})),...store.data.productDonations.map(item => ({...item,donationType:'product'}))]));
  app.post('/api/admin/donations', auth('admin'), async (req,res) => {
    const b = req.body, type = choice(b.donationType,['money','product'],'donationType');
    const result = await store.change(db => {
      const donor = b.donorId ? find(db.users,b.donorId) : null;
      if (donor && donor.role !== 'donor') fail(400,'El usuario seleccionado no tiene perfil de donante.');
      const campaign = b.campaignId ? find([...db.campaigns,...db.ngoCampaigns],b.campaignId) : null;
      if (campaign && b.organizationId && campaign.organizationId !== b.organizationId) fail(400,'La campaña no pertenece a la organización seleccionada.');
      const organizationId = campaign?.organizationId || (b.organizationId ? find(db.organizations,b.organizationId).id : null);
      const organization = organizationId ? find(db.organizations,organizationId) : null;
      if (type === 'money') {
        if (!campaign) fail(400,'Selecciona una campaña para registrar un aporte monetario.');
        if (campaign.type === 'Productos') fail(409,'La campaña solo recibe productos.');
        const amount = number(b.amount,'amount',0.01,1000000);
        const donation = { id:id('AC-MANUAL'), donorId:donor?.id || null, donorName:text(b.donorName ?? donor?.name ?? 'Donante registrado','donorName'), donorEmail:donor?.email || '', campaignId:campaign.id, campaign:campaign.title, organizationId, organization:organization?.name, amount, frequency:'Donación única', date:displayDate(), paymentMethod:'Registro administrativo', method:'Registro administrativo', status:choice(b.status ?? 'Confirmada',['Confirmada','En revisión','Rechazada'],'status'), isDemo:false, createdBy:req.user.id };
        db.moneyDonations.unshift(donation);
        if (donation.status === 'Confirmada') { campaign.raised = Math.round(((Number(campaign.raised)||0)+amount)*100)/100; campaign.donations = (Number(campaign.donations)||0)+1; }
        history(db,req.user,'Donación monetaria creada',campaign.title,`S/ ${amount.toFixed(2)} · ${donation.donorName}`);
        return {...donation,donationType:type};
      }
      if (!organization) fail(400,'Selecciona una organización para la donación de productos.');
      if (campaign && campaign.type === 'Dinero') fail(409,'La campaña solo recibe aportes monetarios.');
      const donation = { id:id('AC-PROD'), donorId:donor?.id || null, donorName:text(b.donorName ?? donor?.name ?? 'Donante registrado','donorName'), donorEmail:donor?.email || '', organizationId, destinationName:organization.name, campaignId:campaign?.id || null, productName:text(b.productName,'productName'), name:b.productName, category:text(b.category ?? 'Otros','category'), description:text(b.description ?? '','description',0), quantity:number(b.quantity,'quantity',1,1000000,true), offeredQuantity:number(b.quantity,'quantity',1,1000000,true), modality:choice(b.modality ?? 'Entrega directa',['Entrega directa','Coordinación de recojo'],'modality'), condition:choice(b.condition ?? 'Nuevo',['Nuevo','Muy buen estado','Usado en buen estado'],'condition'), department:text(b.department ?? 'Lima','department'), province:text(b.province ?? 'Lima','province'), district:text(b.district ?? 'Lima','district'), photoNames:[], status:choice(b.status ?? 'Pendiente de coordinación',['Pendiente de coordinación','En coordinación','Entregado','Cancelado'],'status'), createdAt:displayDate(), isDemo:false, createdBy:req.user.id };
      db.productDonations.unshift(donation);
      history(db,req.user,'Donación de producto creada',donation.productName,`${donation.quantity} · ${organization.name}`);
      return {...donation,donationType:type};
    });
    ok(res,result,201);
  });
  app.put('/api/admin/donations/:type/:id', auth('admin'), async (req,res) => ok(res,await store.change(db => {
    const type = choice(req.params.type,['money','product'],'type'), list = type === 'money' ? db.moneyDonations : db.productDonations, item = find(list,req.params.id);
    if (type === 'money') {
      const oldAmount = Number(item.amount)||0, oldConfirmed = item.status === 'Confirmada';
      if (req.body.amount !== undefined) item.amount = number(req.body.amount,'amount',0.01,1000000);
      if (req.body.status !== undefined) item.status = choice(req.body.status,['Confirmada','En revisión','Rechazada'],'status');
      const campaign = [...db.campaigns,...db.ngoCampaigns].find(c => c.id === item.campaignId);
      if (campaign) { const delta = (item.status === 'Confirmada' ? Number(item.amount) : 0) - (oldConfirmed ? oldAmount : 0); campaign.raised = Math.max(0,Math.round(((Number(campaign.raised)||0)+delta)*100)/100); if (oldConfirmed !== (item.status === 'Confirmada')) campaign.donations = Math.max(0,(Number(campaign.donations)||0)+(item.status === 'Confirmada'?1:-1)); }
    } else {
      if (req.body.productName !== undefined) item.productName = item.name = text(req.body.productName,'productName');
      if (req.body.quantity !== undefined) item.quantity = item.offeredQuantity = number(req.body.quantity,'quantity',1,1000000,true);
      if (req.body.status !== undefined) item.status = choice(req.body.status,['Pendiente de coordinación','En coordinación','Entregado','Cancelado'],'status');
    }
    history(db,req.user,'Donación actualizada',item.campaign || item.productName || item.name,item.id);
    return {...item,donationType:type};
  })));
  app.delete('/api/admin/donations/:type/:id', auth('admin'), async (req,res) => ok(res,await store.change(db => {
    const type = choice(req.params.type,['money','product'],'type'), list = type === 'money' ? db.moneyDonations : db.productDonations, item = find(list,req.params.id);
    if (type === 'money' && item.status === 'Confirmada') { const campaign = [...db.campaigns,...db.ngoCampaigns].find(c => c.id === item.campaignId); if (campaign) { campaign.raised = Math.max(0,Math.round(((Number(campaign.raised)||0)-Number(item.amount||0))*100)/100); campaign.donations = Math.max(0,(Number(campaign.donations)||0)-1); } }
    const index = list.findIndex(row => row.id === item.id); list.splice(index,1);
    history(db,req.user,'Donación eliminada',item.campaign || item.productName || item.name,item.id);
    return {id:item.id,deleted:true};
  })));
  app.patch('/api/admin/reports/:id', auth('admin'), async (req,res) => ok(res,await store.change(db => { const report = find(db.reports,req.params.id); report.status = choice(req.body.status,['Pendiente','En revisión','Resuelto','Desestimado']); report.note = text(req.body.note ?? '', 'note',0); history(db,req.user,`Incidencia: ${report.status}`,report.target,report.note); return report; })));
  app.get('/api/me/dashboard', auth('donor'), (req,res) => { const db = store.data, moneyDonations = db.moneyDonations.filter(d => d.donorId === req.user.id), productDonations = db.productDonations.filter(d => d.donorId === req.user.id); ok(res,{ user: safeUser(req.user), moneyDonations, productDonations, favoriteCampaignIds: db.favorites[req.user.id] || [], totalDonated: moneyDonations.filter(d => d.status === 'Confirmada').reduce((n,d) => n+d.amount,0) }); });
  app.get('/api/ngo/dashboard', auth('ngo'), (req,res) => { const db = store.data, organization = ngo(db,req.user); ok(res,{ organization, campaigns: db.ngoCampaigns.filter(c => c.organizationId === organization.id), products: db.productDonations.filter(d => d.organizationId === organization.id).map(ngoProduct), moneyDonations: db.moneyDonations.filter(d => d.organizationId === organization.id), monthlyEvolution: snapshot.ngo.demoNgoData[req.user.id]?.monthlyEvolution || [], historicalSeriesIsDemo: true }); });
  app.get('/api/admin/dashboard', auth('admin'), (req,res) => { const db = store.data; ok(res,{ organizations: db.organizations, users: accountRows(db), campaigns: db.ngoCampaigns, reports: db.reports, history: db.history, totalMoney: db.moneyDonations.filter(d => d.status === 'Confirmada').reduce((n,d) => n+d.amount,0), totalProductDonations: db.productDonations.length, monthlyEvolution: snapshot.admin.demoAdminEvolution, productDistribution: snapshot.admin.demoProductDistribution, activity: snapshot.admin.demoAdminActivity, historicalSeriesIsDemo: true }); });
  app.use((req,res) => res.status(404).json({ error: { message: 'Endpoint no encontrado.' } }));
  app.use((err,req,res,next) => { const status = err.type === 'entity.parse.failed' ? 400 : err.status || 500; if (status >= 500) console.error(err.code || 'INTERNAL_ERROR'); res.status(status).json({ error: { message: status >= 500 ? 'Error interno del servidor.' : err.type === 'entity.parse.failed' ? 'JSON mal formado.' : err.message } }); });
  return app;
}
