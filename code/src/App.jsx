import { Navigate, createBrowserRouter, RouterProvider } from "react-router"
import HomePage from "./pages/HomePage"
import OrganizationPage from "./pages/OrganizationPage"
import CampaignsPage from "./pages/CampaignsPage"
import CampaignDetailPage from "./pages/CampaignDetailPage"
import MoneyDonationPage from "./pages/MoneyDonationPage"
import CheckoutPage, { ReceiptPage } from "./pages/CheckoutPage"
import DonationProductPage from "./pages/DonationProductPage"
import MyDonationsPage from "./pages/MyDonationsPage"
import ProductNeedDetailPage from "./pages/ProductNeedDetailPage"
import ProductsPage from "./pages/ProductsPage"
import DashboardPage from "./pages/DashboardPage"
import { DonorRegisterPage, ForgotPasswordPage, LoginPage, NgoRegisterPage, RegisterChoicePage } from "./pages/AuthPages"
import StaticInfoPage from "./pages/StaticInfoPage"
import { useAuth } from "./auth/AuthContext"

function DonationProductRoute() {
  const { addProductDonation, user } = useAuth()
  if (!user) return <Navigate replace to="/iniciar-sesion" />
  if (user.role !== "donor") return <Navigate replace to="/panel" />
  return <DonationProductPage onSubmitDonation={addProductDonation} />
}

function MyDonationsRoute() {
  const { user, productDonations, cancelProductDonation } = useAuth()
  if (!user) return <Navigate replace to="/iniciar-sesion" />
  if (user.role !== "donor") return <Navigate replace to="/panel" />
  return <MyDonationsPage donations={productDonations} onCancel={cancelProductDonation} />
}

const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/organizaciones/:organizationId", element: <OrganizationPage /> },
  { path: "/campanas", element: <CampaignsPage /> },
  { path: "/campanas/:campaignId", element: <CampaignDetailPage /> },
  { path: "/productos", element: <ProductsPage /> },
  { path: "/productos/:needId", element: <ProductNeedDetailPage /> },
  { path: "/donar/dinero/:campaignId", element: <MoneyDonationPage /> },
  { path: "/donar/pago", element: <CheckoutPage /> },
  { path: "/donar/comprobante/:donationId", element: <ReceiptPage /> },
  { path: "/donar/productos/:sourceId", element: <DonationProductRoute /> },
  { path: "/donar/productos", element: <DonationProductRoute /> },
  { path: "/mis-donaciones", element: <MyDonationsRoute /> },
  { path: "/iniciar-sesion", element: <LoginPage /> },
  { path: "/registro", element: <RegisterChoicePage /> },
  { path: "/registro/donante", element: <DonorRegisterPage /> },
  { path: "/registro/ong", element: <NgoRegisterPage /> },
  { path: "/recuperar-contrasena", element: <ForgotPasswordPage /> },
  { path: "/panel", element: <DashboardPage /> },
  { path: "/privacidad", element: <StaticInfoPage type="privacidad" /> },
  { path: "/terminos", element: <StaticInfoPage type="terminos" /> },
  { path: "/cookies", element: <StaticInfoPage type="cookies" /> },
  { path: "*", element: <Navigate replace to="/" /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
