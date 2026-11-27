export function chatOriginAllowed(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const publicHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const protocol =
    request.headers.get("x-forwarded-proto") ||
    new URL(request.url).protocol.replace(":", "");
  const expected = publicHost
    ? `${protocol}://${publicHost}`
    : new URL(request.url).origin;
  return origin === expected;
}

export function redactChatContact(text) {
  return text
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email removed]")
    .replace(
      /(?<!\d)(?:\+91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g,
      "[phone removed]",
    );
}

// Override model arithmetic only for one clearly stated upper budget.
// Ranges, minimums and loan/EMI amounts remain with the language interpreter.
export function explicitChatBudget(text) {
  if (
    /\bbudget\b.{0,25}\b(no limit|unlimited|koi limit nahi|limit hata)/i.test(
      text,
    )
  )
    return null;
  if (
    !/\b(budget|under|below|upto|maximum|max|tak)\b|up to|less than/i.test(text)
  )
    return undefined;
  if (
    /\b(minimum|at least|above|between|down\s*payment|emi|loan)\b/i.test(text)
  )
    return undefined;
  const amounts = [
    ...text.matchAll(
      /(?<![\d.-])(-?\d[\d,]*(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lacs?|lac\b)/gi,
    ),
  ];
  if (amounts.length > 1) return undefined;
  if (amounts.length === 1) {
    const amount = Number(amounts[0][1].replaceAll(",", ""));
    const multiplier = /^cr/i.test(amounts[0][2]) ? 10000000 : 100000;
    return Math.round(amount * multiplier);
  }
  const raw = text.match(
    /(?:budget(?:\s+(?:of|is|hai))?|under|below|upto|up to|maximum|max)\s*(?:₹|rs\.?|inr)?\s*(-?\d[\d,]*)(?![\d.,])/i,
  );
  if (!raw || /^\s*bhk\b/i.test(text.slice(raw.index + raw[0].length)))
    return undefined;
  return Number(raw[1].replaceAll(",", ""));
}
