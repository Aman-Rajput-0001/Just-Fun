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
