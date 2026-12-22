import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Footer, Header } from "../components/Layout"
import { Badge, Button, Field, Select, Textarea } from "../components/ui"
import { useAuth } from "../auth/AuthContext"
import { demoAccounts } from "../data/auth"
import "../auth.css"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[0-9+()\s-]{7,18}$/
const ngoCategories = ["Educación", "Salud", "Infancia", "Medio ambiente", "Desarrollo comunitario", "Protección animal", "Otros"]
const departments = ["Amazonas", "Áncash", "Arequipa", "Cusco", "Junín", "La Libertad", "Lambayeque", "Lima", "Loreto", "Piura"]

function AuthLayout({ children, eyebrow, title, intro, aside }) {
  return (
    <div className="app-shell">
      <Header />
      <main className="auth-page">
        <div className={`container auth-page__grid${aside ? " auth-page__grid--with-aside" : ""}`}>
          <section className="auth-page__intro">
            <Badge tone="accent">{eyebrow}</Badge>
            <h1>{title}</h1>
            <p>{intro}</p>
          </section>
          <div className="auth-card">{children}</div>
          {aside}
        </div>
      </main>
      <Footer />
    </div>
  )
}

function PasswordField({ error, label, name, onChange, value, visible, onToggle, autoComplete }) {
  return (
    <Field
      action={<Button aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={onToggle} variant="ghost">{visible ? "Ocultar" : "Mostrar"}</Button>}
      autoComplete={autoComplete}
      error={error}
      label={label}
      name={name}
      onChange={onChange}
      type={visible ? "text" : "password"}
      value={value}
    />
  )
}

function QuickAccess() {
  const { quickLogin } = useAuth()
  const navigate = useNavigate()
  const [message, setMessage] = useState("")

  const access = (role) => {
    const account = quickLogin(role)
    if (!account) {
      setMessage("Esta cuenta está inactiva en la sesión actual.")
      return
    }
    setMessage("")
    navigate("/panel")
  }

  return (
    <section aria-labelledby="quick-access-title" className="quick-access">
      <h2 id="quick-access-title">Accesos rápidos</h2>
      <p>Elige un perfil para entrar directamente a su panel.</p>
      <div className="quick-access__grid">
        {demoAccounts.map((account) => (
          <button className="quick-access__role" key={account.id} onClick={() => access(account.role)} type="button">
            <span>{account.roleLabel}</span><span aria-hidden="true">→</span>
          </button>
        ))}
      </div>
      <details className="quick-access__credentials">
        <summary>Ver datos de acceso</summary>
        <dl>
          {demoAccounts.map((account) => (
            <div key={account.id}>
              <dt>{account.roleLabel}</dt>
              <dd>{account.email}</dd>
              <dd>Contraseña: {account.password}</dd>
            </div>
          ))}
        </dl>
      </details>
      {message && <div className="auth-message auth-message--error" role="alert">{message}</div>}
    </section>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ email: "", password: "" })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [sessionMessage, setSessionMessage] = useState("")

  const update = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: "" }))
    setSessionMessage("")
  }

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!values.email.trim()) nextErrors.email = "Escribe tu correo electrónico."
    else if (!emailPattern.test(values.email)) nextErrors.email = "Introduce un correo válido."
    if (!values.password) nextErrors.password = "Escribe tu contraseña."
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const account = login(values.email, values.password)
    if (!account) {
      setSessionMessage("No encontramos una cuenta con esos datos. Revisa el correo y la contraseña o usa un acceso rápido.")
      return
    }
    navigate("/panel")
  }

  return (
    <AuthLayout
      aside={<QuickAccess />}
      eyebrow="Acceso a tu cuenta"
      intro="Consulta tus aportes o gestiona la actividad de tu organización desde tu panel."
      title="Tu cuenta, tus aportes"
    >
      <form className="auth-form" noValidate onSubmit={submit}>
        <div className="auth-form__heading">
          <h2>Iniciar sesión</h2>
        </div>
        {sessionMessage && <div className="auth-message auth-message--error" role="alert">{sessionMessage}</div>}
        <Field autoComplete="email" error={errors.email} label="Correo electrónico *" name="email" onChange={update} placeholder="tu@correo.com" type="email" value={values.email} />
        <PasswordField autoComplete="current-password" error={errors.password} label="Contraseña *" name="password" onChange={update} onToggle={() => setShowPassword((current) => !current)} value={values.password} visible={showPassword} />
        <div className="auth-form__options">
          <Link to="/recuperar-contrasena">Olvidé mi contraseña</Link>
        </div>
        <Button type="submit">Iniciar sesión</Button>
        <p className="auth-form__switch">¿Aún no tienes cuenta? <Link to="/registro">Regístrate</Link></p>
        <p className="auth-disclaimer">El acceso funciona solo durante la sesión. No uses contraseñas que utilices en otros sitios.</p>
      </form>
    </AuthLayout>
  )
}

