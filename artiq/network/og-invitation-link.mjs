const PARAM = "og-invitation";
function encode(value) { return Buffer.from(JSON.stringify(value), "utf8").toString("base64url"); }
export function createOtiInvitationLink({ baseUrl, invitation } = {}) {
  if (!baseUrl || !invitation || typeof invitation !== "object") throw new TypeError("HTTPS base URL and signed invitation are required");
  const url = new URL(baseUrl);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") throw new TypeError("Invitation links require HTTPS (localhost is allowed for testing)");
  if (url.username || url.password) throw new TypeError("Credentials are not allowed in invitation URLs");
  url.hash = new URLSearchParams({ [PARAM]: encode(invitation) }).toString();
  return url.toString();
}
export function readOtiInvitationLink(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") throw new TypeError("Invitation links require HTTPS");
  const encoded = new URLSearchParams(url.hash.slice(1)).get(PARAM);
  if (!encoded || encoded.length > 16384) throw new TypeError("Missing or oversized 7'OG invitation link payload");
  const invitation = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  if (!invitation || typeof invitation !== "object" || !invitation.claims || typeof invitation.signature !== "string") throw new TypeError("Malformed signed invitation payload");
  return invitation;
}
