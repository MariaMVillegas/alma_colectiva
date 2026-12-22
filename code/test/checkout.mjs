import { createServer } from "vite"
import { createRequire } from "node:module"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { once } from "node:events"
import assert from "node:assert/strict"
import { createApp } from "../../backend/src/app.js"
import { mercadoPago } from "../../backend/src/mercadopago.js"

const { chromium } = createRequire(import.meta.url)("playwright-core")
const dir = mkdtempSync(join(tmpdir(), "alma-browser-"))
let order
const mp = mercadoPago({
  env: { MP_ACCESS_TOKEN: "TEST-fake", MP_WEBHOOK_SECRET: "fixture", FRONTEND_URL: "https://front.example" },
  request: async (_, options) => {
    if (options.body) order = { ...JSON.parse(options.body), id: "ORDTST123", currency: "PEN",
      status: "created", checkout_url: "https://www.mercadopago.com.pe/checkout/v1/redirect?order_id=ORDTST123" }
    return Response.json(order)
  },
})
const app = createApp({ driver: "json", dataFile: join(dir, "db.json"), mp, origins: ["http://127.0.0.1:44771"] })
const server = app.listen(0, "127.0.0.1")
await once(server, "listening")
process.env.VITE_API_URL = "http://127.0.0.1:" + server.address().port + "/api"
let vite, browser, page
try {
  vite = await createServer({ server: { host: "127.0.0.1", port: 44771, strictPort: true, hmr: false } })
  await vite.listen()
  browser = await chromium.launch({ channel: "msedge", headless: true })
  page = await browser.newPage()
  page.setDefaultTimeout(7000)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  await page.route("**/*", route => {
    const url = new URL(route.request().url())
    if (url.hostname === "127.0.0.1") return route.continue()
    if (url.hostname === "www.mercadopago.com.pe") return route.fulfill({ body: "Checkout fixture" })
    return route.abort()
  })
  const front = "http://127.0.0.1:44771"
  const click = name => page.getByRole("button", { name, exact: true }).click()
  const registerPath = "**/auth/register/donor"
  const testEmail = "test-donor@example.org"
  await page.goto(front + "/registro/donante")
  for (const [field, value] of Object.entries({
    name:"Ana", lastName:"Prueba", email:testEmail, password:"Pass-test-123", confirmPassword:"Pass-test-123",
  })) await page.fill('form [name="' + field + '"]', value)
  await page.check('[name="terms"]')
  await page.route(registerPath, route => route.abort())
  await page.click('form button[type="submit"]')
  await page.getByText(/No se pudo contactar/).first().waitFor()
  assert.equal(await page.evaluate(() => sessionStorage.getItem("alma.api.session")), null)
  await page.unroute(registerPath)
  await page.click('form button[type="submit"]')
  await page.getByText("Tu cuenta está lista").waitFor()
  assert.deepEqual(await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem("alma.api.session"))).sort()), ["expiresAt","token"])
  await page.goto(front + "/panel?vista=perfil")
  await page.fill('form [name="firstName"]', "Ana Luz")
  await page.click('.donor-profile-form button[type="submit"]')
  await page.getByText(/Tus datos se actualizaron/).waitFor()
  await page.click(".donor-sidebar__logout")
  await page.waitForFunction(() => !sessionStorage.getItem("alma.api.session"))
  await page.goto(front + "/iniciar-sesion")
  await page.fill('form [name="email"]', testEmail)
  await page.fill('form [name="password"]', "Pass-test-123")
  await page.click('form button[type="submit"]')
  await page.waitForURL("**/panel")
  await page.goto(front + "/panel?vista=perfil")
  assert.equal(await page.inputValue('[name="firstName"]'), "Ana Luz")
  for (const path of ["/", "/campanas", "/productos", "/panel?vista=favoritos", "/donar/productos", "/mis-donaciones"]) {
    await page.goto(front + path)
    await page.locator("main").first().waitFor()
    assert.equal(await page.getByText("Unexpected Application Error!").count(), 0)
  }
  console.log("Registro, fallo de red sin éxito simulado, perfil, cierre y reingreso OK")
  await page.goto(front + "/iniciar-sesion")
  await page.fill('form [name="email"]', "donante@demo.pe")
  await page.fill('form [name="password"]', "AlmaDemo1")
  await page.click('form button[type="submit"]')
  await page.waitForURL("**/panel")
  await page.goto(front + "/campanas/aulas-abiertas")
  await click("Donar dinero")
  await page.fill('form [name="amount"]', "25.50")
  await click("Revisar donación")
  await click("Continuar al pago")
  await click("Ir a Mercado Pago")
  await page.waitForURL("https://www.mercadopago.com.pe/**")
  assert.equal(order.total_amount, "25.50")
  const back = front + new URL(order.config.online.success_url).pathname
  await page.goto(back + "?status=approved")
  await page.getByText("Pago pendiente").waitFor()
  order.status = "failed"
  await click("Consultar estado")
  await page.getByText("Pago rechazado").waitFor()
  Object.assign(order, { status: "processed", status_detail: "accredited", total_paid_amount: "25.50" })
  await page.goto(back)
  await page.getByText("Mercado Pago · Prueba aprobada").waitFor()
  await page.getByText("Ver mis donaciones").click()
  await page.getByText(/en pagos de prueba aprobados/).waitFor()
  await page.goto(front + "/campanas/aulas-abiertas")
  await page.getByText(/Pruebas de Mercado Pago/).first().waitFor()
  for (const role of ["admin", "ong"]) {
    await page.goto(front + "/iniciar-sesion")
    await page.fill('form [name="email"]', role + "@demo.pe")
    await page.fill('form [name="password"]', "AlmaDemo1")
    await page.click('form button[type="submit"]')
    await page.waitForURL("**/panel")
    await page.goto(front + "/panel?vista=donaciones")
    await page.getByText(/en pagos de prueba aprobados/).waitFor()
    if (role === "admin") await page.locator('[aria-label="Mercado Pago de prueba"] dd').first().waitFor()
  }
  await page.goto(front + "/registro/ong")
  for (const [field, value] of Object.entries({
    organizationName:"Organización de pruebas", description:"Prueba de persistencia", institutionalEmail:"org@test.example",
    phone:"999000111", district:"Cusco", address:"Calle de prueba", representativeName:"Ana Prueba",
    representativeRole:"Presidenta", representativePhone:"999000111", password:"Pass-test-123",
  })) await page.fill('form [name="' + field + '"]', value)
  for (const name of ["department", "category"]) await page.selectOption('[name="' + name + '"]', { index: 1 })
  await page.check('[name="terms"]')
  await page.click('form button[type="submit"]')
  await page.getByText("Solicitud registrada", {exact:true}).waitFor()
  await page.goto(front + "/panel?vista=campanas")
  await click("Nueva campaña")
  await page.fill('form [name="title"]', "Campaña temporal")
  await page.fill('form [name="description"]', "Descripción de prueba")
  await page.selectOption('[name="category"]', {index:1})
  await page.fill('form [name="location"]', "Cusco")
  await page.selectOption('[name="type"]', "Dinero")
  await page.fill('form [name="startDate"]', "2026-12-22")
  await page.fill('form [name="endDate"]', "2027-12-22")
  await page.fill('form [name="goal"]', "1234")
  await click("Guardar borrador")
  await page.getByText("Borrador guardado correctamente.").waitFor()
  await page.reload()
  await page.getByText("Campaña temporal", {exact:true}).first().waitFor()
  console.log("Registro de ONG y borrador persistente OK")
  assert.deepEqual(errors, [])
  console.log("Checkout, verificación, historial y progreso OK")
} catch (error) {
  console.error(page?.url())
  console.error(await page?.locator("body").innerText({timeout:1000}).then(t=>t.slice(-370)).catch(()=>""))
  throw error
} finally {
  await browser?.close()
  await vite?.close()
  server.close()
  await app.locals.closeStore()
  rmSync(dir, { recursive:true, force:true })
}
