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
async function insertRows(connection, table, columns, rows) {
  if (!rows.length) return;
  const rowPlaceholders = `(${columns.map(() => '?').join(',')})`;
  const placeholders = rows.map(() => rowPlaceholders).join(',');
  const names = columns.map(column => `\`${column}\``).join(',');
  await connection.query(`INSERT INTO \`${table}\` (${names}) VALUES ${placeholders}`, rows.flat());
}
async function syncRelationalTables(connection, state) {
  for (const table of ['payment_attempts','money_donation_drafts','money_donations','product_donation_photos','product_donations','product_needs','campaign_products','user_favorites','campaigns','organizations','users','admin_users','moderation_reports','admin_history']) {
    await connection.query(`DELETE FROM \`${table}\``);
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

  await insertRows(connection, 'users', ['id','email','name','first_name','last_name','phone','role','role_label','password_hash','status','data'], users.map(user => [user.id,user.email,user.name,user.firstName ?? null,user.lastName ?? null,user.phone ?? null,user.role,user.roleLabel ?? null,user.passwordHash,user.status || 'Activo',sqlJson(user)]));
  await insertRows(connection, 'organizations', ['id','account_id','name','category','location','email','phone','representative','status','data'], organizations.map(organization => [organization.id,userIds.has(organization.accountId) ? organization.accountId : null,organization.name,organization.category ?? null,organization.location ?? null,organization.email ?? null,organization.phone ?? null,organization.representative ?? null,organization.status || 'Pendiente de verificación',sqlJson(organization)]));
  await insertRows(connection, 'campaigns', ['id','source','organization_id','title','category','type','status','goal','raised','start_date','end_date','data'], campaigns.filter(campaign => organizationIds.has(campaign.organizationId)).map(campaign => [campaign.id,campaign.source,campaign.organizationId,campaign.title,campaign.category ?? null,campaign.type ?? null,campaign.status || 'Borrador',Number(campaign.goal || 0),Number(campaign.raised || 0),campaign.startDate || campaign.publishedAt || null,campaign.endDate || null,sqlJson(campaign)]));
  await insertRows(connection, 'campaign_products', ['campaign_id','product_id','name','category','required_quantity','received_quantity','data'], (state.ngoCampaigns || []).flatMap(campaign => (campaign.products || []).map(product => [campaign.id,product.id,product.name,product.category ?? null,Number(product.required || 0),Number(product.received || 0),sqlJson(product)])));
  await insertRows(connection, 'product_needs', ['id','organization_id','name','category','requested_quantity','received_quantity','urgency','data'], (state.productNeeds || []).filter(need => organizationIds.has(need.organizationId)).map(need => [need.id,need.organizationId,need.name,need.category ?? null,Number(need.requested || 0),Number(need.received || 0),need.urgency ?? null,sqlJson(need)]));

  const productDonations = (state.productDonations || []).filter(donation => organizationIds.has(donation.organizationId));
  await insertRows(connection, 'product_donations', ['id','donor_id','organization_id','product_name','quantity','status','created_at_label','data'], productDonations.map(donation => [donation.id,userIds.has(donation.donorId) ? donation.donorId : null,donation.organizationId,donation.productName || donation.name,Number(donation.quantity || donation.offeredQuantity || 0),donation.status || 'Pendiente de coordinación',donation.createdAt || donation.date || null,sqlJson(donation)]));
  await insertRows(connection, 'product_donation_photos', ['donation_id','position','photo_name'], productDonations.flatMap(donation => (donation.photoNames || []).map((name,index) => [donation.id,index + 1,name])));

  const moneyDonations = state.moneyDonations || [];
  await insertRows(connection, 'money_donations', ['id','donor_id','organization_id','campaign_id','amount','status','date_label','data'], moneyDonations.map(donation => [donation.id,userIds.has(donation.donorId) ? donation.donorId : null,organizationIds.has(donation.organizationId) ? donation.organizationId : organizationByName(donation.organization),campaignIds.has(donation.campaignId) ? donation.campaignId : null,Number(donation.amount || 0),donation.status || 'Confirmada',donation.date || null,sqlJson(donation)]));
  const drafts = (state.drafts || []).filter(draft => userIds.has(draft.donorId) && campaignIds.has(draft.campaignId));
  await insertRows(connection, 'money_donation_drafts', ['id','donor_id','campaign_id','amount','frequency','data'], drafts.map(draft => [draft.draftId,draft.donorId,draft.campaignId,Number(draft.amount || 0),draft.frequency || 'Donación única',sqlJson(draft)]));
  const draftIds = new Set(drafts.map(draft => draft.draftId));
  await insertRows(connection, 'payment_attempts', ['id','draft_id','donor_id','result','status','data'], (state.attempts || []).filter(attempt => draftIds.has(attempt.draftId) && userIds.has(attempt.donorId)).map(attempt => [attempt.id,attempt.draftId,attempt.donorId,attempt.result,attempt.status ?? null,sqlJson(attempt)]));
  await insertRows(connection, 'user_favorites', ['user_id','campaign_id'], Object.entries(state.favorites || {}).flatMap(([userId,ids]) => (ids || []).filter(campaignId => userIds.has(userId) && campaignIds.has(campaignId)).map(campaignId => [userId,campaignId])));
  await insertRows(connection, 'admin_users', ['id','name','email','role','status','data'], (state.adminUsers || []).map(user => [user.id,user.name,user.email,user.role,user.status || 'Activo',sqlJson(user)]));
  await insertRows(connection, 'moderation_reports', ['id','type','target','status','date_label','data'], (state.reports || []).map(report => [report.id,report.type,report.target,report.status,report.date || null,sqlJson(report)]));
  await insertRows(connection, 'admin_history', ['id','actor','action','target','date_label','data'], (state.history || []).map(entry => [entry.id,entry.actor ?? null,entry.action ?? null,entry.target ?? null,entry.date ?? null,sqlJson(entry)]));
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
    // Transacción síncrona: una escritura no intercala cambios con otra petición.
    // Se confirma en memoria solo después de persistir correctamente.
    change(fn) { const next = structuredClone(db); const result = fn(next); persist(next); db = next; return result; },
    close: async () => {},
  };
}

