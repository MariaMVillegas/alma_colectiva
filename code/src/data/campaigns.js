import { campaigns as featuredCampaigns } from "./home"

const detailsById = {
  "aulas-abiertas": {
    location: "Madrid",
    type: "Dinero",
    status: "Activa",
    publishedAt: "2026-02-18",
  },
  "despensa-comunitaria": {
    location: "Sevilla",
    type: "Dinero",
    status: "Últimos días",
    publishedAt: "2026-01-28",
  },
  "raices-verdes": {
    location: "Valencia",
    type: "Dinero",
    status: "Activa",
    publishedAt: "2026-03-02",
  },
  "salud-cerca": {
    location: "Barcelona",
    type: "Dinero",
    status: "Activa",
    publishedAt: "2026-02-05",
  },
}

export const campaignCatalog = [
  ...featuredCampaigns.map((campaign) => ({ ...campaign, ...detailsById[campaign.id] })),
  {
    id: "conecta-futuro",
    category: "Tecnología",
    organization: "Conecta Futuro",
    title: "Un portátil, una oportunidad",
    description: "Equipos reacondicionados para jóvenes que participan en formación digital.",
    location: "Bilbao",
    type: "Productos",
    status: "Activa",
    publishedAt: "2026-03-08",
    requestedItems: [
      { name: "Portátiles", received: 12, needed: 30 },
      { name: "Tabletas", received: 8, needed: 20 },
    ],
    image:
      "https://images.unsplash.com/photo-1655720352328-87e021d2a84e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwzfHxjb21wdXRlciUyMGRvbmF0aW9uJTIwY29tbXVuaXR5JTIwZGlnaXRhbCUyMGxpdGVyYWN5fGVufDF8fHx8MTc5MTk1MjY1Nnww&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Una persona y un niño utilizando una computadora portátil",
  },
  {
    id: "abrigo-compartido",
    category: "Ropa",
    organization: "Armario Abierto",
    title: "Abrigo compartido",
    description: "Ropa de invierno en buen estado para familias recién llegadas a la ciudad.",
    location: "Madrid",
    type: "Productos",
    status: "Últimos días",
    publishedAt: "2026-02-24",
    requestedItems: [
      { name: "Abrigos", received: 46, needed: 80 },
      { name: "Calzado", received: 21, needed: 50 },
    ],
    image:
      "https://images.unsplash.com/photo-1750340705994-fabc08b49053?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwzfHxjbG90aGluZyUyMGRvbmF0aW9uJTIwdm9sdW50ZWVycyUyMGxvY2FsJTIwY29tbXVuaXR5fGVufDF8fHx8MTc5MTk1MjY1Nnww&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Una persona doblando y organizando prendas",
  },
  {
    id: "botiquin-cercano",
    category: "Salud",
    organization: "Salud a Pie de Calle",
    title: "Un botiquín para cada visita",
    description: "Material sanitario básico para jornadas comunitarias de prevención.",
    location: "Valencia",
    type: "Productos",
    status: "Activa",
    publishedAt: "2026-03-11",
    requestedItems: [
      { name: "Kits de cura", received: 34, needed: 100 },
      { name: "Tensiómetros", received: 4, needed: 12 },
    ],
    image:
      "https://images.unsplash.com/photo-1743793174491-bcbdf1882ad5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb21tdW5pdHklMjBtZWRpY2FsJTIwY2FyZSUyMGxvY2FsJTIwY2xpbmljJTIwdm9sdW50ZWVyfGVufDF8fHx8MTc5MTk1MjY1Nnww&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Una voluntaria atendiendo a personas en un evento comunitario",
  },
  {
    id: "mayores-en-red",
    category: "Apoyo comunitario",
    organization: "Tiempo Compartido",
    title: "Mayores en red",
    description: "Talleres semanales y acompañamiento para combatir la soledad no deseada.",
    location: "Barcelona",
    type: "Dinero",
    status: "Finalizada",
    publishedAt: "2025-12-14",
    raised: 9800,
    goal: 9000,
    image:
      "https://images.unsplash.com/photo-1764173040044-9835cc696a39?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb21tdW5pdHklMjBjZW50ZXIlMjB2b2x1bnRlZXJzJTIwaGVscGluZyUyMGZhbWlsaWVzfGVufDF8fHx8MTc5MTk1MjY1N3ww&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Personas mayores participando en una actividad comunitaria",
  },
]

