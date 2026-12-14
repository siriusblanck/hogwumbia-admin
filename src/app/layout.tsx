import type { Metadata } from "next";
import { Geist, IM_Fell_English } from "next/font/google";
import "./globals.css";
import "./one-screen.css";
// No Arial: next/font's automatic fallback is a resized local Arial, so name our own.
const sans = Geist({ subsets: ["latin"], variable: "--sans", adjustFontFallback: false, fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"] });
const serif = IM_Fell_English({ subsets: ["latin"], weight: "400", style: ["normal","italic"], variable: "--serif" });
export const metadata: Metadata = { title: { default: "The Owlery · Hog Wumbia", template: "%s · The Owlery" }, description: "Hog Wumbia's private editorial office.", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${serif.variable}`}><body>{children}</body></html>;
}
