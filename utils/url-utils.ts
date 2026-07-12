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

/**
 * Creates a URL-friendly slug for a product
 */
export function createProductSlug(title: string, id: string | number): string {
  return `${slugify(title)}-${id}`
}

/**
 * Extracts the product ID from a product slug
 */
export function getIdFromSlug(slug: string): string {
  const parts = slug.split("-")
  return parts[parts.length - 1]
}

