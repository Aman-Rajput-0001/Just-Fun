"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { comparisonIds, comparisonUrl, LIMIT } from "@/lib/comparison.mjs";
import styles from "./Comparison.module.css";

const key = "brickbaaz:compare";
let fallback;
function read() {
  if (fallback !== undefined) return fallback;
  try { return sessionStorage.getItem(key) || ""; }
  catch { return ""; }
}
function save(ids) {
  const next = ids.join(",");
  try { sessionStorage.setItem(key, next); }
  catch { fallback = next; }
  window.dispatchEvent(new Event(key));
}
function subscribe(notify) {
  window.addEventListener(key, notify);
  return () => window.removeEventListener(key, notify);
}
const empty = () => "";
function useSelection() {
  return comparisonIds(useSyncExternalStore(subscribe, read, empty));
}

export function CompareToggle({ id, title, detail = false }) {
  const ids = useSelection();
  const selected = ids.includes(id);
  const full = !selected && ids.length >= LIMIT;
  return (
    <div className={styles.toggle}>
      <label>
        <input type="checkbox" checked={selected} disabled={full}
          aria-label={`Compare ${title}`}
          onChange={() => save(selected ? ids.filter(n => n !== id) : [...ids, id])} />
        {full ? "Limit reached" : "Compare"}
      </label>
      {detail && ids.length > 0 && (
        <Link href={comparisonUrl(ids)}>View selection ({ids.length}) →</Link>
      )}
    </div>
  );
}

export function CompareTray() {
  const ids = useSelection();
  const path = usePathname();
  if (!ids.length || !["/", "/search", "/saved"].includes(path)) return null;
  return (
    <div className={styles.spacer}>
      <aside className={styles.tray} aria-label="Property comparison">
        <span aria-live="polite">{ids.length}/{LIMIT} selected</span>
        <button onClick={() => save([])}>Clear</button>
        <Link href={comparisonUrl(ids)}>{ids.length < 2 ? "Review" : "Compare"} →</Link>
      </aside>
    </div>
  );
}

export function RemoveProperty({ id, title, ids }) {
  const router = useRouter();
  return (
    <button aria-label={`Remove ${title}`} className={styles.remove} onClick={() => {
      const next = ids.filter(n => n !== id);
      save(next);
      router.replace(comparisonUrl(next), { scroll: false });
    }}>Remove</button>
  );
}

export function ComparisonActions({ ids, purpose }) {
  const [status, setStatus] = useState("");
  const router = useRouter();
  const search = "/search?p=" + (purpose === "RENT" ? "rent" : "sale");
  async function share() {
    try {
      await navigator.clipboard.writeText(new URL(comparisonUrl(ids), location.origin).href);
      setStatus("Link copied");
    } catch {
      setStatus("Copy the link from your address bar");
    }
  }
  return (
    <div className={styles.actions}>
      {ids.length < LIMIT && (
        <Link href={search} onClick={() => save(ids)}>+ Add properties</Link>
      )}
      {ids.length > 0 && <button onClick={() => { save([]); router.replace(search); }}>Clear all</button>}
      {ids.length > 1 && <button onClick={share}>Copy link</button>}
      <span role="status">{status}</span>
    </div>
  );
}
