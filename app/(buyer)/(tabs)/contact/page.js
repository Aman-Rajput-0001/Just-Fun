import { pageMetadata } from "@/lib/seo";
import { businessInfo } from "@/lib/business";
import { Icon } from "@/components/ui";
import ContactDesk from "./ContactDesk";
import styles from "./contact.module.css";

export const metadata = pageMetadata(
  "Contact us",
  "Call Brickbaaz on 9509292910 or send an enquiry about buying, renting or selling property in Gurugram.",
  "/contact",
);

export default function ContactPage() {
  const { email, address, hours } = businessInfo();
  return (
    <ContactDesk>
      <p className={styles.eyebrow}><Icon name="pin" className="h-4 w-4" /> Gurugram, Haryana</p>
      <h1>Contact us</h1>
      <p>Call our property team or send an enquiry for a callback.</p>
      <div className={styles.links}>
        <a href="tel:+919509292910">
          <Icon name="phone" /> +91 9509292910
        </a>
        {email && <a href={`mailto:${email}`}><Icon name="send" /> {email}</a>}
      </div>
      <a className={styles.jump} href="#enquiry">Go to enquiry form ↓</a>
      {address && <address>{address}</address>}
      {hours && <p>Office hours · {hours}</p>}
    </ContactDesk>
  );
}
