import { createHmac, timingSafeEqual } from 'node:crypto';
import { displayDate, fail, find, pick } from './validation.js';

const provider = 'Mercado Pago';
const statuses = { approved: 'Aprobado', pending: 'Pendiente', rejected: 'Rechazado' };
const summary = row => pick(row, ['id', 'campaign', 'campaignId', 'organization', 'date', 'amount', 'status', 'result', 'isTest', 'orderId']);
const testOrder = /^ORDTST[A-Z0-9]+$/;
const cents = value => /^\d+(\.\d{1,2})?$/.test(String(value)) ? Math.round(Number(value) * 100) : NaN;

function signedId(req, secret) {
  const id = req.query['data.id'];
  const request = req.get('x-request-id');
  const parts = (req.get('x-signature') || '').split(',').map(pair => pair.trim().split('='));
  const { ts, v1 } = Object.fromEntries(parts);
  if (!request || typeof id !== 'string' || !/^[a-z0-9]{1,80}$/i.test(id) ||
      !/^\d{10,13}$/.test(ts) || !/^[a-f0-9]{64}$/i.test(v1)) fail(401, 'Firma incompleta.');
  const manifest = `id:${id.toLowerCase()};request-id:${request};ts:${ts};`;
  const expected = createHmac('sha256', secret).update(manifest).digest();
  if (!timingSafeEqual(expected, Buffer.from(v1, 'hex'))) fail(401, 'Firma inválida.');
  return id.toUpperCase();
}

export function mercadoPago({ env = process.env, request = fetch } = {}) {
  const { MP_ACCESS_TOKEN: token, MP_WEBHOOK_SECRET: secret, FRONTEND_URL: origin } = env;
  const enabled = Boolean(token?.startsWith('TEST-') && secret && /^https:\/\/[\w.-]+\/?$/.test(origin));
  function requireTest() {
    if (!enabled) fail(503, 'Checkout de prueba no configurado.');
  }
  async function api(path, body, key) {
    requireTest();
    try {
      const response = await request('https://api.mercadopago.com/v1/' + path, {
        method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(8000),
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
          ...(key ? { 'X-Idempotency-Key': key } : {}) },
        body: body && JSON.stringify(body),
      });
      if (!response.ok) throw new Error();
      return await response.json();
    } catch {
      fail(502, 'Mercado Pago no respondió correctamente.');
    }
  }

  function validate(order, draft) {
    if (!order || !testOrder.test(order.id) || order.live_mode === true || order.currency !== 'PEN' ||
        order.external_reference !== draft.draftId || cents(order.total_amount) !== cents(draft.amount)) {
      fail(409, 'La orden no coincide con la donación de prueba.');
    }
  }

  async function create(draft, campaign) {
    const url = new URL('/donar/comprobante/' + draft.draftId, origin).href;
    const amount = draft.amount.toFixed(2);
    const order = await api('orders', {
      type: 'online', processing_mode: 'manual', total_amount: amount,
      external_reference: draft.draftId, payer: { email: draft.email },
      items: [{ title: campaign.title, quantity: 1, unit_price: amount }],
      config: { online: { success_url: url, pending_url: url, failure_url: url, auto_return: 'all' } },
    }, draft.draftId.slice('draft-'.length));
    validate(order, draft);
    if (!/^https:\/\/(?:[a-z0-9-]+\.)*mercadopago\.com\.pe\//i.test(order.checkout_url)) fail(502, 'Destino inválido.');
    return order;
  }

  return { enabled, requireTest, create, validate, get: id => api('orders/' + id),
    async notification(req) {
      requireTest();
      const id = signedId(req, secret);
      if (testOrder.test(id)) return { orderId: id };
      if (!/^\d+$/.test(id)) return null;
      const payment = await api('payments/' + id);
      if (String(payment.id) !== id || payment.live_mode !== false || payment.currency_id !== 'PEN') return null;
      return { draftId: payment.external_reference };
    },
  };
}

