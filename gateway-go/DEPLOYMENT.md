# CANIS Gateway deployment (existing US server)

This package deploys the native CANIS Alpha Gateway as a container. It does not create infrastructure, change DNS, or move any existing companion data.

## Deployment invariants

- Build and deploy only from `feature/cmake-canis-foundation` until a release is explicitly approved.
- Do not merge, push, or deploy from `main`.
- The native companion registry is compiled into the gateway; current profiles remain Yaro (`YARO-0001`), Moss (`CANIS-ORIG-0001`), and Circuit (`CANIS-ORIG-0002`).
- External provider access and persistent memory remain disabled unless consent is explicitly enabled by the host integration.
- Never commit gateway tokens or provider credentials.

## Host requirements

Use an existing Linux server physically located in the United States. The host must provide Docker Engine and the Docker Compose plugin, inbound HTTPS through an existing reverse proxy or load balancer, and outbound access to the image/build source as required. Keep port 8080 private to the host.

## Build and run

From the repository root on the server:

```sh
export CANIS_GATEWAY_TOKEN="$(openssl rand -hex 32)"
docker compose -f gateway-go/compose.yaml up --build -d
curl --fail http://127.0.0.1:8080/health
```

Store `CANIS_GATEWAY_TOKEN` in the server's protected secret manager or root-readable environment file; do not put it in shell history, source control, or chat. Configure the existing HTTPS reverse proxy to forward to `127.0.0.1:8080`. Do not expose port 8080 directly to the public internet.

## Smoke tests

```sh
curl --fail https://YOUR_GATEWAY_HOST/health
curl --fail -H "Authorization: Bearer $CANIS_GATEWAY_TOKEN" https://YOUR_GATEWAY_HOST/v1/companions
```

The companion response must include all existing registry entries. Test a known companion interaction with a non-sensitive sample message. Confirm missing/invalid bearer tokens receive HTTP 401.

## US region and release gate

The repository cannot select a physical server region. Verify the existing host's provider location/region is in the US before deploying. A public hostname, server address, or authenticated server-management connection is required to perform remote deployment and verify TLS/DNS. No region, server, DNS record, or production release is inferred by this manifest.

## Rollback

Keep the previously running image/tag available. Roll back by redeploying that exact prior image through the host's normal deployment process. Do not delete registry entries or companion assets as part of rollback.
