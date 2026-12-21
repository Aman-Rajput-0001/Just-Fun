import BankingPartners from "@/components/BankingPartners";
import { pageMetadata, absoluteUrl } from "@/lib/seo";
import HomeFaq from "@/components/HomeFaq";
import HomeLoanCalculator from "@/components/HomeLoanCalculator";
import Link from "next/link";
import { getPurpose, getCity } from "@/components/TopBar";
import PropertyCard from "@/components/PropertyCard";
import CompactPropertyCard from "@/components/CompactPropertyCard";
import InterestForm from "@/components/InterestForm";
import HomeMotion from "@/components/HomeMotion";
import Hero from "@/components/Hero";
import { Card, Icon, Logo, SectionTitle, btn } from "@/components/ui";
import { businessInfo } from "@/lib/business";
import { TYPE_LABEL, imgUrl } from "@/lib/format";
import HomeSearch from "@/components/HomeSearch";
import { categoryCounts, featured, savedIds } from "@/lib/properties";
import { getBuyer } from "@/lib/auth";

export const metadata = pageMetadata("Properties in Gurugram — Buy, Rent & Builder Projects", "Explore apartments, builder floors, villas, plots and farm houses in Gurugram. Compare property details, request site visits and get loan assistance from Brickbaaz.", "/");
const CATS = [
  ["APARTMENT", "home"],
  ["VILLA", "home"],
  ["BUILDER_FLOOR", "list"],
  ["COMMERCIAL", "calc"],
  ["PLOT", "map"],
  ["FARM_HOUSE", "home"],
];
function Heading({ eyebrow, title, children }) {
  return (
    <div className="max-w-2xl space-y-3">
      <p className="home-eyebrow">{eyebrow}</p>
      <h2 className="home-heading">{title}</h2>
      {children && (
        <p className="text-sm leading-7 text-mute md:text-base">{children}</p>
      )}
    </div>
  );
}

