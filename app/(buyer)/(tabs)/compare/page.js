import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { comparisonIds, LIMIT } from "@/lib/comparison.mjs";
import { TYPE_LABEL, perSqft } from "@/lib/format";
import { Cover } from "@/components/PropertyCard";
import { ComparisonActions, RemoveProperty } from "@/components/Comparison";
import styles from "@/components/Comparison.module.css";

export const metadata = { title: "Compare properties", robots: { index: false } };

const money = value => "₹" + value.toLocaleString("en-IN");
const area = value => value ? value.toLocaleString("en-IN") + " sq ft" : null;
const rows = [
  ["Listed price", p => money(p.price) + (p.purpose === "RENT" ? "/mo" : "")],
  ["Listing", p => p.purpose === "RENT" ? "For rent" : "For sale"],
  ["Location", p => [p.society, p.locality, p.city].filter(Boolean).join(", ")],
  ["Property type", p => TYPE_LABEL[p.type]],
  ["Bedrooms", p => p.bedrooms],
  ["Bathrooms", p => p.bathrooms],
  ["Balconies", p => p.balconies],
  ["Carpet area", p => area(p.carpetArea)],
  ["Super area", p => area(p.superArea)],
  ["Sale rate (super area)", perSqft],
  ["Security deposit", p => p.purpose === "RENT" && p.deposit != null ? money(p.deposit) : null],
  ["Floor", p => p.floor == null ? null : (p.floor === 0 ? "Ground" : p.floor) + (p.totalFloors ? " of " + p.totalFloors : "")],
  ["Furnishing", p => p.furnishing],
  ["Facing", p => p.facing],
  ["Possession", p => p.possession === "READY" ? "Ready to move" : p.possessionBy || p.possession?.replaceAll("_", " ")],
  ["Amenities", p => [...p.amenities].sort().join(", ")],
  ["RERA ID", p => p.reraId],
];

export default async function CompareProperties({ searchParams }) {
  const requested = comparisonIds((await searchParams).ids);
  const listings = requested.length ? await prisma.property.findMany({
    where: { id: { in: requested }, status: "ACTIVE" },
    select: {
      id: true, title: true, type: true, purpose: true, price: true, deposit: true,
      city: true, locality: true, society: true, bedrooms: true, bathrooms: true,
      balconies: true, superArea: true, carpetArea: true, floor: true, totalFloors: true,
      facing: true, furnishing: true, possession: true, possessionBy: true,
      amenities: true, reraId: true,
      media: { where: { kind: "IMAGE" }, orderBy: { sort: "asc" }, take: 1, select: { kind: true, url: true } },
    },
  }) : [];
  const items = requested.map(id => listings.find(p => p.id === id)).filter(Boolean);
  const ids = items.map(p => p.id);
  const values = rows.map(([name, get]) => [name, items.map(p => get(p) ?? "")])
    .filter(([, cells]) => cells.some(cell => cell !== ""));
  const differences = values.some(([, cells]) => new Set(cells).size > 1);

  return (
    <div className={styles.page}>
      <header>
        <h1>Compare properties</h1>
        <p>Choose up to {LIMIT} listings. Prices are shown in Indian rupees.</p>
        <ComparisonActions key={ids.join()} ids={ids} purpose={items[0]?.purpose} />
      </header>
      {requested.length !== ids.length && <p role="status">Some listings are no longer available.</p>}
      {items.length < 2 && <p>Add {items.length ? "another property" : "two properties"} from search to compare.</p>}
      {items.length > 0 && (
        <section>
          {differences && <label className={styles.filter}><input type="checkbox" /> Show differences only</label>}
          {items.length >= 2 && !differences && <p>All listed details match.</p>}
          <div className={styles.scroll} role="region" aria-label="Property comparison" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Property</th>
                  {items.map(p => (
                    <th key={p.id} scope="col">
                      <Link href={`/property/${p.id}`}>
                        <Cover property={p} className="mb-2 aspect-video" />
                        {p.title} ↗
                      </Link>
                      <RemoveProperty id={p.id} title={p.title} ids={ids} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {values.map(([name, cells]) => (
                  <tr key={name} data-same={new Set(cells).size === 1}>
                    <th scope="row">{name}</th>
                    {cells.map((cell, i) => <td key={ids[i]}>{cell === "" ? "—" : cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>— indicates a detail that is unavailable or does not apply.</p>
        </section>
      )}
    </div>
  );
}
