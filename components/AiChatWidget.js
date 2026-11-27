"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import InterestForm from "@/components/InterestForm";
import ChatVoiceInput from "@/components/ChatVoiceInput";
import { redactChatContact } from "@/lib/chat-input";

const prompts = ["Buy a home", "Find a rental", "Request a site visit"];
const welcome = {
  role: "assistant",
  text: "Namaste! Main Sara, Brickbaaz ki AI assistant hoon. Buy, rent ya site visit mein kya help chahiye? Budget, locality aur BHK batayein. Current availability listing page par confirm karein.",
};

function filterLabels(filters) {
  return [
    filters.purpose === "rent" ? "Rent" : "Buy",
    filters.city,
    filters.locality || "Any locality",
    filters.bedrooms ? `${filters.bedrooms} BHK` : "Any BHK",
    filters.type ? filters.type.replaceAll("_", " ") : "Any property type",
    filters.maxPrice == null
      ? "No budget limit"
      : `Up to ₹${new Intl.NumberFormat("en-IN").format(filters.maxPrice)}${filters.purpose === "rent" ? "/month" : ""}`,
  ];
}

function editableRequirements(filters) {
  return `${filters.purpose === "rent" ? "Rent" : "Buy"} in ${filters.city}, ${filters.locality || "any locality"}, ${filters.bedrooms ? `${filters.bedrooms} BHK` : "any BHK"}, ${filters.type ? filters.type.replaceAll("_", " ") : "any property type"}. ${filters.maxPrice == null ? "Budget unlimited" : `Maximum budget INR ${filters.maxPrice}${filters.purpose === "rent" ? " per month" : ""}`}.`;
}