export default async function Explore({ searchParams }) {
  const [purpose, city, user, sp] = await Promise.all([
    getPurpose(),
    getCity(),
    getBuyer(),
    searchParams,
  ]);
  const [counts, items, saved] = await Promise.all([
    categoryCounts(purpose === "rent" ? "RENT" : "SALE", city),
    featured(purpose === "rent" ? "RENT" : "SALE", city, 6),
    savedIds(user?.id),
  ]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const business = businessInfo();
  return (
    <HomeMotion>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: "Brickbaaz", url: absoluteUrl("/"), ...(business.phone ? { telephone: `+${business.phone.number}` } : {}), ...(business.email ? { email: business.email } : {}) },
          { "@type": "WebSite", "@id": absoluteUrl("/#website"), name: "Brickbaaz", url: absoluteUrl("/"), publisher: { "@id": absoluteUrl("/#organization") } },
        ],
      }).replace(/</g, "\\u003c") }} />
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
        <div className="min-w-0 space-y-5">
          <p className="home-eyebrow">BRICKBAAZ · BUY &amp; RENT</p>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">
            Properties in {city}
          </h1>
          <HomeSearch
            key={purpose}
            city={city}
            purpose={purpose}
            localities={[...new Set(items.map((item) => item.locality.trim()).filter(Boolean))].slice(0, 3)}
          />
        </div>
        <div className="min-w-0 overflow-hidden rounded-2xl bg-navy shadow-lg">
          <Hero
            photos={items
              .flatMap((property) => {
                const photo = property.media.find(
                  (media) => media.kind === "IMAGE",
                );
                return photo
                  ? [{ url: imgUrl(photo.url, 1600), title: property.title }]
                  : [];
              })
              .slice(0, 2)}
          />
        </div>
      </div>

      <section id="properties" data-reveal className="home-section space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading
            eyebrow="DISCOVER YOUR NEXT HOME"
            title="Featured properties"
          >
            Explore {purpose === "rent" ? "rental homes" : "homes for sale"} in{" "}
            {city}, with photos, prices and the details that matter.
          </Heading>
          <span className="rounded-full bg-brand-soft px-4 py-2 text-xs font-bold text-brand">
            {total} active {purpose === "rent" ? "rental" : "sale"} listings
          </span>
        </div>
        {items.length ? (
          <>
            <div className="grid grid-cols-2 gap-3 md:hidden" data-mobile-featured>
              {items.map((p) => (
                <CompactPropertyCard key={p.id} property={p} saved={saved.has(p.id)} />
              ))}
            </div>
            <div className="hidden md:block">
              <div className="home-scroll-grid property-grid">
                {items.map((p) => (
                  <PropertyCard key={p.id} property={p} saved={saved.has(p.id)} />
                ))}
              </div>
            </div>
          </>
        ) : (
          <Card className="!p-8 text-center text-sm text-mute">
            No {purpose === "rent" ? "rental" : "sale"} listings are available
            in {city} right now.{" "}
            <a href="#contact" className="font-bold text-brand">
              Tell us what you are looking for.
            </a>
          </Card>
        )}
        <Link href={`/search?p=${purpose}`} className={btn("soft")}>
          See all properties <span aria-hidden="true">→</span>
        </Link>
      </section>

      <section data-reveal className="home-section space-y-5">
        <SectionTitle action="View all →" href={`/search?p=${purpose}`}>
          Explore by property type
        </SectionTitle>
        <div className="category-grid grid grid-cols-2 gap-3">
          {CATS.map(([type, icon]) => (
            <Link
              key={type}
              href={`/search?p=${purpose}&type=${type}`}
              className="home-service-card rounded-2xl border border-line bg-white p-5 text-center"
            >
              <span className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
                <Icon name={icon} />
              </span>
              <p className="text-sm font-bold">
                {TYPE_LABEL[type].split(" / ")[0]}
              </p>
              <p className="mt-1 text-xs text-mute">
                {counts[type] ?? 0} listings
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section id="home-loan-emi" data-reveal className="home-section space-y-6" aria-labelledby="home-loan-title">
        <div className="space-y-3">
          <p className="home-eyebrow">PLAN YOUR HOME LOAN</p>
          <h2 id="home-loan-title" className="home-heading">Home Loan EMI Calculator</h2>
          <p className="text-sm leading-7 text-mute">Estimate your monthly repayments using your loan amount, interest rate and tenure.</p>
        </div>
        <HomeLoanCalculator />
      </section>


      <BankingPartners />



      <section
        id="contact"
        data-reveal
        className="home-section grid items-start gap-8 lg:grid-cols-2 lg:gap-14"
      >
        <div className="space-y-6">
          <Heading
            eyebrow="CONTACT & SUPPORT"
            title="Let’s talk about your next move."
          >
            Looking for a home, planning a visit, or have a question? Leave an
            enquiry and our property desk can follow up with you.
          </Heading>
          <div className="rounded-3xl border border-line bg-white p-6">
            <div className="flex gap-3">
              <Icon name="pin" className="mt-1 h-5 w-5 shrink-0 text-brand" />
              <div>
                <h3 className="text-sm font-bold">
                  Currently exploring Gurugram
                </h3>
                <p className="mt-1 text-sm leading-6 text-mute">
                  Properties and builder projects in Gurugram, Haryana.
                </p>
              </div>
            </div>
            {business.address && (
              <div className="mt-5 border-t border-line pt-5">
                <p className="text-xs font-bold text-mute">OFFICE ADDRESS</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6">
                  {business.address}
                </p>
              </div>
            )}
            {business.hours && (
              <div className="mt-5">
                <p className="text-xs font-bold text-mute">WORKING HOURS</p>
                <p className="mt-2 text-sm">{business.hours}</p>
              </div>
            )}
            {business.email && (
              <a
                href={`mailto:${business.email}`}
                className="mt-4 block break-all text-sm font-bold text-brand"
              >
                {business.email}
              </a>
            )}
            {business.email && (
              <a
                href={`mailto:${business.email}?subject=${encodeURIComponent("Property enquiry - Brickbaaz")}`}
                className={btn("soft", "mt-5")}
              >
                Email your enquiry <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
          <p className="text-xs leading-6 text-mute">
            Your contact details are used to respond to your enquiry. Read our{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>{" "}
            for more information.
          </p>
        </div>
        <InterestForm
          type="OTHER"
          title="Property assistance"
          source={sp?.utm_source || "homepage"}
          campaign={sp?.utm_campaign}
        />
      </section>

      <HomeFaq />
      <footer className="home-footer rounded-t-[32px] bg-navy p-6 text-white md:p-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="inline-flex rounded-xl bg-white px-3 py-2">
              <Logo />
            </div>
            <p className="mt-5 max-w-xs text-sm leading-7 text-white/65">
              Explore your options. Ask your questions. Find your next address
              with Brickbaaz.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold">Discover</h2>
            <div className="mt-4 flex flex-col gap-3 text-sm text-white/65">
              <Link href="/search?p=sale">Buy a property</Link>
              <Link href="/search?p=rent">Rent a home</Link>
              <Link href="/projects">Builder projects</Link>
              <Link href="/services">Loan assistance</Link>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-bold">Brickbaaz</h2>
            <div className="mt-4 flex flex-col gap-3 text-sm text-white/65">
              <Link href="/about">About us</Link>
              <Link href="/testimonials">Customer experiences</Link>
              <a href="#contact">Contact & support</a>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms & Conditions</Link>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/55">
          <p>© {new Date().getFullYear()} Brickbaaz. All rights reserved.</p>
          <p>Property discovery in Gurugram, Haryana.</p>
        </div>
      </footer>
    </HomeMotion>
  );
}
