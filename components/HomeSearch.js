"use client";

import { useState } from "react";
import { Icon, btn } from "@/components/ui";

const budgets = {
  sale: [[5000000, "₹50 lakh"], [10000000, "₹1 crore"], [15000000, "₹1.5 crore"], [20000000, "₹2 crore"], [30000000, "₹3 crore"], [50000000, "₹5 crore"]],
  rent: [[15000, "₹15,000"], [25000, "₹25,000"], [40000, "₹40,000"], [60000, "₹60,000"], [100000, "₹1 lakh"]],
};
const field = "mt-1.5 block w-full rounded-xl border border-line bg-fill px-3 py-3 text-base font-medium text-ink focus:outline-2 focus:outline-brand";

export default function HomeSearch({ purpose, city, localities }) {
  const [query, setQuery] = useState("");
  return (
    <form action="/search" role="search" className="space-y-4">
      <input type="hidden" name="city" value={city} />
      <input type="hidden" name="p" value={purpose} />
      <label className="block text-xs font-bold">
        Locality or project
        <input name="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Sector 67, Golf Course Road…" className={field} />
      </label>
      {localities.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 text-xs">
          <span className="text-mute">Try</span>
          {localities.map((place) => (
            <button key={place} type="button" onClick={() => setQuery(place)}
              className="max-w-full truncate py-2 font-semibold underline decoration-brand underline-offset-4">
              {place}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 text-xs font-bold">
        <label>
          {purpose === "sale" ? "Max budget" : "Max monthly rent"}
          <select name="max" className={field}>
            <option value="">Any price</option>
            {budgets[purpose].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Bedrooms
          <select name="bhk" className={field}>
            <option value="">Any BHK</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 5 ? "5+" : n} BHK</option>)}
          </select>
        </label>
      </div>
      <button type="submit" className={btn("primary", "w-full min-h-12")}>
        <Icon name="search" className="h-4 w-4" />
        {purpose === "sale" ? "Search properties" : "Search rentals"}
      </button>
      <a href="#contact" className="block text-center text-sm font-bold underline underline-offset-4 md:hidden">
        Enquire now
      </a>
    </form>
  );
}
