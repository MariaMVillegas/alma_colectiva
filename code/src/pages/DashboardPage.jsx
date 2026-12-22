import { Navigate } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import DonorDashboard from "./DonorDashboard"
import NgoDashboard from "./NgoDashboard"
import AdminDashboard from "./AdminDashboard"

export default function DashboardPage() {
  const { user } = useAuth()
  if (!user) return <Navigate replace to="/iniciar-sesion" />
  if (user.role === "donor") return <DonorDashboard />
  if (user.role === "ngo") return <NgoDashboard />
  if (user.role === "admin") return <AdminDashboard />
  return <Navigate replace to="/" />
}
