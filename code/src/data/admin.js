export const demoOrganizations = [
  { id: "org-001", name: "Manos del Valle", category: "Desarrollo comunitario", location: "Cusco", email: "contacto@manosdelvalle.example", phone: "+51 984 220 418", representative: "Mariana Quispe", description: "Educación y bienestar para comunidades rurales andinas.", registeredAt: "18 marzo 2026", status: "Verificada" },
  { id: "org-002", name: "Puentes de Lectura", category: "Educación", location: "Loreto", email: "equipo@puenteslectura.example", phone: "+51 965 410 220", representative: "José Paredes", description: "Bibliotecas comunitarias y mediación lectora para niñas y niños.", registeredAt: "17 marzo 2026", status: "Pendiente de verificación" },
  { id: "org-003", name: "Salud en Ruta", category: "Salud", location: "Piura", email: "contacto@saludenruta.example", phone: "+51 976 330 112", representative: "Elena Vargas", description: "Jornadas preventivas de salud en comunidades de difícil acceso.", registeredAt: "15 marzo 2026", status: "Pendiente de verificación" },
  { id: "org-004", name: "Semilla Andina", category: "Medio ambiente", location: "Ayacucho", email: "hola@semillaandina.example", phone: "+51 955 821 310", representative: "Luis Huamán", description: "Restauración comunitaria de ecosistemas altoandinos.", registeredAt: "12 marzo 2026", status: "Verificada" },
  { id: "org-005", name: "Infancias del Sur", category: "Infancia", location: "Arequipa", email: "equipo@infanciasdelsur.example", phone: "+51 944 718 202", representative: "Rosa Medina", description: "Acompañamiento educativo y emocional para familias.", registeredAt: "9 marzo 2026", status: "Pendiente de verificación" },
  { id: "org-006", name: "Red Cuidado Cercano", category: "Salud", location: "Lima", email: "contacto@cuidadocercano.example", phone: "+51 933 810 443", representative: "Patricia León", description: "Red de prevención y orientación comunitaria.", registeredAt: "4 marzo 2026", status: "Verificada" },
]

export const demoAdminUsers = [
  { id: "demo-donor", name: "Lucía Mendoza", email: "donante@almacolectiva.example", role: "Donante", registeredAt: "18 marzo 2026", status: "Activo" },
  { id: "usr-202", name: "Carlos Ramírez", email: "carlos@almacolectiva.example", role: "Donante", registeredAt: "17 marzo 2026", status: "Activo" },
  { id: "demo-ngo", name: "Mariana Quispe", email: "ong@almacolectiva.example", role: "Representante ONG", registeredAt: "16 marzo 2026", status: "Activo" },
  { id: "usr-204", name: "Ana Torres", email: "ana@almacolectiva.example", role: "Donante", registeredAt: "14 marzo 2026", status: "Activo" },
  { id: "demo-admin", name: "Administración Alma", email: "admin@almacolectiva.example", role: "Administrador", registeredAt: "1 enero 2026", status: "Activo", isPrimaryAdmin: true },
]

export const demoAdminEvolution = [
  { month: "Oct", amount: 8200 },
  { month: "Nov", amount: 11400 },
  { month: "Dic", amount: 9800 },
  { month: "Ene", amount: 15600 },
  { month: "Feb", amount: 18900 },
  { month: "Mar", amount: 22400 },
]

export const demoProductDistribution = [
  { label: "Educación", value: 148 },
  { label: "Ropa", value: 92 },
  { label: "Tecnología", value: 37 },
  { label: "Salud e higiene", value: 81 },
]

export const demoAdminActivity = [
  { id: "act-1", date: "18 marzo 2026", type: "Solicitud ONG", title: "Puentes de Lectura solicitó verificación", status: "Pendiente" },
  { id: "act-2", date: "17 marzo 2026", type: "Usuario", title: "Nuevo perfil de donante registrado", status: "Completado" },
  { id: "act-3", date: "16 marzo 2026", type: "Campaña", title: "Abrigo en altura fue enviada a revisión", status: "Revisión" },
  { id: "act-4", date: "15 marzo 2026", type: "Donación", title: "Aporte monetario registrado", status: "Confirmada" },
]

export const demoModerationReports = [
  { id: "REP-031", date: "18 marzo 2026", type: "Campaña", target: "Abrigo en altura", reason: "La descripción requiere mayor claridad sobre las condiciones de recepción.", status: "Pendiente" },
  { id: "REP-028", date: "16 marzo 2026", type: "Contenido", target: "Perfil de organización", reason: "Información de contacto aparentemente desactualizada.", status: "En revisión" },
  { id: "REP-019", date: "10 marzo 2026", type: "Campaña", target: "Agua para crecer", reason: "Reporte revisado sin observaciones adicionales.", status: "Resuelto" },
]
