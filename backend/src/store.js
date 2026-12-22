import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createPool } from 'mysql2/promise';
export const snapshot = JSON.parse(readFileSync(new URL('../data/frontend-seed.json', import.meta.url)));
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}
export function verifyPassword(password, hash) {
  const [salt, key] = hash.split(':');
  return timingSafeEqual(Buffer.from(key, 'hex'), scryptSync(password, salt, 64));
}
const sqlJson = value => JSON.stringify(value ?? {});
function relationalRows(state) {
  const tables = new Map();
  function add(table, columns, rows) {
    const size = columns[0] === 'id' ? 1 : 2;
    const key = row => JSON.stringify(row.slice(0, size));
    tables.set(table, { columns, size, rows: new Map(rows.map(row => [key(row), row])) });
  }
  const users = state.users || [];
  const organizations = state.organizations || [];
  const campaigns = [
    ...(state.campaigns || []).map(campaign => ({ ...campaign, source: 'base' })),
    ...(state.ngoCampaigns || []).map(campaign => ({ ...campaign, source: 'ngo' })),
  ];
  const userIds = new Set(users.map(user => user.id));
  const organizationIds = new Set(organizations.map(organization => organization.id));
  const campaignIds = new Set(campaigns.map(campaign => campaign.id));
  const organizationByName = name => organizations.find(organization => organization.name === name)?.id || null;

  add('users', ['id','email','name','first_name','last_name','phone','role','role_label','password_hash','status','data'], users.map(user => [user.id,user.email,user.name,user.firstName ?? null,user.lastName ?? null,user.phone ?? null,user.role,user.roleLabel ?? null,user.passwordHash,user.status || 'Activo',sqlJson(user)]));
  add('organizations', ['id','account_id','name','category','location','email','phone','representative','status','data'], organizations.map(organization => [organization.id,userIds.has(organization.accountId) ? organization.accountId : null,organization.name,organization.category ?? null,organization.location ?? null,organization.email ?? null,organization.phone ?? null,organization.representative ?? null,organization.status || 'Pendiente de verificación',sqlJson(organization)]));
  add('campaigns', ['id','source','organization_id','title','category','type','status','goal','raised','start_date','end_date','data'], campaigns.filter(campaign => organizationIds.has(campaign.organizationId)).map(campaign => [campaign.id,campaign.source,campaign.organizationId,campaign.title,campaign.category ?? null,campaign.type ?? null,campaign.status || 'Borrador',Number(campaign.goal || 0),Number(campaign.raised || 0),campaign.startDate || campaign.publishedAt || null,campaign.endDate || null,sqlJson(campaign)]));
  add('campaign_products', ['campaign_id','product_id','name','category','required_quantity','received_quantity','data'], (state.ngoCampaigns || []).flatMap(campaign => (campaign.products || []).map(product => [campaign.id,product.id,product.name,product.category ?? null,Number(product.required || 0),Number(product.received || 0),sqlJson(product)])));
  add('product_needs', ['id','organization_id','name','category','requested_quantity','received_quantity','urgency','data'], (state.productNeeds || []).filter(need => organizationIds.has(need.organizationId)).map(need => [need.id,need.organizationId,need.name,need.category ?? null,Number(need.requested || 0),Number(need.received || 0),need.urgency ?? null,sqlJson(need)]));

  const productDonations = (state.productDonations || []).filter(donation => organizationIds.has(donation.organizationId));
  add('product_donations', ['id','donor_id','organization_id','product_name','quantity','status','created_at_label','data'], productDonations.map(donation => [donation.id,userIds.has(donation.donorId) ? donation.donorId : null,donation.organizationId,donation.productName || donation.name,Number(donation.quantity || donation.offeredQuantity || 0),donation.status || 'Pendiente de coordinación',donation.createdAt || donation.date || null,sqlJson(donation)]));
  add('product_donation_photos', ['donation_id','position','photo_name'], productDonations.flatMap(donation => (donation.photoNames || []).map((name,index) => [donation.id,index + 1,name])));

  const moneyDonations = state.moneyDonations || [];
  add('money_donations', ['id','donor_id','organization_id','campaign_id','amount','status','date_label','data'], moneyDonations.map(donation => [donation.id,userIds.has(donation.donorId) ? donation.donorId : null,organizationIds.has(donation.organizationId) ? donation.organizationId : organizationByName(donation.organization),campaignIds.has(donation.campaignId) ? donation.campaignId : null,Number(donation.amount || 0),donation.status || 'Confirmada',donation.date || null,sqlJson(donation)]));
  const drafts = (state.drafts || []).filter(draft => userIds.has(draft.donorId) && campaignIds.has(draft.campaignId));
  add('money_donation_drafts', ['id','donor_id','campaign_id','amount','frequency','data'], drafts.map(draft => [draft.draftId,draft.donorId,draft.campaignId,Number(draft.amount || 0),draft.frequency || 'Donación única',sqlJson(draft)]));
  const draftIds = new Set(drafts.map(draft => draft.draftId));
  add('payment_attempts', ['id','draft_id','donor_id','result','status','data'], (state.attempts || []).filter(attempt => draftIds.has(attempt.draftId) && userIds.has(attempt.donorId)).map(attempt => [attempt.id,attempt.draftId,attempt.donorId,attempt.result,attempt.status ?? null,sqlJson(attempt)]));
  add('user_favorites', ['user_id','campaign_id'], Object.entries(state.favorites || {}).flatMap(([userId,ids]) => (ids || []).filter(campaignId => userIds.has(userId) && campaignIds.has(campaignId)).map(campaignId => [userId,campaignId])));
  add('admin_users', ['id','name','email','role','status','data'], (state.adminUsers || []).map(user => [user.id,user.name,user.email,user.role,user.status || 'Activo',sqlJson(user)]));
  add('moderation_reports', ['id','type','target','status','date_label','data'], (state.reports || []).map(report => [report.id,report.type,report.target,report.status,report.date || null,sqlJson(report)]));
  add('admin_history', ['id','actor','action','target','date_label','data'], (state.history || []).map(entry => [entry.id,entry.actor ?? null,entry.action ?? null,entry.target ?? null,entry.date ?? null,sqlJson(entry)]));
  return tables;
}

