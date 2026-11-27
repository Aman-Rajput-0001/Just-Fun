"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const supported = () =>
  Boolean(
    window.isSecureContext &&
    (window.SpeechRecognition || window.webkitSpeechRecognition),
  );
const serverSupported = () => false;
const errors = {
  "not-allowed":
    "Microphone permission blocked. Allow it in browser settings, or type your message.",
  "service-not-allowed":
    "Voice service is unavailable in this browser. Please type your message.",
  "audio-capture":
    "Microphone nahi mila. Connect a microphone or type your message.",
  "no-speech": "Awaaz nahi mili. Mic dobara dabayein aur boliye.",
  network: "Voice connection failed. Check your internet or type your message.",
  "language-not-supported":
    "This voice language is unavailable. Try the other language or type your message.",
};

export default function ChatVoiceInput({
  active,
  disabled,
  value,
  onTranscript,
  onListeningChange,
  children,
  submitButton,
}) {
  const available = useSyncExternalStore(subscribe, supported, serverSupported);
  const [language, setLanguage] = useState("hi-IN");
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const recognition = useRef(null);

  // Closing chat, changing views or navigating away must release the microphone.
  useEffect(() => {
    if (!active || disabled) return;
    return () => {
      const current = recognition.current;
      recognition.current = null;
      if (current) {
        current.onresult =
          current.onerror =
          current.onend =
          current.onstart =
            null;
        current.abort();
      }
      onListeningChange(false);
    };
  }, [active, disabled, onListeningChange]);

  function toggle() {
    if (recognition.current) {
      setNotice("Finishing voice input…");
      recognition.current.stop();
      return;
    }
    if (!available || disabled || !active) return;
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const current = new SpeechRecognition();
    const prefix = value.trim();
    let received = false;
    let failed = false;
    current.lang = language;
    current.continuous = false;
    current.interimResults = true;
    current.maxAlternatives = 1;
    recognition.current = current;
    setListening(true);
    onListeningChange(true);
    setNotice("Microphone permission allow karein, phir boliye…");
    current.onstart = () => {
      if (recognition.current === current)
        setNotice("Listening… boliye. Stop par click karke rokein.");
    };
    current.onresult = (event) => {
      if (recognition.current !== current) return;
      const transcript = Array.from(
        event.results,
        (result) => result[0]?.transcript || "",
      )
        .join(" ")
        .trim();
      if (!transcript) return;
      received = true;
      const combined = [prefix, transcript].filter(Boolean).join(" ");
      onTranscript(combined.slice(0, 1000));
      if (combined.length > 1000) {
        setNotice(
          "Message limit reached (1,000 characters). Review the text before sending.",
        );
        failed = true;
        current.stop();
      }
    };
    current.onerror = (event) => {
      if (recognition.current !== current) return;
      failed = true;
      setNotice(
        errors[event.error] ||
          "Voice input stopped. Please try again or type your message.",
      );
    };
    current.onend = () => {
      if (recognition.current !== current) return;
      recognition.current = null;
      setListening(false);
      onListeningChange(false);
      if (!failed)
        setNotice(
          received
            ? "Voice text ready. Review/edit it, then press Send."
            : "Awaaz nahi mili. Try again or type your message.",
        );
    };
    try {
      current.start();
    } catch {
      recognition.current = null;
      setListening(false);
      onListeningChange(false);
      setNotice(
        "Microphone start nahi hua. Please try again or type your message.",
      );
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-2">
        <div className="relative min-w-0 flex-1">
          {children}
          <button
            type="button"
            aria-label={listening ? "Stop voice input" : "Start voice input"}
            aria-pressed={listening}
            title={listening ? "Stop voice input" : "Start voice input"}
            disabled={!available || disabled}
            onClick={toggle}
            className={`absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg transition disabled:opacity-40 ${listening ? "bg-red-50 text-red-700" : "text-mute hover:bg-white hover:text-brand"}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
            >
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8" />
            </svg>
          </button>
        </div>
        {submitButton}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-0 items-center gap-2 text-xs text-mute">
          Voice language
          <select
            aria-label="Voice language"
            value={language}
            disabled={listening || disabled || !available}
            onChange={(event) => setLanguage(event.target.value)}
            className="min-h-10 min-w-0 rounded-lg border border-line bg-white px-2 text-xs text-ink"
          >
            <option value="hi-IN">Hindi / Hinglish</option>
            <option value="en-IN">English</option>
          </select>
        </label>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="text-[11px] leading-4 text-mute"
      >
        {!available
          ? "Voice input is unavailable in this browser. You can still type your message."
          : notice || "Review voice text before sending."}
      </p>
    </div>
  );
}
