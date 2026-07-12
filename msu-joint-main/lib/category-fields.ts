export interface CategoryFieldDef {
  key: string
  label: string
  options?: { value: string; label: string }[]
}

export const CATEGORY_FIELDS: Record<string, CategoryFieldDef[]> = {
  accommodation: [
    {
      key: "rate_period",
      label: "Rate Period",
      options: [
        { value: "daily", label: "Per day" },
        { value: "monthly", label: "Per month" },
        { value: "per_semester", label: "Per semester" },
      ],
    },
    {
      key: "room_type",
      label: "Room Type",
      options: [
        { value: "single", label: "Single room" },
        { value: "bedsitter", label: "Bedsitter" },
        { value: "one_bedroom", label: "One bedroom" },
        { value: "shared", label: "Shared room" },
        { value: "hostel", label: "Hostel" },
      ],
    },
  ],
  electronics: [{ key: "brand", label: "Brand" }],
  phones: [{ key: "brand", label: "Brand" }],
}

export function getCategoryFieldLabel(categorySlug: string, key: string, value: string): string {
  const def = CATEGORY_FIELDS[categorySlug]?.find((f) => f.key === key)
  return def?.options?.find((o) => o.value === value)?.label ?? value
}

export function getCategoryFieldDefs(categorySlug: string): CategoryFieldDef[] {
  return CATEGORY_FIELDS[categorySlug] ?? []
}