// Las claves primarias ocupan las primeras columnas de cada proyección.
async function syncRelationalTables(connection, previous, next) {
  const before = relationalRows(previous);
  const after = relationalRows(next);
  const assignment = column => `\`${column}\` = ?`;
  // Primero se eliminan las referencias hijas, solo para bajas explícitas.
  for (const [table, { columns, size, rows }] of [...before].reverse()) {
    const where = columns.slice(0, size).map(assignment).join(' AND ');
    for (const [key, row] of rows) {
      if (!after.get(table).rows.has(key)) {
        await connection.execute(`DELETE FROM \`${table}\` WHERE ${where}`, row.slice(0, size));
      }
    }
  }
  for (const [table, { columns, size, rows }] of after) {
    const where = columns.slice(0, size).map(assignment).join(' AND ');
    for (const [key, row] of rows) {
      const old = before.get(table).rows.get(key);
      if (!old) {
        const names = columns.map(name => `\`${name}\``).join(',');
        await connection.execute(`INSERT INTO \`${table}\` (${names}) VALUES (${columns.map(() => '?').join(',')})`, row);
        continue;
      }
      const changed = columns.flatMap((_, i) => row[i] !== old[i] ? [i] : []);
      if (!changed.length) continue;
      const set = changed.map(i => assignment(columns[i])).join(', ');
      const values = changed.map(i => row[i]).concat(row.slice(0, size));
      await connection.execute(`UPDATE \`${table}\` SET ${set} WHERE ${where}`, values);
    }
  }
}

const parseData = data => typeof data === 'string' ? JSON.parse(data) : data;
// Las credenciales y los permisos siempre se leen de users, incluso con una instantánea.
const userColumns = 'id,email,name,first_name,last_name,phone,role,role_label,password_hash,status,data';
function account(row) {
  const { data, first_name, last_name, role_label, password_hash, ...fields } = row;
  return { ...parseData(data), ...fields, firstName: first_name, lastName: last_name,
    roleLabel: role_label, passwordHash: password_hash };
}