export default function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([welcome]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [enquiry, setEnquiry] = useState(null);
  const [formFocused, setFormFocused] = useState(false);
  const dialog = useRef(null);
  const launcher = useRef(null);
  const input = useRef(null);
  const end = useRef(null);
  const controller = useRef(null);

  function requestEnquiry(property = null) {
    const preferences = messages
      .filter((message) => message.role === "user")
      .slice(-6)
      .map((message) => redactChatContact(message.text))
      .join("\n");
    setEnquiry({
      property,
      message:
        `${property ? `Interested in ${property.title}.` : "Please contact me about my property requirements."}\nCustomer chat preferences (please review):\n${preferences}`.slice(
          0,
          3000,
        ),
    });
  }

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const update = () =>
      setFormFocused(
        Boolean(
          document.activeElement?.closest("form") &&
          !dialog.current?.contains(document.activeElement),
        ),
      );
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);
  useEffect(() => {
    if (open) {
      dialog.current.showModal();
      input.current?.focus();
    } else if (dialog.current.open) {
      dialog.current.close();
      launcher.current?.focus();
    }
  }, [open]);
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, pending, open]);

  async function send(text) {
    const value = text.trim();
    if (!value || pending || voiceListening) return;
    const history = [...messages.slice(1), { role: "user", text: value }].slice(
      -11,
    );
    setMessages((previous) => [...previous, { role: "user", text: value }]);
    setDraft("");
    setPending(true);
    controller.current = new AbortController();
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, text, filters }) => ({
            role,
            text: filters
              ? `${text}\nApplied filters: ${editableRequirements(filters)}`.slice(
                  0,
                  1000,
                )
              : text,
          })),
        }),
        signal: controller.current.signal,
      });
      const result = await response.json();
      if (typeof result.text !== "string") throw new Error("Invalid reply");
      setMessages((previous) => [
        ...previous.slice(-39),
        {
          role: "assistant",
          text: result.text,
          properties: result.properties || [],
          filters: result.filters || null,
          href: "/search",
          label: "Browse properties",
        },
      ]);
    } catch (error) {
      if (error.name !== "AbortError")
        setMessages((previous) => [
          ...previous,
          {
            role: "assistant",
            text: "Connection failed. Please try again or browse properties.",
            href: "/search",
            label: "Browse properties",
          },
        ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        ref={launcher}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`fixed bottom-24 right-6 z-40 rounded-full border border-brand bg-navy px-5 py-3 text-sm font-bold text-white shadow-xl ${formFocused ? "invisible" : ""}`}
      >
        Chat with Sara
      </button>
      <dialog
        ref={dialog}
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
        aria-labelledby="bb-ai-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-black/40"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-line bg-navy p-5 text-white">
            <div>
              <h2 id="bb-ai-title" className="text-lg font-bold">
                Sara
              </h2>
              <p className="mt-1 text-xs text-white/70">
                Brickbaaz AI assistant
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-lg px-3 py-2"
            >
              ✕
            </button>
          </header>
          {enquiry ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <button
                type="button"
                onClick={() => setEnquiry(null)}
                className="mb-3 text-sm font-bold text-brand"
              >
                ← Back to chat
              </button>
              <p className="mb-3 text-xs leading-5 text-mute">
                Your contact details go to the Brickbaaz team. Review the
                message below before sending. This is an enquiry request, and
                the team will coordinate any visit.
              </p>
              <InterestForm
                key={enquiry.property?.id || "callback"}
                type={enquiry.property ? "PROPERTY" : "OTHER"}
                referenceId={enquiry.property?.id}
                title={enquiry.property?.title || "Property assistance"}
                source="chatbot"
                initialMessage={enquiry.message}
              />
            </div>
          ) : (
            <>
              <div
                role="log"
                aria-label="Chat messages"
                aria-live="polite"
                aria-busy={pending}
                className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"
              >
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={
                      message.role === "user"
                        ? "ml-8 rounded-2xl bg-navy p-4 text-sm text-white"
                        : "mr-4 rounded-2xl border border-line bg-fill p-4 text-sm"
                    }
                  >
                    <p className="mb-2 text-xs font-bold">
                      {message.role === "user" ? "You" : "Sara"}
                    </p>
                    <p className="whitespace-pre-wrap break-words leading-6">
                      {message.text}
                    </p>
                    {message.filters && (
                      <section
                        aria-label="Applied search filters"
                        className="mt-3 rounded-xl border border-line bg-white p-3"
                      >
                        <p className="text-xs font-bold">
                          Searched with these filters
                        </p>
                        <ul
                          className="mt-2 flex flex-wrap gap-1.5"
                          aria-label="Search requirements"
                        >
                          {filterLabels(message.filters).map((label, i) => (
                            <li
                              key={i}
                              className="rounded-lg bg-fill px-2 py-1 text-xs break-words"
                            >
                              {label}
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          disabled={pending || voiceListening}
                          onClick={() => {
                            setDraft(editableRequirements(message.filters));
                            input.current?.focus();
                          }}
                          className="mt-2 text-xs font-bold text-brand underline disabled:opacity-50"
                        >
                          Edit requirements
                        </button>
                        <p className="mt-1 text-[11px] text-mute">
                          Kuch galat hai? Edit karke Send karein.
                        </p>
                      </section>
                    )}
                    {message.properties?.map((property) => (
                      <article
                        key={property.id}
                        className="mt-3 rounded-xl border border-line bg-white p-3 text-ink"
                      >
                        <h3 className="font-bold">{property.title}</h3>
                        <p className="mt-1 text-xs text-mute">
                          {property.locality}, {property.city}
                        </p>
                        <p className="mt-2 font-bold">
                          ₹
                          {new Intl.NumberFormat("en-IN").format(
                            property.price,
                          )}
                          {property.purpose === "RENT" ? " / month" : ""}
                        </p>
                        <p className="mt-1 text-xs">
                          {property.bedrooms
                            ? property.bedrooms + " BHK · "
                            : ""}
                          {property.area ? property.area + " sq.ft" : ""}
                        </p>
                        <Link
                          href={"/property/" + property.id}
                          onClick={() => setOpen(false)}
                          className="mt-2 inline-block font-bold text-brand underline"
                        >
                          View details / Enquire →
                        </Link>
                        <button
                          type="button"
                          onClick={() => requestEnquiry(property)}
                          className="mt-2 block rounded-lg bg-navy px-3 py-2 text-xs font-bold text-white"
                        >
                          Enquire about this property
                        </button>
                      </article>
                    ))}
                    {message.href && (
                      <Link
                        href={message.href}
                        onClick={() => setOpen(false)}
                        className="mt-3 inline-block font-bold text-brand underline"
                      >
                        {message.label} →
                      </Link>
                    )}
                  </div>
                ))}
                {pending && (
                  <p role="status" className="text-xs text-mute">
                    Preparing a reply…
                  </p>
                )}
                <div ref={end} />
              </div>
              <div className="flex flex-wrap gap-2 px-5 pb-3">
                <button
                  type="button"
                  disabled={pending || voiceListening}
                  onClick={() => requestEnquiry()}
                  className="rounded-full border border-line px-3 py-2 text-xs disabled:opacity-50"
                >
                  Request a callback
                </button>
                {prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={pending || voiceListening}
                    onClick={() => send(prompt)}
                    className="rounded-full border border-line px-3 py-2 text-xs disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  send(draft);
                }}
                className="border-t border-line p-4"
              >
                <label htmlFor="bb-ai-message" className="sr-only">
                  Your message
                </label>
                <div className="flex gap-2">
                  <input
                    ref={input}
                    id="bb-ai-message"
                    value={draft}
                    disabled={voiceListening}
                    onChange={(event) => setDraft(event.target.value)}
                    maxLength={1000}
                    placeholder="Budget, locality aur BHK batayein…"
                    className="min-w-0 flex-1 rounded-xl border border-line bg-fill px-3 py-3 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={pending || voiceListening || !draft.trim()}
                    className="rounded-xl bg-navy px-4 text-sm font-bold text-white disabled:opacity-40"
                  >
                    Send
                  </button>
                </div>
                {open && (
                  <ChatVoiceInput
                    active={open && !enquiry}
                    disabled={pending}
                    value={draft}
                    onTranscript={setDraft}
                    onListeningChange={setVoiceListening}
                  />
                )}
                <p className="mt-2 text-[11px] text-mute">
                  Chat messages are sent to Google Gemini for processing. Avoid
                  sharing personal details. Use property enquiry forms to
                  contact our team.
                </p>
              </form>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
