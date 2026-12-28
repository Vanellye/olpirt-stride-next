import test from "node:test";
import assert from "node:assert/strict";
import { createOtiInvitationLink, readOtiInvitationLink } from "../artiq/network/og-invitation-link.mjs";
const invitation = { claims: { version: "og.invite.v1", nonce: "one-use" }, signature: "public-signature" };
test("invitation links carry signed invitation in fragment and round-trip", () => {
  const link = createOtiInvitationLink({ baseUrl: "https://example.org/join", invitation });
  assert.match(link, /^https:\/\/example\.org\/join#og-invitation=/);
  assert.deepEqual(readOtiInvitationLink(link), invitation);
});
test("invitation link rejects insecure remote origins and malformed payloads", () => {
  assert.throws(() => createOtiInvitationLink({ baseUrl: "http://example.org", invitation }), /HTTPS/);
  assert.throws(() => readOtiInvitationLink("https://example.org/#other=value"), /Missing/);
});