export function RegisterChoicePage() {
  return (
    <AuthLayout
      eyebrow="Únete a la comunidad"
      intro="Elige el tipo de perfil que necesitas. Tu cuenta se conservará solo durante esta sesión."
      title="Una cuenta, nuevas formas de ayudar"
    >
      <div className="register-choice">
        <div className="auth-form__heading"><span>Crear una cuenta</span><h2>¿Cómo participarás?</h2></div>
        <Link className="register-choice__card" to="/registro/donante">
          <span>01</span><div><strong>Quiero donar</strong><small>Registra aportes y consulta su coordinación.</small></div><i>→</i>
        </Link>
        <Link className="register-choice__card" to="/registro/ong">
          <span>02</span><div><strong>Represento a una ONG</strong><small>Presenta una solicitud sujeta a verificación.</small></div><i>→</i>
        </Link>
        <p>El rol administrador no puede solicitarse mediante el registro público.</p>
        <Button to="/iniciar-sesion" variant="ghost">Ya tengo una cuenta</Button>
      </div>
    </AuthLayout>
  )
}

export function DonorRegisterPage() {
  const { registerDonor } = useAuth()
  const [values, setValues] = useState({ name: "", lastName: "", email: "", phone: "", password: "", confirmPassword: "", terms: false })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const update = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }))
    setErrors((current) => ({ ...current, [name]: "" }))
  }

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!values.name.trim()) nextErrors.name = "Indica tu nombre."
    if (!values.lastName.trim()) nextErrors.lastName = "Indica tus apellidos."
    if (!values.email.trim()) nextErrors.email = "Indica tu correo."
    else if (!emailPattern.test(values.email)) nextErrors.email = "Introduce un correo válido."
    if (values.phone && !phonePattern.test(values.phone)) nextErrors.phone = "Introduce un teléfono válido."
    if (values.password.length < 8) nextErrors.password = "Usa al menos 8 caracteres."
    if (!values.confirmPassword) nextErrors.confirmPassword = "Confirma tu contraseña."
    else if (values.password !== values.confirmPassword) nextErrors.confirmPassword = "Las contraseñas no coinciden."
    if (!values.terms) nextErrors.terms = "Debes aceptar los términos para continuar."
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    registerDonor(values)
    setValues((current) => ({ ...current, password: "", confirmPassword: "" }))
    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (submitted) {
    return (
      <AuthLayout eyebrow="Registro completado" intro="Tu perfil se conserva únicamente durante esta sesión." title="Bienvenida a Alma Colectiva">
        <div className="auth-success">
          <span aria-hidden="true" className="auth-success__icon">✓</span>
          <Badge tone="success">Perfil de donante activo</Badge>
          <h2>Tu cuenta está lista</h2>
          <p>No conservamos la contraseña ingresada. Puedes explorar ahora tu panel de donante.</p>
          <Button to="/panel">Ir a mi panel</Button>
          <Button to="/" variant="ghost">Regresar al inicio</Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout eyebrow="Registro de donante" intro="Crea un perfil local para organizar tus aportes mientras navegas en esta sesión." title="La generosidad empieza con un primer paso">
      <form className="auth-form" noValidate onSubmit={submit}>
        <div className="auth-form__heading"><span>Datos personales</span><h2>Crea tu perfil</h2></div>
        <div className="auth-form__grid">
          <Field error={errors.name} label="Nombre *" name="name" onChange={update} value={values.name} />
          <Field error={errors.lastName} label="Apellidos *" name="lastName" onChange={update} value={values.lastName} />
          <div className="auth-form__full"><Field autoComplete="email" error={errors.email} label="Correo electrónico *" name="email" onChange={update} type="email" value={values.email} /></div>
          <div className="auth-form__full"><Field error={errors.phone} hint="Opcional" label="Teléfono" name="phone" onChange={update} placeholder="+51 999 999 999" type="tel" value={values.phone} /></div>
          <PasswordField autoComplete="new-password" error={errors.password} label="Contraseña *" name="password" onChange={update} onToggle={() => setShowPassword((current) => !current)} value={values.password} visible={showPassword} />
          <Field autoComplete="new-password" error={errors.confirmPassword} label="Confirmar contraseña *" name="confirmPassword" onChange={update} type={showPassword ? "text" : "password"} value={values.confirmPassword} />
        </div>
        <label className={`auth-check auth-check--terms ${errors.terms ? "auth-check--error" : ""}`}>
          <input aria-describedby={errors.terms ? "donor-terms-error" : undefined} checked={values.terms} name="terms" onChange={update} type="checkbox" />
          <span>Acepto los términos de uso y el uso de estos datos durante esta sesión.</span>
        </label>
        {errors.terms && <span className="field__help field__help--error" id="donor-terms-error">{errors.terms}</span>}
        <Button type="submit">Crear cuenta de donante</Button>
        <p className="auth-form__switch">¿Ya tienes cuenta? <Link to="/iniciar-sesion">Inicia sesión</Link></p>
      </form>
    </AuthLayout>
  )
}

