export function BrandMark({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M24 39.5c-2.8-5.7-8.3-6.4-12.8-10.6-5.1-4.7-4.5-12.7 1.2-15.2 4.5-2 8.3.5 11.6 4.5 3.3-4 7.1-6.5 11.6-4.5 5.7 2.5 6.3 10.5 1.2 15.2C32.3 33.1 26.8 33.8 24 39.5Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 24.5c4.3-1.1 8.7.7 11.3 4.3M38.5 24.5c-4.3-1.1-8.7.7-11.3 4.3"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="11" r="2.5" fill="currentColor" />
    </svg>
  )
}

export default function Brand({ light = false }) {
  return (
    <div className={`brand ${light ? "brand--light" : ""}`}>
      <BrandMark className="brand__mark" />
      <div>
        <span className="brand__name">Alma Colectiva</span>
        <span className="brand__tagline">La solidaridad nos une</span>
      </div>
    </div>
  )
}
