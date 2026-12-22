import { CompareToggle } from "@/components/Comparison";
import Link from "next/link";
import { Cover } from "@/components/PropertyCard";
import SaveButton from "@/components/SaveButton";
import { formatPrice, bhkLabel } from "@/lib/format";

export default function CompactPropertyCard({ property: p, saved = false }) {
  return (
    <article className="relative min-w-0 overflow-hidden rounded-2xl border border-line bg-white">
      <div className="absolute right-2 top-2 z-10">
        <SaveButton propertyId={p.id} initial={saved} className="!h-8 !w-8" />
      </div>
      <Link href={`/property/${p.id}`} className="block">
        <Cover property={p} className="aspect-[1.4] !rounded-none" />
        <div className="p-2.5">
          <p className="text-[15px] font-extrabold">
            {formatPrice(p)}{p.purpose === "RENT" && <span className="text-[10px] text-mute">/mo</span>}
          </p>
          <p className="truncate text-xs font-bold">{p.title}</p>
          <p className="truncate text-[11px] text-mute">{bhkLabel(p)} · {p.locality}</p>
        </div>
      </Link>
      <CompareToggle id={p.id} title={p.title} />
    </article>
  );
}