export function NgoRegisterPage() {
  const { registerNgo } = useAuth()
  const [values, setValues] = useState({
    organizationName: "", description: "", category: "", institutionalEmail: "", phone: "", department: "",
    district: "", address: "", password: "", representativeName: "", representativeRole: "", representativePhone: "", terms: false,
  })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const update = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }))
    setErrors((current) => ({ ...current, [name]: "" }))
  }

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    const required = {
      organizationName: "Indica el nombre de la organización.",
      description: "Describe brevemente el trabajo de la organización.",
      category: "Selecciona una categoría.",
      institutionalEmail: "Indica el correo institucional.",
      phone: "Indica un teléfono.",
      department: "Selecciona un departamento.",
      district: "Indica el distrito.",
      address: "Indica la dirección.",
      representativeName: "Indica el nombre del representante.",
      representativeRole: "Indica el cargo del representante.",
      representativePhone: "Indica su teléfono de contacto.",
    }
    Object.entries(required).forEach(([field, message]) => {
      if (!values[field].trim()) nextErrors[field] = message
    })
    if (values.institutionalEmail && !emailPattern.test(values.institutionalEmail)) nextErrors.institutionalEmail = "Introduce un correo institucional válido."
    if (values.phone && !phonePattern.test(values.phone)) nextErrors.phone = "Introduce un teléfono válido."
    if (values.representativePhone && !phonePattern.test(values.representativePhone)) nextErrors.representativePhone = "Introduce un teléfono válido."
    if (values.password.length < 8) nextErrors.password = "Usa al menos 8 caracteres."
    if (!values.terms) nextErrors.terms = "Debes aceptar la declaración para enviar la solicitud."
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    registerNgo(values)
    setValues((current) => ({ ...current, password: "" }))
    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (submitted) {
    return (
      <AuthLayout eyebrow="Solicitud recibida" intro="La solicitud queda registrada durante esta sesión. No se envía fuera del sitio." title="Gracias por presentar a tu organización">
        <div className="auth-success auth-success--pending">
          <span aria-hidden="true" className="auth-success__icon">⌛</span>
          <Badge tone="accent">Pendiente de verificación</Badge>
          <h2>La solicitud fue registrada localmente</h2>
          <p>La ONG no aparecerá como verificada. Su estado se mantendrá pendiente durante esta sesión.</p>
          <Button to="/panel">Ver estado de la solicitud</Button>
          <Button to="/" variant="ghost">Regresar al inicio</Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout eyebrow="Registro de organizaciones" intro="Presenta la información institucional. El envío no concede verificación automática." title="Conecta tu trabajo con más personas solidarias">
      <form className="auth-form auth-form--wide" noValidate onSubmit={submit}>
        <div className="auth-form__heading"><span>Solicitud de registro</span><h2>Datos de la ONG</h2></div>
        <div className="auth-form__grid">
          <div className="auth-form__full"><Field error={errors.organizationName} label="Nombre de la organización *" name="organizationName" onChange={update} value={values.organizationName} /></div>
          <div className="auth-form__full"><Textarea error={errors.description} label="Descripción *" name="description" onChange={update} placeholder="Misión, población atendida y principales actividades." value={values.description} /></div>
          <Select error={errors.category} label="Categoría *" name="category" onChange={update} value={values.category}><option value="">Selecciona</option>{ngoCategories.map((category) => <option key={category}>{category}</option>)}</Select>
          <Field error={errors.institutionalEmail} label="Correo institucional *" name="institutionalEmail" onChange={update} type="email" value={values.institutionalEmail} />
          <Field error={errors.phone} label="Teléfono institucional *" name="phone" onChange={update} type="tel" value={values.phone} />
          <Select error={errors.department} label="Departamento *" name="department" onChange={update} value={values.department}><option value="">Selecciona</option>{departments.map((department) => <option key={department}>{department}</option>)}</Select>
          <Field error={errors.district} label="Distrito *" name="district" onChange={update} value={values.district} />
          <Field error={errors.address} label="Dirección *" name="address" onChange={update} value={values.address} />
        </div>
        <div className="auth-form__divider"><span>Representante y acceso</span></div>
        <div className="auth-form__grid">
          <Field error={errors.representativeName} label="Nombre del representante *" name="representativeName" onChange={update} value={values.representativeName} />
          <Field error={errors.representativeRole} label="Cargo *" name="representativeRole" onChange={update} value={values.representativeRole} />
          <Field error={errors.representativePhone} label="Teléfono de contacto *" name="representativePhone" onChange={update} type="tel" value={values.representativePhone} />
          <PasswordField autoComplete="new-password" error={errors.password} label="Contraseña *" name="password" onChange={update} onToggle={() => setShowPassword((current) => !current)} value={values.password} visible={showPassword} />
        </div>
        <label className={`auth-check auth-check--terms ${errors.terms ? "auth-check--error" : ""}`}>
          <input checked={values.terms} name="terms" onChange={update} type="checkbox" />
          <span>Declaro que represento a esta organización y acepto que la solicitud quede pendiente de verificación.</span>
        </label>
        {errors.terms && <span className="field__help field__help--error">{errors.terms}</span>}
        <Button type="submit">Enviar solicitud de registro</Button>
        <p className="auth-disclaimer">No se envían ni guardan documentos o contraseñas en un servidor.</p>
      </form>
    </AuthLayout>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [submitted, setSubmitted] = useState(false)

  const submit = (event) => {
    event.preventDefault()
    if (!email.trim()) return setError("Escribe tu correo electrónico.")
    if (!emailPattern.test(email)) return setError("Introduce un correo válido.")
    setError("")
    setSubmitted(true)
  }

  return (
    <AuthLayout eyebrow="Recuperación de acceso" intro="Este flujo es únicamente visual y no enviará mensajes reales." title="Recupera el acceso con tranquilidad">
      {submitted ? (
        <div className="auth-success">
          <span aria-hidden="true" className="auth-success__icon">✓</span>
          <Badge tone="success">Solicitud registrada</Badge>
          <h2>Revisa tu bandeja de entrada</h2>
          <p>La solicitud se registró para <strong>{email}</strong>, pero no se envió ningún correo.</p>
          <Button to="/iniciar-sesion">Volver a iniciar sesión</Button>
        </div>
      ) : (
        <form className="auth-form" noValidate onSubmit={submit}>
          <div className="auth-form__heading"><span>Restablecer contraseña</span><h2>Indica tu correo</h2></div>
          <p>Puedes registrar una solicitud de recuperación. No se enviará un enlace por correo.</p>
          <Field error={error} label="Correo electrónico *" onChange={(event) => { setEmail(event.target.value); setError("") }} type="email" value={email} />
          <Button type="submit">Solicitar enlace</Button>
          <Button to="/iniciar-sesion" variant="ghost">Volver</Button>
        </form>
      )}
    </AuthLayout>
  )
}