async function readState(connection, rows) {
  const state = rows.length ? parseData(rows[0].state_data) : await loadRelationalTables(connection);
  const [users] = await connection.query('SELECT ' + userColumns + ' FROM users');
  const accounts = new Map(users.map(row => [row.id, account(row)]));
  // No descartar silenciosamente usuarios si una importación fue incompleta.
  if (state.users?.some(user => !accounts.has(user.id))) throw new Error('Faltan cuentas de la instantánea en users.');
  state.users = [...accounts.values()];
  return state;
}

async function loadRelationalTables(connection) {
  const query = async sql => (await connection.query(sql))[0];
  const state = { campaigns: [], ngoCampaigns: [], favorites: {} };
  const collections = {
    organizations: 'organizations', productNeeds: 'product_needs',
    productDonations: 'product_donations', moneyDonations: 'money_donations',
    drafts: 'money_donation_drafts', attempts: 'payment_attempts',
    adminUsers: 'admin_users', reports: 'moderation_reports', history: 'admin_history',
  };
  for (const [name, table] of Object.entries(collections)) {
    const rows = await query(`SELECT data FROM \`${table}\``);
    state[name] = rows.map(row => parseData(row.data));
  }
  for (const { source, data } of await query('SELECT source, data FROM campaigns')) {
    (source === 'ngo' ? state.ngoCampaigns : state.campaigns).push(parseData(data));
  }
  const products = Map.groupBy(await query('SELECT campaign_id, data FROM campaign_products'), row => row.campaign_id);
  for (const campaign of state.ngoCampaigns) {
    campaign.products = (products.get(campaign.id) || []).map(row => parseData(row.data));
  }
  const photos = Map.groupBy(await query('SELECT donation_id, photo_name FROM product_donation_photos ORDER BY position'), row => row.donation_id);
  for (const donation of state.productDonations) {
    donation.photoNames = (photos.get(donation.id) || []).map(row => row.photo_name);
  }
  for (const { user_id, campaign_id } of await query('SELECT user_id, campaign_id FROM user_favorites')) {
    (state.favorites[user_id] ??= []).push(campaign_id);
  }
  return state;
}

export function seed() {
  const s = structuredClone(snapshot);
  const organizations = s.admin.demoOrganizations;
  organizations.find(x => x.id === 'org-001').accountId = 'demo-ngo';
  const users = s.auth.demoAccounts.map(({ password, ...u }) => ({ ...u, passwordHash: hashPassword(password), status: 'Activo' }));
  // Los catálogos originales contienen ONG distintas a las del panel: se crean referencias por nombre.
  const names = new Set([...s.campaigns.campaignCatalog, ...s.products.productNeeds].map(x => x.organization));
  for (const name of names) if (!organizations.some(o => o.name === name)) organizations.push({ id: 'catalog-' + organizations.length, name, status: 'Verificada', catalogOnly: true });
  const organizationId = name => organizations.find(o => o.name === name)?.id;
  const campaigns = s.campaigns.campaignCatalog.map(c => ({ ...c, organizationId: organizationId(c.organization), ...s.campaigns.campaignDetails[c.id] }));
  const ngoCampaigns = Object.values(s.ngo.demoNgoData).flatMap(n => n.campaigns).map(c => ({ ...c, organizationId: organizationId(c.organization) }));
  const productNeeds = s.products.productNeeds.map(p => ({ ...p, organizationId: organizationId(p.organization) }));
  const productDonations = s.donations.initialProductDonations.map(d => ({ ...d, donorId: 'demo-donor', organizationId: organizationId(d.destinationName) }));
  for (const n of Object.values(s.ngo.demoNgoData)) for (const d of n.products) productDonations.push({ ...d, organizationId: 'org-001', campaignId: ngoCampaigns.find(c => c.title === d.campaign)?.id, productName: d.name, quantity: d.offeredQuantity, donorName: d.donor, createdAt: d.date, status: d.status === 'Recibido' ? 'Entregado' : d.status, isDemo: true });
  const moneyDonations = s.donor.demoMoneyDonations.map(d => ({ ...d, donorId: 'demo-donor', organizationId: organizationId(d.organization), isDemo: true }));
  for (const n of Object.values(s.ngo.demoNgoData)) for (const d of n.moneyDonations) moneyDonations.push({ ...d, organizationId: 'org-001', campaignId: ngoCampaigns.find(c => c.title === d.campaign)?.id, donorName: d.donor });
  return { users, organizations, campaigns, ngoCampaigns, productNeeds, productDonations, moneyDonations, favorites: { 'demo-donor': ['aulas-abiertas', 'raices-verdes'] }, drafts: [], attempts: [], reports: s.admin.demoModerationReports, adminUsers: s.admin.demoAdminUsers, history: [] };
}
export function createStore(file = resolve('data/db.json')) {
  mkdirSync(dirname(file), { recursive: true });
  let db = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : seed();
  const persist = value => { writeFileSync(file + '.tmp', JSON.stringify(value, null, 2)); renameSync(file + '.tmp', file); };
  if (!existsSync(file)) persist(db);
  return {
    get data() { return db; },
    ready: Promise.resolve(),
    findAccount: email => db.users.find(user => user.email === email),
    // Transacción síncrona: una escritura no intercala cambios con otra petición.
    // Se confirma en memoria solo después de persistir correctamente.
    change(fn) { const next = structuredClone(db); const result = fn(next); persist(next); db = next; return result; },
    close: async () => {},
  };
}

