export const demoAccounts = [
  {
    id: "demo-donor",
    email: "donante@almacolectiva.example",
    password: "AlmaAcceso1",
    name: "Lucía Mendoza",
    firstName: "Lucía",
    lastName: "Mendoza",
    phone: "+51 987 654 321",
    role: "donor",
    roleLabel: "Donante",
  },
  {
    id: "demo-ngo",
    email: "ong@almacolectiva.example",
    password: "AlmaAcceso1",
    name: "Manos del Valle",
    description: "Impulsamos educación, acceso al agua y bienestar para familias de comunidades rurales andinas.",
    category: "Desarrollo comunitario",
    location: "Cusco, Perú",
    contactName: "Mariana Quispe",
    phone: "+51 984 220 418",
    logo: "",
    role: "ngo",
    roleLabel: "ONG",
    verificationStatus: "Verificada",
  },
  {
    id: "demo-admin",
    email: "admin@almacolectiva.example",
    password: "AlmaAcceso1",
    name: "Administración Alma",
    role: "admin",
    roleLabel: "Administrador",
  },
]

export const roleLabels = {
  donor: "Donante",
  ngo: "ONG",
  admin: "Administrador",
}
