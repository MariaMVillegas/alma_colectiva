export const categories = [
  { icon: "book", name: "Educación", description: "Material y oportunidades para aprender." },
  { icon: "health", name: "Salud", description: "Cuidados cercanos para quien los necesita." },
  { icon: "leaf", name: "Medio ambiente", description: "Acciones locales por un futuro sostenible." },
  { icon: "people", name: "Comunidad", description: "Redes que fortalecen nuestros barrios." },
  { icon: "shirt", name: "Ropa y artículos personales", description: "Bienes esenciales con una segunda vida." },
  { icon: "computer", name: "Tecnología y equipamiento", description: "Herramientas para reducir la brecha digital." },
]

export const campaigns = [
  {
    id: "aulas-abiertas",
    category: "Educación",
    organization: "Puentes de Aprendizaje",
    title: "Aulas abiertas para el barrio",
    description: "Libros, material escolar y acompañamiento para 80 niñas y niños.",
    raised: 8640,
    goal: 12000,
    image:
      "https://images.unsplash.com/photo-1757877219270-3cc753c4b4d5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw0fHxjaGlsZHJlbiUyMGVkdWNhdGlvbiUyMGNvbW11bml0eSUyMHZvbHVudGVlcnMlMjBib29rcyUyMG5vbnByb2ZpdHxlbnwxfHx8fDE3OTE5NTI0Nzd8MA&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Dos niños leyendo juntos al aire libre",
  },
  {
    id: "despensa-comunitaria",
    category: "Comunidad",
    organization: "Red Vecinal Sur",
    title: "Una despensa que nos une",
    description: "Alimentos básicos para acompañar a 120 familias durante tres meses.",
    raised: 15320,
    goal: 20000,
    image:
      "https://images.unsplash.com/photo-1599059813005-11265ba4b4ce?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmb29kJTIwYmFuayUyMHZvbHVudGVlcnMlMjBjb21tdW5pdHl8ZW58MXx8fHwxNzkxOTUyNDgyfDA&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Personas voluntarias organizando alimentos donados",
  },
  {
    id: "raices-verdes",
    category: "Medio ambiente",
    organization: "Raíces del Barrio",
    title: "Recuperemos nuestro parque",
    description: "Árboles, herramientas y talleres para devolver la vida al espacio común.",
    raised: 4725,
    goal: 7500,
    image:
      "https://images.unsplash.com/photo-1598335624134-5bceb5de202d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlbnZpcm9ubWVudCUyMGNvbW11bml0eSUyMGdhcmRlbmluZyUyMHZvbHVudGVlcnMlMjBwbGFudGluZyUyMHRyZWVzfGVufDF8fHx8MTc5MTk1MjQ3OHww&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Una mujer y una niña plantando un árbol",
  },
  {
    id: "salud-cerca",
    category: "Salud",
    organization: "Círculo de Cuidados",
    title: "Salud cerca de casa",
    description: "Jornadas de prevención y acompañamiento para personas mayores.",
    raised: 9100,
    goal: 14000,
    image:
      "https://images.unsplash.com/photo-1765896387377-e293914d1e69?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw0fHxjb21tdW5pdHklMjBoZWFsdGglMjB2b2x1bnRlZXIlMjBjYXJlfGVufDF8fHx8MTc5MTk1MjQ4M3ww&ixlib=rb-4.1.0&q=80&w=1080",
    alt: "Dos mujeres compartiendo un momento de alegría",
  },
]

export const organizations = [
  {
    id: "puentes-de-aprendizaje",
    initials: "PA",
    name: "Puentes de Aprendizaje",
    focus: "Educación e infancia",
    description: "Creamos espacios de aprendizaje y acompañamiento en barrios con menos recursos.",
  },
  {
    id: "red-vecinal-sur",
    initials: "RV",
    name: "Red Vecinal Sur",
    focus: "Comunidad y alimentación",
    description: "Conectamos personas, comercios y asociaciones para cuidar de cada familia.",
  },
  {
    id: "raices-del-barrio",
    initials: "RB",
    name: "Raíces del Barrio",
    focus: "Medio ambiente",
    description: "Regeneramos espacios urbanos a través de la participación de la comunidad.",
  },
]
