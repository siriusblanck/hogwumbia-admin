/** A member's display name; profiles without a name read the same everywhere in the admin. */
export function memberName(p: { first_name: string | null; last_name: string | null }) {
  return [p.first_name, p.last_name].filter(Boolean).join(" ") || "Profile incomplete";
}
