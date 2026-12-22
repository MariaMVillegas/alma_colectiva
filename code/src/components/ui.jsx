import { useId, useRef } from "react"
import { Link } from "react-router-dom"

export function Button({
  children,
  variant = "primary",
  to,
  type = "button",
  className = "",
  ...props
}) {
  const classes = `button button--${variant} ${className}`.trim()

  if (to) {
    return (
      <Link className={classes} to={to} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button className={classes} type={type} {...props}>
      {children}
    </button>
  )
}

export function Card({ children, className = "" }) {
  return <article className={`card ${className}`.trim()}>{children}</article>
}

export function Badge({ children, tone = "neutral" }) {
  return <span className={`badge badge--${tone}`}>{children}</span>
}

export function Field({ action, label, hint, error, id, ...props }) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const helpId = `${fieldId}-help`
  const input = (
    <input
      aria-describedby={hint || error ? helpId : undefined}
      aria-invalid={Boolean(error)}
      className="field__input"
      id={fieldId}
      {...props}
    />
  )

  return (
    <div className="field">
      <label className="field__label" htmlFor={fieldId}>
        {label}
      </label>
      {action ? <div className="field__action-wrap">{input}{action}</div> : input}
      {(hint || error) && (
        <span className={`field__help ${error ? "field__help--error" : ""}`} id={helpId}>
          {error || hint}
        </span>
      )}
    </div>
  )
}

export function Select({ label, id, children, error, ...props }) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const helpId = `${fieldId}-help`

  return (
    <div className="field">
      <label className="field__label" htmlFor={fieldId}>
        {label}
      </label>
      <div className="field__select-wrap">
        <select
          aria-describedby={error ? helpId : undefined}
          aria-invalid={Boolean(error)}
          className="field__input field__select"
          id={fieldId}
          {...props}
        >
          {children}
        </select>
        <span aria-hidden="true">⌄</span>
      </div>
      {error && <span className="field__help field__help--error" id={helpId}>{error}</span>}
    </div>
  )
}

export function Textarea({ label, hint, error, id, ...props }) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const helpId = `${fieldId}-help`

  return (
    <div className="field">
      <label className="field__label" htmlFor={fieldId}>{label}</label>
      <textarea
        aria-describedby={hint || error ? helpId : undefined}
        aria-invalid={Boolean(error)}
        className="field__input field__textarea"
        id={fieldId}
        {...props}
      />
      {(hint || error) && <span className={`field__help ${error ? "field__help--error" : ""}`} id={helpId}>{error || hint}</span>}
    </div>
  )
}

export function Message({ children, title, tone = "info" }) {
  return (
    <div className={`message message--${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span className="message__dot" aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </div>
  )
}

export function Dialog({ trigger = "Abrir diálogo" }) {
  const dialogRef = useRef(null)

  return (
    <>
      <Button variant="outline" onClick={() => dialogRef.current?.showModal()}>
        {trigger}
      </Button>
      <dialog className="dialog" ref={dialogRef}>
        <div className="dialog__content">
          <Badge>Antes de continuar</Badge>
          <h2 className="dialog__title">Tu aportación tiene un impacto real</h2>
          <p className="dialog__text">
            Podrás revisar el destino de tu donación antes de confirmarla.
          </p>
          <div className="dialog__actions">
            <Button variant="ghost" onClick={() => dialogRef.current?.close()}>
              Ahora no
            </Button>
            <Button onClick={() => dialogRef.current?.close()}>Entendido</Button>
          </div>
        </div>
      </dialog>
    </>
  )
}
