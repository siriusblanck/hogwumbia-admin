"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type Tab = { id: string; label: string; content: ReactNode };

const STEP: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };

/** Tabs that keep every panel mounted, so a half-typed form survives a look at another tab. */
export function Tabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const base = useId();
  const list = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    setActive(next.id);
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${next.id}"]`)?.focus();
  };
  return <div className="tabs">
    <div className="tab-list" role="tablist" aria-label={label} ref={list}>{tabs.map((tab, index) => (
      <button key={tab.id} type="button" role="tab" data-tab={tab.id} id={`${base}-${tab.id}-tab`} aria-controls={`${base}-${tab.id}`} aria-selected={tab.id === active} tabIndex={tab.id === active ? 0 : -1} onClick={() => setActive(tab.id)} onKeyDown={event => onKeyDown(event, index)}>{tab.label}</button>
    ))}</div>
    {tabs.map(tab => <div key={tab.id} className="tab-panel" role="tabpanel" id={`${base}-${tab.id}`} aria-labelledby={`${base}-${tab.id}-tab`} hidden={tab.id !== active} tabIndex={0}>{tab.content}</div>)}
  </div>;
}
