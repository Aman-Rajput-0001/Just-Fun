"use client";

import { useState } from "react";
import Link from "next/link";
import InterestForm from "@/components/InterestForm";
import { Icon } from "@/components/ui";
import styles from "./contact.module.css";

const topics = [
  ["Buy", "I’d like to buy a home in Gurugram. Please call me to discuss my budget and preferred areas."],
  ["Rent", "I’m looking for a rental home in Gurugram. Please call me about available homes and monthly rent."],
  ["Sell", "I’d like to sell my property in Gurugram. Please call me about listing it on Brickbaaz."],
];

export default function ContactDesk({ children }) {
  const [topic, setTopic] = useState(null);
  const [draft, setDraft] = useState(null);

  return (
    <div className={styles.layout}>
      <section className={styles.desk}>
        {children}
        <div className={styles.picker} role="group" aria-label="Enquiry topic">
          <h2>How can we help?</h2>
          <p>Pick a floor to start your message.</p>
          <div className={styles.tower}>
            {topics.map(([label], index) => (
              <button
                type="button"
                key={label}
                aria-pressed={topic === index}
                onClick={() => setTopic(topic === index ? null : index)}
              >
                <span className={styles.floor} aria-hidden="true">
                  <span className={styles.roof} />
                  <span className={styles.front} />
                  <span className={styles.side} />
                </span>
                <span className={styles.choice}>
                  {label}
                  <Icon name={topic === index ? "check" : "plus"} className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
          <span role="status" className="sr-only">
            {topic !== null && (draft === null ? "Suggested message added." : "Topic updated. Your message is unchanged.")}
          </span>
        </div>
      </section>
      <section id="enquiry" className={styles.form}>
        <InterestForm
          type="OTHER"
          otherHeading="Enquire now"
          title="Property assistance"
          source="contact_page"
          campaign={topic === null ? "" : topics[topic][0]}
          initialMessage={draft ?? topics[topic]?.[1] ?? ""}
          onMessageChange={setDraft}
        />
        <p>We use your details to respond to your enquiry. <Link href="/privacy">Privacy policy</Link></p>
      </section>
    </div>
  );
}
