/**
 * Kenyan phone number handling.
 *
 * Accepts any of:
 *   0712345678   0112345678   712345678   112345678
 *   254712345678   2540712345678 (common typo, leading 0 after 254)
 *   +254712345678
 *
 * Normalizes everything to: +254XXXXXXXXX (9 digits after 254)
 */

const KENYA_MOBILE_PREFIXES = ["7", "1"] // 07xx / 01xx (mobile), 254 7xx / 254 1xx

export function normalizeKenyanPhone(raw: string): string | null {
  if (!raw) return null

  // Strip everything except digits and a leading +.
  let value = raw.trim().replace(/[\s-()]/g, "")
  const hadPlus = value.startsWith("+")
  value = value.replace(/^\+/, "").replace(/\D/g, "")

  if (!value) return null

  // 2547... or 2541... (already in country-code form, possibly with an
  // accidental leading 0 after the 254 — e.g. 25407... from a copy-paste).
  if (value.startsWith("254")) {
    let rest = value.slice(3)
    if (rest.startsWith("0")) rest = rest.slice(1)
    if (rest.length === 9 && KENYA_MOBILE_PREFIXES.includes(rest[0])) {
      return `+254${rest}`
    }
    return null
  }

  // 07... or 01... (the common local form)
  if (value.startsWith("0") && value.length === 10) {
    const rest = value.slice(1)
    if (KENYA_MOBILE_PREFIXES.includes(rest[0])) {
      return `+254${rest}`
    }
    return null
  }

  // 7... or 1... with no leading 0 and no 254 (9 digits)
  if (value.length === 9 && KENYA_MOBILE_PREFIXES.includes(value[0])) {
    return `+254${value}`
  }

  return null
}

export function isValidKenyanPhone(raw: string): boolean {
  return normalizeKenyanPhone(raw) !== null
}

export function formatKenyanPhoneDisplay(normalized: string): string {
  // +254712345678 -> +254 712 345 678
  const match = normalized.match(/^\+254(\d{3})(\d{3})(\d{3})$/)
  if (!match) return normalized
  return `+254 ${match[1]} ${match[2]} ${match[3]}`
}