export function paymentRoutes(app, { store, auth, publicCampaigns, mp, ngo }) {
  const attempts = db => db.attempts.filter(a => a.provider === provider && a.isTest);
  const owned = (req, id) => {
    const row = attempts(store.data).find(a => a.draftId === id && a.donorId === req.user.id);
    if (!row) fail(404, 'Pago no encontrado.');
    return row;
  };

  app.post('/api/payment-attempts', auth('donor'), async (req, res) => {
    mp.requireTest();
    const draft = store.data.drafts.find(d => d.draftId === req.body.draftId && d.donorId === req.user.id);
    if (!draft) fail(404, 'Borrador no encontrado.');
    if (store.data.attempts.some(a => a.draftId === draft.draftId && a.result === 'approved')) fail(409, 'Ya confirmado.');
    const campaign = find(publicCampaigns(store.data), draft.campaignId);
    if (campaign.status === 'Finalizada' || campaign.type === 'Productos') fail(409, 'Campaña cerrada.');
    let row = attempts(store.data).find(a => a.draftId === draft.draftId);
    if (!row) {
      const order = await mp.create(draft, campaign);
      row = await store.change(db => {
        const existing = attempts(db).find(a => a.draftId === draft.draftId);
        if (existing) return existing;
        if (!db.drafts.some(d => d.draftId === draft.draftId) || attempts(db).some(a => a.orderId === order.id)) fail(409, 'Conflicto de orden.');
        const attempt = {
          id: 'MP-' + order.id, orderId: order.id, draftId: draft.draftId, checkoutUrl: order.checkout_url,
          donorId: draft.donorId, donorName: draft.firstName + ' ' + draft.lastName, donorEmail: draft.email, campaignId: campaign.id, campaign: campaign.title,
          organizationId: campaign.organizationId, organization: campaign.organization, amount: draft.amount,
          date: displayDate(), frequency: draft.frequency, provider, paymentMethod: provider, currency: 'PEN',
          isTest: true, result: 'pending', status: statuses.pending,
        };
        db.attempts.unshift(attempt);
        return attempt;
      });
    }
    res.status(201).json({ ...summary(row), checkoutUrl: row.checkoutUrl });
  });

  async function reconcile(row) {
    const order = await mp.get(row.orderId);
    mp.validate(order, row);
    if (order.id !== row.orderId) fail(409, 'Orden incorrecta.');
    const paid = order.status === 'processed' && order.status_detail === 'accredited';
    if (paid && cents(order.total_paid_amount) !== cents(row.amount)) fail(409, 'Importe acreditado incorrecto.');
    const result = paid ? 'approved' : ['failed', 'canceled', 'cancelled', 'expired', 'rejected'].includes(order.status) ? 'rejected' : 'pending';
    if (row.result === result || row.result === 'approved' || (row.result === 'rejected' && !paid)) return row;
    return store.change(db => {
      const current = find(attempts(db), row.id);
      if (current.result === 'approved' || (current.result === 'rejected' && !paid)) return current;
      Object.assign(current, { result, status: statuses[result], verifiedAt: new Date().toISOString() });
      if (paid && !db.moneyDonations.some(d => d.id === current.id || d.orderId === current.orderId)) {
        const campaign = find([...db.campaigns, ...db.ngoCampaigns], current.campaignId);
        campaign.testRaised = (cents(campaign.testRaised || 0) + cents(current.amount)) / 100;
        campaign.testDonations = (campaign.testDonations || 0) + 1;
        const { checkoutUrl, ...record } = current;
        db.moneyDonations.unshift({ ...record, status: 'Confirmada' });
      }
      return current;
    });
  }

  app.post('/api/mercadopago/webhook', async (req, res) => {
    const ref = await mp.notification(req);
    const row = ref && attempts(store.data).find(a => ref.orderId ? a.orderId === ref.orderId : ref.draftId && a.draftId === ref.draftId);
    if (row) await reconcile(row);
    res.json({ received: true });
  });
  app.post('/api/checkout/:draftId/verify', auth('donor'), async (req, res) => {
    const row = await reconcile(owned(req, req.params.draftId));
    res.json({ ...summary(row), ...pick(row, ['donorName', 'donorEmail', 'paymentMethod']) });
  });
  app.get('/api/checkout/history', auth('donor', 'ngo', 'admin'), (req, res) => {
    const org = req.user.role === 'ngo' && ngo(store.data, req.user);
    const rows = attempts(store.data).filter(a => req.user.role === 'admin' ||
      (org ? a.organizationId === org.id : a.donorId === req.user.id));
    res.json(rows.map(a => ({ ...summary(a), ...(req.user.role === 'donor' ? { draftId: a.draftId } : {}) })));
  });
  app.get('/api/checkout/progress', (req, res) => {
    res.json(Object.fromEntries(publicCampaigns(store.data).filter(c => c.testRaised).map(c => [c.id, c.testRaised])));
  });
}
