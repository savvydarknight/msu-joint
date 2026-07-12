/**
 * Format a date to a relative time string (e.g., "2 days ago", "just now")
 */
export function formatRelativeTime(date: Date | string): string {
  const now = new Date()
  const past = new Date(date)
  const diffMs = now.getTime() - past.getTime()

  // Convert to seconds, minutes, hours, days, weeks, months, years
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)
  const diffWeek = Math.floor(diffDay / 7)
  const diffMonth = Math.floor(diffDay / 30)
  const diffYear = Math.floor(diffDay / 365)

  // Return appropriate string based on time difference
  if (diffSec < 5) return "just now"
  if (diffSec < 60) return `${diffSec} seconds ago`
  if (diffMin === 1) return "1 minute ago"
  if (diffMin < 60) return `${diffMin} minutes ago`
  if (diffHour === 1) return "1 hour ago"
  if (diffHour < 24) return `${diffHour} hours ago`
  if (diffDay === 1) return "1 day ago"
  if (diffDay < 7) return `${diffDay} days ago`
  if (diffWeek === 1) return "1 week ago"
  if (diffWeek < 4) return `${diffWeek} weeks ago`
  if (diffMonth === 1) return "1 month ago"
  if (diffMonth < 12) return `${diffMonth} months ago`
  if (diffYear === 1) return "1 year ago"
  return `${diffYear} years ago`
}

/**
 * Format a date to a "Member since" string (e.g., "Member since August 2022")
 */
export function formatMemberSince(date: Date | string): string {
  const memberDate = new Date(date)
  const month = memberDate.toLocaleString("default", { month: "long" })
  const year = memberDate.getFullYear()

  return `${month} ${year}`
}

/**
 * Parse a relative time string to a Date object
 * This is useful for converting mock data like "2 days ago" to actual dates
 */
export function parseRelativeTime(relativeTime: string): Date {
  const now = new Date()

  if (relativeTime === "just now") {
    return new Date(now.getTime() - 5 * 1000) // 5 seconds ago
  }

  const match = relativeTime.match(/^(\d+)\s+(\w+)(?:\s+ago)?$/)
  if (!match) return now

  const [, amount, unit] = match
  const value = Number.parseInt(amount, 10)

  switch (unit) {
    case "second":
    case "seconds":
      return new Date(now.getTime() - value * 1000)
    case "minute":
    case "minutes":
      return new Date(now.getTime() - value * 60 * 1000)
    case "hour":
    case "hours":
      return new Date(now.getTime() - value * 60 * 60 * 1000)
    case "day":
    case "days":
      return new Date(now.getTime() - value * 24 * 60 * 60 * 1000)
    case "week":
    case "weeks":
      return new Date(now.getTime() - value * 7 * 24 * 60 * 60 * 1000)
    case "month":
    case "months":
      // Approximate a month as 30 days
      return new Date(now.getTime() - value * 30 * 24 * 60 * 60 * 1000)
    case "year":
    case "years":
      return new Date(now.getTime() - value * 365 * 24 * 60 * 60 * 1000)
    default:
      return now
  }
}

