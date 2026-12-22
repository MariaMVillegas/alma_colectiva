import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mercadoPago } from '../src/mercadopago.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { createConnection } from 'mysql2/promise';
import { createHmac, randomBytes } from 'node:crypto';
import { mysqlOptions } from '../src/store.js';

test('TLS valida el certificado y la identidad del servidor', () => {
  const { ssl } = mysqlOptions({ DB_SSL: 'true', DB_SSL_CA: 'isrgrootx1.pem' });
  assert.equal(ssl.rejectUnauthorized, true);
  assert.equal(ssl.verifyIdentity, true);
  assert.match(ssl.ca.toString(), /BEGIN CERTIFICATE/);
  assert.throws(() => mysqlOptions({ DB_SSL: 'true', DB_SSL_CA: 'missing.pem' }), { code: 'ENOENT' });
  assert.equal(mysqlOptions({ DB_SSL: 'false' }).ssl, undefined);
});

test('API Alma Colectiva: flujos, permisos, CORS y persistencia', async t => {
  const dir = mkdtempSync(join(tmpdir(),'alma-test-')), dataFile = join(dir,'db.json');
  const driver = process.env.TEST_MYSQL === '1' ? 'mysql' : 'json';
  let connection, app, server;
  const database = 'alma_test_' + randomBytes(10).toString('hex');
  if (driver === 'mysql') {
    const env = process.env;
    connection = await createConnection({host:env.DB_HOST,port:env.DB_PORT,user:env.DB_USER,password:env.DB_PASSWORD});
    await connection.query('CREATE DATABASE ' + database + ' CHARACTER SET utf8mb4');
    env.DB_NAME = database;
  }
  t.after(async () => {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
    await app?.locals.closeStore();
    if (connection) {
      await connection.query('DROP DATABASE ' + database);
      await connection.end();
    }
    rmSync(dir,{ recursive:true,force:true });
  });
  if (connection) {
    await connection.query('USE ' + database);
    const sql = readFileSync(new URL('../alma_colectiva_xampp.sql', import.meta.url),'utf8');
    await connection.query('SET NAMES utf8mb4');
    for (const statement of sql.match(/CREATE TABLE IF NOT EXISTS [^;]+ENGINE=InnoDB;/g)) await connection.query(statement);
    for (const statement of sql.match(/^INSERT IGNORE INTO [\s\S]*?;$/gm)) await connection.query(statement);
    await connection.query("INSERT INTO admin_history (id, data) VALUES ('imported', JSON_OBJECT('id','imported'))");
  }
  const env = { MP_ACCESS_TOKEN: 'TEST-fixture', MP_WEBHOOK_SECRET: 'fixture', FRONTEND_URL: 'https://front.example' };
  let order, payment, creates = 0;
  const mp = mercadoPago({ env, request: async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer TEST-fixture');
    if (options.method === 'POST') {
      creates++;
      const body = JSON.parse(options.body);
      assert.equal(url, 'https://api.mercadopago.com/v1/orders');
      assert.equal(options.headers['X-Idempotency-Key'], draft.draftId.slice(6));
      assert.equal(body.processing_mode, 'manual');
      assert.equal(body.total_amount, '25.50');
      assert.equal(body.config.online.success_url, env.FRONTEND_URL + '/donar/comprobante/' + draft.draftId);
      order = { ...body, id: 'ORDTST123', currency: 'PEN', status: 'created', checkout_url: 'https://www.mercadopago.com.pe/checkout/v1/redirect?order_id=ORDTST123' };
    } else if (url.endsWith('/payments/456')) return Response.json(payment);
    else assert.equal(url, 'https://api.mercadopago.com/v1/orders/ORDTST123');
    return Response.json(order);
  } });
  assert.equal(mercadoPago({ env: { ...env, MP_ACCESS_TOKEN: 'APP_USR-invalid' } }).enabled, false);
  async function start() {
    app = createApp({dataFile, driver, mp});
    await app.locals.ready;
    server = app.listen(0,'127.0.0.1');
    await once(server,'listening');
  }
  await start();
  let base = `http://127.0.0.1:${server.address().port}/api`;
  if (connection) {
    assert.equal((await connection.query('SELECT * FROM app_runtime_state'))[0].length, 0);
    await connection.query("UPDATE admin_history SET actor = 'external' WHERE id = 'imported'");
  }
  assert.equal((await call('/health')).persistence, connection ? 'MySQL' : 'JSON');
  async function call(path, method='GET', body, token, expected=200, headers={}) {
    const response = await fetch(base+path,{ method, headers:{ ...(body !== undefined ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization:`Bearer ${token}`} : {}), ...headers }, body:body === undefined ? undefined : JSON.stringify(body) });
    const value = response.status === 204 ? null : await response.json();
    assert.equal(response.status,expected,JSON.stringify(value)); return value;
  }
  let donor, ngo, admin, other, campaign, donation, draft;
  await t.test('administración de cuentas de los tres roles', async () => {
    const primary = await call('/auth/login','POST',{email:'admin@demo.pe',password:'AlmaDemo1'});
    const manage = (path, method, body, status) => call('/admin/users'+path,method,body,primary.token,status);
    assert.equal((await manage('')).length,3);
    await manage('/demo-admin','DELETE',undefined,409);
    for (const role of ['donor','ngo','admin']) {
      const values = { role, name:'Equipo Test', firstName:'Ana Luz', lastName:'De Castro', email:role+'@example.org', password:'TestPass123' };
      const row = await manage('','POST',values,201);
      await manage('','POST',values,409);
      const path = '/'+row.id;
      const session = await call('/auth/login','POST',values);
      assert.equal(session.user.role,role);
      if (role === 'ngo') await call('/ngo/dashboard','GET',undefined,session.token);
      if (role === 'admin') await call('/admin/users/demo-admin','PUT',{status:'Inactivo'},session.token,409);
      const changed = await manage(path,'PUT',{status:'Inactivo', email:'new-'+values.email});
      if (role === 'donor') assert.equal(changed.firstName,'Ana Luz');
      await call('/auth/me','GET',undefined,session.token,401);
      await manage(path,'PUT',{status:'Activo'});
      await call('/auth/me','GET',undefined,session.token,401);
      const login = {email:changed.email,password:values.password};
      await call('/auth/login','POST',login);
      await manage(path,'DELETE');
      await call('/auth/login','POST',login,undefined,401);
    }
  });
  await t.test('catálogos originales y CORS preflight',async () => {
    assert.equal((await call('/campaigns')).length,9);
    assert.equal((await call('/product-needs')).length,8);
    assert.equal((await call('/campaigns/aulas-abiertas')).title,'Aulas abiertas para el barrio');
    assert.ok((await call('/catalogs')).frequencies.includes('Donación recurrente'));
    const r = await fetch(base+'/auth/login',{method:'OPTIONS',headers:{Origin:'http://localhost:5173','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,authorization'}});
    assert.equal(r.status,204); assert.equal(r.headers.get('Access-Control-Allow-Origin'),'http://localhost:5173');
    await call('/health','GET',undefined,undefined,403,{Origin:'https://invalid.example'});
    await call('/campaigns/missing','GET',undefined,undefined,404);
  });
  await t.test('autenticación por rol, registro, perfil y rechazo de privilegios',async () => {
    donor = await call('/auth/login','POST',{email:'donante@demo.pe',password:'AlmaDemo1'});
    ngo = await call('/auth/login','POST',{email:'ong@demo.pe',password:'AlmaDemo1'});
    admin = await call('/auth/login','POST',{email:'admin@demo.pe',password:'AlmaDemo1'});
    assert.equal(donor.user.passwordHash,undefined);
    await call('/auth/forgot-password','POST',{email:'nadie@example.com'},undefined,501);
    await call('/auth/login','POST',{email:'donante@demo.pe',password:'wrong'},undefined,401);
    await call('/admin/users','GET',undefined,donor.token,403);
    await call('/me/dashboard','GET',undefined,undefined,401);
    other = await call('/auth/register/donor','POST',{name:'Ana',lastName:'Prueba',email:'ana.test@example.com',password:'Password123',role:'admin'},undefined,201);
    assert.equal(other.user.role,'donor');
    await call('/me/profile','PATCH',{email:'donante@demo.pe'},other.token,409);
    await call('/me/profile','PATCH',{email:'ana.changed@example.com'},other.token);
    assert.equal((await call('/auth/login','POST',{email:'ana.changed@example.com',password:'Password123'})).user.id,other.user.id);
    await call('/me/profile','PATCH',{email:'ana.test@example.com'},other.token);
    assert.deepEqual(await call('/me/money-donations','GET',undefined,other.token),[]);
    await call('/auth/register/donor','POST',{name:'Ana',lastName:'Prueba',email:'ana.test@example.com',password:'Password123'},undefined,409);
    assert.equal((await call('/me/profile','PATCH',{firstName:'Luz',lastName:'Prueba',role:'admin'},other.token)).role,'donor');
  });
  await t.test('favoritos idempotentes',async () => {
    await call('/me/favorites/aulas-abiertas','PUT',{},other.token);
    assert.deepEqual(await call('/me/favorites/aulas-abiertas','PUT',{},other.token),['aulas-abiertas']);
    assert.deepEqual(await call('/me/favorites/aulas-abiertas','DELETE',undefined,other.token),[]);
  });
  await t.test('campaña ONG, revisión administrativa y aislamiento de propietario',async () => {
    const input = { title:'Campaña de prueba',description:'Libros para estudiantes',category:'Educación',location:'Cusco',image:'',startDate:'2026-11-12',endDate:'2027-01-12',type:'Ambas',goal:1000,products:[{name:'Libros',category:'Libros',required:50}],status:'Pendiente de revisión' };
    campaign = await call('/ngo/campaigns','POST',input,ngo.token,201);
    await call(`/campaigns/${campaign.id}`,'GET',undefined,undefined,404);
    campaign = await call(`/admin/campaigns/${campaign.id}`,'PATCH',{status:'Publicada'},admin.token);
    assert.equal((await call(`/campaigns/${campaign.id}`)).status,'Activa');
    const ngo2 = await call('/auth/register/ngo','POST',{organizationName:'ONG Nueva',institutionalEmail:'newngo@example.com',password:'Password123',description:'Proyecto de prueba',category:'Educación',district:'Abancay',department:'Apurímac',address:'Calle de prueba',phone:'999000111',representativeName:'Representante'},undefined,201);
    await call(`/ngo/campaigns/${campaign.id}`,'PUT',input,ngo2.token,403);
    await call('/ngo/campaigns','POST',input,ngo2.token,409);
    await call(`/admin/organizations/${ngo2.user.id}`,'PATCH',{status:'Verificada'},admin.token);
    const created = await call('/ngo/campaigns','POST',{...input,status:'Borrador'},ngo2.token,201);
    await call(`/ngo/campaigns/${created.id}`,'DELETE',undefined,ngo2.token,204);
    assert.equal((await call('/auth/me','GET',undefined,ngo2.token)).verificationStatus,'Verificada');
  });
  await t.test('donación de producto, coordinación, recepción única y acumulados',async () => {
    const input = { campaignId:campaign.id,campaignProductId:campaign.products[0].id, productName:'Libros',description:'Libros nuevos',category:'Libros',quantity:3,condition:'Nuevo',department:'Cusco',province:'Cusco',district:'Cusco',modality:'Entrega directa',photoNames:['libros.jpg'] };
    donation = await call('/product-donations','POST',input,donor.token,201);
    await call(`/me/product-donations/${donation.id}/cancel`,'PATCH',{},other.token,403);
    await call(`/ngo/product-donations/${donation.id}`,'PATCH',{status:'Recibido',receivedQuantity:3,receivedDate:'2026-11-12'},ngo.token,409);
    await call(`/ngo/product-donations/${donation.id}`,'PATCH',{status:'En coordinación'},ngo.token);
    await call(`/ngo/product-donations/${donation.id}`,'PATCH',{status:'Recibido',receivedQuantity:4,receivedDate:'2026-11-12'},ngo.token,400);
    await call(`/ngo/product-donations/${donation.id}`,'PATCH',{status:'Recibido',receivedQuantity:3,receivedDate:'2026-11-12'},ngo.token);
    await call(`/ngo/product-donations/${donation.id}`,'PATCH',{status:'Recibido',receivedQuantity:3,receivedDate:'2026-11-12'},ngo.token,409);
    assert.equal((await call('/me/product-donations','GET',undefined,donor.token)).find(d=>d.id===donation.id).status,'Entregado');
    assert.equal((await call('/ngo/campaigns','GET',undefined,ngo.token)).find(c=>c.id===campaign.id).products[0].received,3);
    await call('/product-donations','POST',{...input,quantity:-1},donor.token,400);
    await call('/product-donations','POST',{...input,destination:23},donor.token,400);
    const cancel = await call('/product-donations','POST',{...input,campaignId:undefined,campaignProductId:undefined,destination:'need:libros-biblioteca'},donor.token,201);
    assert.equal((await call(`/me/product-donations/${cancel.id}/cancel`,'PATCH',{},donor.token)).status,'Cancelado');
  });
  await t.test('Checkout Pro con respuestas de prueba: aprobado, pendiente, rechazado e idempotencia',async () => {
    const draftInput = { campaignId:campaign.id, amount:25.50, frequency:'Donación única', requestId:'7d630956-8c1b-437d-9c52-60b8dfe87e02' };
    draft = await call('/money-donation-drafts','POST',draftInput,donor.token,201);
    assert.equal((await call('/money-donation-drafts','POST',draftInput,donor.token,201)).draftId, draft.draftId);
    await call('/money-donation-drafts','POST',{ ...draftInput, amount:100 },donor.token,409);
    const totals = async () => [
      (await call('/me/dashboard','GET',undefined,donor.token)).totalDonated,
      (await call('/admin/dashboard','GET',undefined,admin.token)).totalMoney,
    ];
    const before = await totals();
    const input = { draftId: draft.draftId, testResult: 'approved' };
    await call('/payment-attempts','POST',input,other.token,404);
    const checkout = () => call('/payment-attempts','POST',input,donor.token,201);
    const first = await checkout();
    assert.equal(first.result, 'pending');
    assert.equal((await checkout()).id, first.id);
    assert.equal(creates, 1);
    const verify = (expected = 200) => call('/checkout/' + draft.draftId + '/verify','POST',{},donor.token,expected);
    const webhook = (id, valid = true) => {
      const ts = Math.floor(Date.now()/1000);
      const v1 = createHmac('sha256', valid ? env.MP_WEBHOOK_SECRET : 'invalid')
        .update(`id:${id.toLowerCase()};request-id:request;ts:${ts};`).digest('hex');
      return call('/mercadopago/webhook?data.id=' + id,'POST',{ status: 'approved' },null,valid ? 200 : 401,
        { 'x-request-id':'request', 'x-signature':`ts=${ts},v1=${v1}` });
    };
    await webhook(order.id, false);
    await webhook(order.id);
    assert.equal((await verify()).result, 'pending');
    order.status = 'failed';
    assert.equal((await verify()).result, 'rejected');
    Object.assign(order, { status:'processed', status_detail:'accredited', total_paid_amount:'12.50' });
    await verify(409);
    order.total_paid_amount = '25.50';
    order.currency = 'USD';
    await verify(409);
    order.currency = 'PEN';
    order.external_reference = 'wrong';
    await verify(409);
    order.external_reference = draft.draftId;
    assert.equal((await call('/campaigns/' + campaign.id)).testRaised, undefined);
    payment = { id:456, live_mode:false, external_reference:draft.draftId, currency_id:'PEN' };
    await Promise.all([webhook(order.id), webhook('456'), verify(), verify()]);
    const approved = await verify();
    assert.equal(approved.result, 'approved');
    const progress = await call('/campaigns/' + campaign.id);
    assert.equal(progress.raised, 0);
    assert.equal(progress.testRaised, 25.5);
    assert.deepEqual(await totals(), before);
    assert.equal((await call('/checkout/progress'))[campaign.id], 25.5);
    for (const session of [admin, ngo, donor]) {
      const records = await call('/checkout/history','GET',undefined,session.token);
      assert.equal(records.filter(r => r.isTest && r.id === approved.id).length, 1);
    }
    assert.deepEqual(await call('/checkout/history','GET',undefined,other.token), []);
    if (connection) {
      for (const table of ['payment_attempts','money_donations']) {
        const [rows] = await connection.execute('SELECT id FROM ' + table + ' WHERE id = ?', [approved.id]);
        assert.equal(rows.length, 1);
      }
    }
    await call(`/payment-attempts/${approved.id}`,'GET',undefined,other.token,403);
    assert.equal((await call('/ngo/money-donations','GET',undefined,ngo.token)).filter(d=>d.id===approved.id).length,1);
    await call('/money-donation-drafts','POST',{campaignId:campaign.id,amount:0.001},donor.token,400);
  });
  await t.test('moderación, bloqueo inmediato, protección admin y campañas ocultas',async () => {
    await call('/admin/users/demo-admin','PATCH',{status:'Inactivo'},admin.token,409);
    await call(`/admin/users/${other.user.id}`,'PATCH',{status:'Inactivo'},admin.token);
    await call('/auth/me','GET',undefined,other.token,401);
    await call('/admin/reports/REP-031','PATCH',{status:'Resuelto',note:'Revisado'},admin.token);
    await call('/admin/organizations/org-001','PATCH',{status:'Rechazada',reason:'Prueba'},admin.token);
    await call(`/campaigns/${campaign.id}`,'GET',undefined,undefined,404);
    await call('/admin/organizations/org-001','PATCH',{status:'Verificada'},admin.token);
    assert.ok((await call('/admin/history','GET',undefined,admin.token)).length>=4);
    await call(`/ngo/campaigns/${campaign.id}/close`,'PATCH',{},ngo.token);
    await call('/money-donation-drafts','POST',{campaignId:campaign.id,amount:20},donor.token,404);
  });
  const persistent = { email:'persist@example.org', password:'Test-only-909', name:'Cuenta', lastName:'Persistente' };
  let previousUsers, accountId;
  await t.test('registro, fila SQL, hash, cierre y nuevo acceso', async () => {
    if (connection) previousUsers = (await connection.query('SELECT id, email, password_hash FROM users ORDER BY id'))[0];
    const saved = await call('/auth/register/donor','POST',persistent,undefined,201);
    accountId = saved.user.id;
    assert.equal(saved.user.passwordHash, undefined);
    if (connection) {
      const [[row]] = await connection.execute('SELECT id,password_hash,data FROM users WHERE email = ?', [persistent.email]);
      assert.equal(row.id, accountId);
      assert.match(row.password_hash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
      assert.ok(!JSON.stringify(row).includes(persistent.password));
      const [[runtime]] = await connection.query('SELECT state_data FROM app_runtime_state WHERE state_id=1');
      const state = typeof runtime.state_data === 'string' ? JSON.parse(runtime.state_data) : runtime.state_data;
      assert.equal(state.users.find(u => u.id === row.id).passwordHash, row.password_hash);
    }
    await call('/auth/logout','POST',{},saved.token,204);
    await call('/auth/me','GET',undefined,saved.token,401);
    const logged = await call('/auth/login','POST',persistent);
    assert.equal(logged.user.id, accountId);
    await call('/me/profile','PATCH',{firstName:'Cambio'},logged.token);
    await call('/me/favorites/aulas-abiertas','PUT',{},logged.token);
    const org = await call('/auth/login','POST',{email:'newngo@example.com',password:'Password123'});
    await call('/me/profile','PATCH',{description:'Perfil conservado'},org.token);
  });
  await t.test('edición de campaña y CRUD administrativo sobre registros nuevos', async () => {
    const input = { title:'Nueva',description:'Prueba',category:'Educación',location:'Cusco',startDate:'2026-01-01',endDate:'2027-12-31',type:'Ambas',goal:50,products:[{name:'Libros',category:'Libros',required:1}],status:'Borrador' };
    const created = await call('/ngo/campaigns','POST',input,ngo.token,201);
    const path = '/ngo/campaigns/' + created.id;
    const changed = await call(path,'PUT',{ ...input, title:'Editada' },ngo.token);
    assert.equal(changed.title,'Editada');
    for (const donationType of ['money','product']) {
      const row = await call('/admin/donations','POST',{ donationType, campaignId:created.id, amount:10, productName:'Libros', quantity:1 },admin.token,201);
      const target = '/admin/donations/' + donationType + '/' + row.id;
      const field = donationType === 'money' ? 'amount' : 'quantity';
      assert.equal((await call(target,'PUT',{[field]:2},admin.token))[field],2);
      assert.ok((await call('/admin/donations','GET',undefined,admin.token)).some(d => d.id === row.id));
      await call(target,'DELETE',undefined,admin.token);
      assert.ok(!(await call('/admin/donations','GET',undefined,admin.token)).some(d => d.id === row.id));
    }
    await call(path,'DELETE',undefined,ngo.token,204);
  });
  await t.test('JSON inválido, paneles y cierre de sesión',async () => {
    const r = await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:'{oops'}); assert.equal(r.status,400);
    for (const [p,token] of [['/me/dashboard',donor.token],['/ngo/dashboard',ngo.token],['/admin/dashboard',admin.token]]) await call(p,'GET',undefined,token);
    await call('/auth/logout','POST',{},donor.token,204); await call('/auth/me','GET',undefined,donor.token,401);
  });
  await t.test('persistencia real tras reiniciar la aplicación',async () => {
    await new Promise(resolve => server.close(resolve));
    await app.locals.closeStore();
    await start();
    base = `http://127.0.0.1:${server.address().port}/api`;
    ngo = await call('/auth/login','POST',{email:'ong@demo.pe',password:'AlmaDemo1'});
    assert.equal((await call('/ngo/campaigns','GET',undefined,ngo.token)).find(c=>c.id===campaign.id).testRaised,25.5);
    assert.equal((await call('/ngo/product-donations','GET',undefined,ngo.token)).find(d=>d.id===donation.id).status,'Recibido');
    const restored = await call('/auth/login','POST',persistent);
    assert.equal(restored.user.id, accountId);
    assert.equal(restored.user.firstName, 'Cambio');
    assert.deepEqual(await call('/me/favorites','GET',undefined,restored.token),['aulas-abiertas']);
    const previousNgo = await call('/auth/login','POST',{email:'newngo@example.com',password:'Password123'});
    assert.equal(previousNgo.user.description,'Perfil conservado');
    assert.equal(previousNgo.user.verificationStatus,'Verificada');
    const previousAdmin = await call('/auth/login','POST',{email:'admin@demo.pe',password:'AlmaDemo1'});
    assert.ok((await call('/admin/reports','GET',undefined,previousAdmin.token)).some(r => r.id === 'REP-031' && r.status === 'Resuelto'));
    if (connection) {
      const [all] = await connection.query('SELECT id,email,password_hash FROM users ORDER BY id');
      assert.ok(previousUsers.every(old => all.some(row => row.id === old.id && row.email === old.email && row.password_hash === old.password_hash)));
      const [[product]] = await connection.execute('SELECT received_quantity FROM campaign_products WHERE campaign_id=?',[campaign.id]);
      assert.equal(Number(product.received_quantity),3);
      const [[favorite]] = await connection.execute('SELECT campaign_id FROM user_favorites WHERE user_id=?',[accountId]);
      assert.equal(favorite.campaign_id,'aulas-abiertas');
    }
    const raw = connection ? (await connection.query('SELECT state_data FROM app_runtime_state'))[0][0].state_data : readFileSync(dataFile,'utf8');
    const db = typeof raw === 'string' ? JSON.parse(raw) : raw;
    assert.equal(db.users[0].password,undefined); assert.ok(db.users[0].passwordHash);
    if (connection) {
      assert.ok(db.history.some(row => row.id === 'imported'));
      const [rows] = await connection.query("SELECT actor FROM admin_history WHERE id = 'imported'");
      assert.equal(rows[0].actor, 'external');
    }
  });
  if (connection) await t.test('dos procesos Node consecutivos con la misma base de pruebas', async () => {
    const fields = { name:'Prueba', lastName:'Proceso', email:'restart@example.org', password:'Local-test-987' };
    let id;
    for (const path of ['/auth/register/donor', '/auth/login']) {
      const serverProcess = spawn(process.execPath, [fileURLToPath(new URL('../src/server.js', import.meta.url))], {
        windowsHide:true, stdio:['ignore','pipe','ignore'],
        env:{ ...process.env, NODE_ENV:'production', HOST:'127.0.0.1', PORT:'0', DB_DRIVER:'mysql', DB_NAME:database },
      });
      try {
        const [line] = await once(serverProcess.stdout, 'data', { signal:AbortSignal.timeout(12000) });
        const port = line.toString().match(/127\.0\.0\.1:(\d+)/)[1];
        const url = 'http://127.0.0.1:' + port + '/api';
        const response = await fetch(url + path, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(fields) });
        assert.equal(response.status, id ? 200 : 201);
        const result = await response.json();
        if (id) assert.equal(result.user.id,id);
        id = result.user.id;
        const [[row]] = await connection.execute('SELECT id FROM users WHERE email=?',[fields.email]);
        assert.equal(row.id,id);
        const logout = await fetch(url + '/auth/logout',{ method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + result.token},body:'{}' });
        assert.equal(logout.status,204);
      } finally {
        if (serverProcess.pid && serverProcess.exitCode === null) {
          const closed = once(serverProcess,'exit');
          serverProcess.kill();
          await closed;
        }
      }
    }
  });
});
