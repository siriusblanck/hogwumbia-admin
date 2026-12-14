/* Behavior inventory:
 * Local admins return straight to their own /auth/callback (Supabase accepts localhost:3000).
 * Deployed admins return through Hog Wumbia's relay, naming their own origin as `to`, because
 * Supabase only accepts Hog Wumbia's domain and its address list can't be edited.
 */
import { describe, expect, it } from "vitest";
import { SIGN_IN_RELAY, signInReturnUrl } from "@/lib/admin/sign-in-return";

describe("signInReturnUrl", () => {
  it("returns a local admin straight to its own callback", () => {
    expect(signInReturnUrl("http://localhost:3000")).toBe("http://localhost:3000/auth/callback");
  });

  it.each(["https://hogwumbia-admin-raise-e9d2cfef.vercel.app", "https://hogwumbia-admin-91e00il6z-raise-e9d2cfef.vercel.app"])(
    "sends %s through Hog Wumbia's relay with its own origin",
    (origin) => {
      const url = new URL(signInReturnUrl(origin));
      expect(`${url.origin}${url.pathname}`).toBe("https://tristans-humor.vercel.app/admin-relay");
      expect(url.searchParams.get("to")).toBe(origin);
      expect([...url.searchParams.keys()]).toEqual(["to"]);
    },
  );

  it("names the relay on Hog Wumbia's production domain", () => {
    expect(SIGN_IN_RELAY).toBe("https://tristans-humor.vercel.app/admin-relay");
  });
});
