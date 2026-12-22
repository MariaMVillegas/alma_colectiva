export const CURRENCY_CODE = "PEN"

const penAmountFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPEN(amount) {
  return `S/ ${penAmountFormatter.format(amount)}`
}
