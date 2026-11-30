FROM golang:1.23-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY . .
WORKDIR /src/gateway-go
ENV CGO_ENABLED=1
RUN go build -trimpath -ldflags="-s -w" -o /out/canis-gateway .

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libstdc++6 && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --home-dir /nonexistent --shell /usr/sbin/nologin canis
WORKDIR /app
COPY --from=build /out/canis-gateway /app/canis-gateway
USER 10001:10001
EXPOSE 8080
ENV PORT=8080
ENTRYPOINT ["/app/canis-gateway"]
