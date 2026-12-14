/**
 * Where Google sign-in returns. Supabase accepts only localhost:3000 and Hog Wumbia's own domain,
 * and its list of addresses can't be edited while the account is locked. So a deployed admin
 * returns through Hog Wumbia's relay, which hands the sign-in code straight back to this origin.
 * The relay forwards only to admin origins it lists exactly.
 */
export const SIGN_IN_RELAY = "https://tristans-humor.vercel.app/admin-relay";

const LOCAL_HOSTNAME = "localhost";

export function signInReturnUrl(origin: string): string {
  if (new URL(origin).hostname === LOCAL_HOSTNAME) return `${origin}/auth/callback`;
  return `${SIGN_IN_RELAY}?${new URLSearchParams({ to: origin })}`;
}
