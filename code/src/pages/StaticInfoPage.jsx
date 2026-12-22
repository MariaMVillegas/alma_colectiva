import { Footer, Header } from "../components/Layout"
import { Badge, Button } from "../components/ui"
import "../static-page.css"

const content = {
  privacidad: {
    eyebrow: "Información sobre tus datos",
    title: "Privacidad",
    text: "Los datos de cuenta y los aportes se guardan en el servidor. El navegador mantiene un identificador de sesión temporal.",
  },
  terminos: {
    eyebrow: "Condiciones de uso",
    title: "Términos de uso",
    text: "Las operaciones de Mercado Pago son de prueba. Las organizaciones coordinan los envíos con los donantes.",
  },
  cookies: {
    eyebrow: "Navegación local",
    title: "Cookies",
    text: "Se utiliza almacenamiento de sesión para autenticar las solicitudes a la API. Cerrar sesión no elimina los registros.",
  },
}

export default function StaticInfoPage({ type }) {
  const page = content[type]
  return (
    <div className="app-shell">
      <Header />
      <main className="static-info-page">
        <div className="container">
          <Badge tone="accent">{page.eyebrow}</Badge>
          <h1>{page.title}</h1>
          <p>{page.text}</p>
          <div>
            <Button to="/">Volver al inicio</Button>
            <Button to="/campanas" variant="outline">Explorar campañas</Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