export function mysqlOptions(env = process.env) {
  const enabled = (env.DB_SSL ?? 'false').trim().toLowerCase();
  if (!['true', 'false'].includes(enabled)) throw new Error('DB_SSL debe ser true o false.');
  const options = {
    host: env.DB_HOST || '127.0.0.1', port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || 'root', password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'alma_colectiva',
  };
  if (enabled === 'true') {
    const path = env.DB_SSL_CA || 'isrgrootx1.pem';
    options.ssl = {
      ca: readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', path)),
      rejectUnauthorized: true, verifyIdentity: true,
    };
  }
  return options;
}

export function createMysqlStore(options = {}) {
  const pool = createPool({ ...mysqlOptions(), ...options, connectionLimit: 5, charset: 'utf8mb4' });
  let db;
  let writes = Promise.resolve();
  const selectState = 'SELECT state_data FROM app_runtime_state WHERE state_id = 1';
  const ready = (async () => {
    const connection = await pool.getConnection();
    try {
      // TiDB y XAMPP comparten la misma transacción de arranque. Solo se ejecutan SELECT.
      await connection.beginTransaction();
      try {
        const [rows] = await connection.execute(selectState);
        db = await readState(connection, rows);
      } finally {
        await connection.rollback();
      }
    } finally {
      connection.release();
    }
  })();

  return {
    get data() {
      if (!db) throw new Error('La base MySQL todavía no terminó de cargar.');
      return db;
    },
    ready,
    async findAccount(email) {
      const [rows] = await pool.execute('SELECT ' + userColumns + ' FROM users WHERE email = ?', [email]);
      return rows.length ? account(rows[0]) : null;
    },
    change(fn) {
      const operation = writes.then(async () => {
        await ready;
        let next, result;
        const connection = await pool.getConnection();
        try {
          await connection.beginTransaction();
          const [rows] = await connection.execute(selectState + ' FOR UPDATE');
          const previous = await readState(connection, rows);
          next = structuredClone(previous);
          result = fn(next);
          await syncRelationalTables(connection, previous, next);
          const sql = rows.length
            ? 'UPDATE app_runtime_state SET state_data = ? WHERE state_id = 1'
            : 'INSERT INTO app_runtime_state (state_id, state_data) VALUES (1, ?)';
          await connection.execute(sql, [JSON.stringify(next)]);
          await connection.commit();
        } catch (error) {
          await connection.rollback();
          throw error;
        } finally {
          connection.release();
        }
        db = next;
        return result;
      });
      writes = operation.then(() => undefined, () => undefined);
      return operation;
    },
    async close() {
      await writes;
      await pool.end();
    },
  };
}