export function createMysqlStore({ file = resolve(process.env.DATA_FILE || 'data/db.json'), host = process.env.DB_HOST || '127.0.0.1', port = Number(process.env.DB_PORT || 3306), user = process.env.DB_USER || 'root', password = process.env.DB_PASSWORD || '', database = process.env.DB_NAME || 'alma_colectiva' } = {}) {
  const pool = createPool({ host, port, user, password, database, waitForConnections: true, connectionLimit: 5, queueLimit: 0, charset: 'utf8mb4' });
  let db;
  let writes = Promise.resolve();
  const ready = (async () => {
    await pool.query(`CREATE TABLE IF NOT EXISTS app_runtime_state (
      state_id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      state_data JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
    await pool.query('ALTER TABLE product_donations MODIFY COLUMN donor_id VARCHAR(100) NULL');
    await pool.query('ALTER TABLE money_donations MODIFY COLUMN donor_id VARCHAR(100) NULL');
    const [rows] = await pool.execute('SELECT state_data FROM app_runtime_state WHERE state_id = 1');
    if (rows.length) {
      const stored = rows[0].state_data;
      db = typeof stored === 'string' ? JSON.parse(stored) : stored;
    } else {
      db = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : seed();
      await pool.execute('INSERT INTO app_runtime_state (state_id, state_data) VALUES (1, ?)', [JSON.stringify(db)]);
    }
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await syncRelationalTables(connection, db);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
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
    change(fn) {
      const operation = writes.then(async () => {
        await ready;
        const next = structuredClone(db);
        const result = fn(next);
        const connection = await pool.getConnection();
        try {
          await connection.beginTransaction();
          await connection.execute('UPDATE app_runtime_state SET state_data = ? WHERE state_id = 1', [JSON.stringify(next)]);
          await syncRelationalTables(connection, next);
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
