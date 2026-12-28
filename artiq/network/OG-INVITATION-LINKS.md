# 7'OG Link-Distributed Invitations

A network invitation may be delivered as a shareable HTTPS link instead of requiring manual transfer of a JSON file. The link carries the issuer-signed invitation in the URL fragment (#og-invitation=...). Browsers do not send fragments in HTTP requests, so the payload is not placed in ordinary server request paths or query logs.

The link is a delivery format, not an admission bypass. The existing invitation gate must still verify issuer signature, network ID, peer ID, certificate fingerprint, validity interval, operator approval, nonce consumption and revocation. A copied link is not sufficient to join. Its single-use nonce and recipient-bound identity must be enforced.

Do not place private keys, bearer credentials, passwords, or long-lived secrets in invitation links. Use short-lived invitations, deliver only over HTTPS, share with the intended recipient, and revoke unused or exposed invitations. Avoid third-party URL shorteners and analytics. The fragment payload is visible to anyone holding the link.

The helper only encodes and reads signed invitations. It does not create signatures, host a redemption service, provision certificates, enroll peers, or activate an internet listener. The current local workroom remains loopback-only until a separately reviewed HTTPS invitation endpoint and deployment are configured.
