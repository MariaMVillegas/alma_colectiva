import { Footer, Header } from "../components/Layout"
import { Badge, Button } from "../components/ui"
import "../static-page.css"

const content = {
  privacidad: {
    eyebrow: "Información sobre tus datos",
    title: "Privacidad",
    text: "Alma Colectiva funciona en esta versión únicamente con estado local de React. Los datos introducidos no se envían a un servidor ni se conservan de forma permanente.",
  },
  terminos: {
    eyebrow: "Condiciones de la sesión",
    title: "Términos de uso",
    text: "Los datos que ves no acreditan operaciones reales. La plataforma no procesa cobros ni envíos, y los cambios se conservan solo durante la sesión.",
  },
  cookies: {
    eyebrow: "Navegación local",
    title: "Cookies",
    text: "El sitio no usa herramientas de seguimiento ni guarda preferencias de forma permanente. El estado de la experiencia se pierde al recargar la aplicación.",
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
