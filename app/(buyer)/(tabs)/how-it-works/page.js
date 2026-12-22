import Link from "next/link";
import { Icon } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("How it works", "Explore properties, send an enquiry, speak to the Brickbaaz team and plan a property visit.", "/how-it-works");

const STEPS = [
  [
    "Explore your options",
    "Browse properties and projects. Check the photos, location, price and available details.",
    "search",
  ],
  [
    "Send an enquiry",
    "Tell us what interests you and leave your contact details. No account is needed for an interest enquiry.",
    "chat",
  ],
  [
    "Speak to our team",
    "Discuss your budget, questions and preferred next steps with the Brickbaaz property desk.",
    "phone",
  ],
  [
    "Visit the property",
    "Request a visit and coordinate a suitable time with our team before making your decision.",
    "map",
  ],
];

export default function HowItWorksPage() {
  return (
    <div className="p-4 md:p-8">
      <section
        id="how-it-works"
        className="home-section rounded-[32px] bg-navy p-6 text-white md:p-10"
      >
        <p className="home-eyebrow !text-[#ffe1a6]">HOW IT WORKS</p>
        <h1 className="home-heading mt-3 !text-white">
          From browsing to a better-informed decision.
        </h1>
        <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, body, icon], i) => (
            <div key={title} className="relative border-t border-white/15 pt-6">
              <div className="mb-5 flex items-center justify-between">
                <span className="text-3xl font-extrabold text-[#ffe1a6]">
                  0{i + 1}
                </span>
                <Icon name={icon} className="h-6 w-6 text-white/60" />
              </div>
              <h3 className="text-base font-bold">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-white/65">{body}</p>
            </div>
          ))}
        </div>
        <Link
          href="/search"
          className="mt-8 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-navy hover:bg-brand-soft"
        >
          Start exploring →
        </Link>
      </section>
    </div>
  );
}