export const campaignFilters = {
  categories: [...new Set(campaignCatalog.map((campaign) => campaign.category))],
  locations: [...new Set(campaignCatalog.map((campaign) => campaign.location))],
  types: ["Dinero", "Productos"],
  statuses: ["Activa", "Últimos días", "Finalizada"],
}

export const campaignDetails = {
  "aulas-abiertas": {
    story:
      "En el barrio, muchas familias comparten libros y material entre cursos para que nadie se quede atrás. Esta campaña quiere equipar un aula comunitaria donde niñas y niños puedan estudiar, leer y recibir acompañamiento después de clase.",
    purpose: "Acercar oportunidades educativas y crear espacios seguros de aprendizaje para la infancia.",
    donationUse: "Compra de libros, cuadernos, material creativo y apoyo a las sesiones de acompañamiento escolar.",
  },
  "despensa-comunitaria": {
    story:
      "La despensa nació de una pequeña red de vecinos y comercios. Hoy acompaña cada semana a familias que atraviesan una situación difícil, ofreciendo alimentos básicos con cercanía, escucha y respeto.",
    purpose: "Fortalecer las redes de apoyo mutuo y garantizar una alimentación suficiente en el barrio.",
    donationUse: "Adquisición de alimentos frescos, productos básicos y material para preparar lotes familiares.",
  },
  "raices-verdes": {
    story:
      "Un parque que antes era punto de encuentro ha perdido vegetación y zonas de sombra. Vecinas, centros escolares y comercios se han unido para recuperarlo mediante jornadas abiertas de plantación y cuidado.",
    purpose: "Regenerar espacios urbanos y promover el compromiso ambiental desde la participación vecinal.",
    donationUse: "Árboles autóctonos, herramientas compartidas, sistemas de riego y talleres ambientales.",
  },
  "salud-cerca": {
    story:
      "Muchas personas mayores encuentran dificultades para acceder a actividades preventivas y de acompañamiento. El proyecto acerca jornadas de salud y espacios de escucha a centros comunitarios.",
    purpose: "Hacer que el cuidado preventivo sea accesible, cercano y humano para todas las personas.",
    donationUse: "Material de prevención, desplazamientos del equipo y sesiones comunitarias de acompañamiento.",
  },
  "conecta-futuro": {
    story:
      "Para muchas familias, disponer de un ordenador sigue siendo una barrera para estudiar o realizar gestiones. La organización recupera equipos, los reacondiciona y acompaña su entrega con formación digital.",
    purpose: "Reducir la brecha digital y facilitar el acceso a la educación y a nuevas oportunidades.",
    donationUse: "Revisión técnica, reparación y entrega de equipos junto con talleres de alfabetización digital.",
  },
  "abrigo-compartido": {
    story:
      "Cada invierno, el armario solidario recibe peticiones de familias que necesitan prendas adecuadas. La campaña organiza una recogida específica para asegurar tallas y artículos realmente útiles.",
    purpose: "Cubrir necesidades esenciales de forma digna y fomentar la reutilización responsable.",
    donationUse: "Clasificación, higienización y distribución de prendas y calzado en buen estado.",
  },
  "botiquin-cercano": {
    story:
      "Las jornadas de salud comunitaria permiten detectar necesidades tempranas y orientar a quienes no saben dónde acudir. Para continuar, el equipo necesita reponer material sanitario de uso básico.",
    purpose: "Acercar la prevención y la orientación sanitaria a espacios cotidianos de la comunidad.",
    donationUse: "Kits de cura, tensiómetros y material básico para jornadas comunitarias gratuitas.",
  },
  "mayores-en-red": {
    story:
      "Una conversación, un taller o una tarde compartida pueden romper semanas de aislamiento. Este proyecto conecta a personas mayores con voluntariado y actividades regulares en su propio barrio.",
    purpose: "Combatir la soledad no deseada y fortalecer vínculos intergeneracionales duraderos.",
    donationUse: "Material para talleres, transporte accesible y coordinación de la red de acompañamiento.",
  },
}

export const demoUpdates = [
  {
    date: "12 marzo 2026",
    title: "Primer hito alcanzado",
    text: "La comunidad ya ha cubierto una parte importante del objetivo. Gracias por cada aportación y por compartir la campaña.",
  },
  {
    date: "26 febrero 2026",
    title: "Comienza la preparación",
    text: "El equipo de la organización ha organizado las primeras tareas y coordinado a las personas voluntarias.",
  },
]
