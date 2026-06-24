import { formatRelativeTime as formatRelativeTimeInner } from "@/utils/date-utils"

export function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ")
}

export const formatRelativeTime = formatRelativeTimeInner

/**
 * Converts a string to a URL-friendly slug
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/&/g, "-and-") // Replace & with 'and'
    .replace(/[^\w-]+/g, "") // Remove all non-word chars
    .replace(/--+/g, "-") // Replace multiple - with single -
}

