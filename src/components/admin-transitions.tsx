"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { NAVIGATION_FEEDBACK_MS, keepsFrame, navigationDestination, type Destination } from "@/lib/admin/navigation";
import PageSkeleton from "./page-skeleton";

/** `local`: the navigation keeps the page and reloads one region (see `keepsFrame` and `LocalFrame`). */
type NavigationState = { pending: boolean; pathname: string; local: boolean; navigate: (destination: Destination) => void };
type Move = { from: string; to: Destination };
const NavigationContext = createContext<NavigationState | null>(null);

export function AdminTransitions({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [move, setMove] = useState<Move | null>(null);
  const begin = useCallback((from: string, next: Destination, commit?: () => void) => {
    setMove({ from, to: next });
    startTransition(async () => {
      commit?.(); // Start the request immediately; keep a brief, readable skeleton for cached routes too.
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      await new Promise<void>(resolve => setTimeout(resolve, reduce ? 0 : NAVIGATION_FEEDBACK_MS));
    });
  }, []);
  const navigate = useCallback((next: Destination) => begin(window.location.pathname, next, () => router.push(next.href)), [begin, router]);

  useEffect(() => {
    // The address has already changed on popstate, so the page being left is the rendered one.
    const onBackOrForward = () => begin(pathname, { href: window.location.pathname + window.location.search, pathname: window.location.pathname });
    window.addEventListener("popstate", onBackOrForward);
    return () => window.removeEventListener("popstate", onBackOrForward);
  }, [begin, pathname]);

  const local = pending && move !== null && keepsFrame(move.from, move.to.pathname);
  return <NavigationContext.Provider value={{ pending, pathname: pending && move ? move.to.pathname : pathname, local, navigate }}>
    {pending && <div className="route-progress" aria-hidden="true"><i /></div>}
    {children}
  </NavigationContext.Provider>;
}

export function useAdminNavigation() {
  const context = useContext(NavigationContext);
  if (!context) throw new Error("Admin navigation requires AdminTransitions.");
  return context;
}

export function TransitionLink({ href, ...props }: Omit<ComponentProps<typeof NextLink>, "href" | "onNavigate"> & { href: string }) {
  const { navigate } = useAdminNavigation();
  return <NextLink {...props} href={href} onNavigate={event => {
    const destination = navigationDestination(href, window.location.href);
    if (!destination) return;
    event.preventDefault();
    navigate(destination);
  }} />;
}

export function RouteContent({ children }: { children: ReactNode }) {
  const navigation = useAdminNavigation();
  // This is the only navigation loading surface. Route-level loading boundaries
  // would end the transition early and hand off to a second skeleton.
  // Keep Next's router subtree mounted so URL changes don't restart its work.
  // A navigation that keeps the page leaves it on screen; its LocalFrame shows the skeleton.
  const wholePage = navigation.pending && !navigation.local;
  return <div className="route-stage" aria-busy={navigation.pending}>
    {wholePage && <PageSkeleton pathname={navigation.pathname} />}
    <div className="route-content" hidden={wholePage}>{children}</div>
  </div>;
}
