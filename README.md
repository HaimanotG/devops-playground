# DevOps Playground with Dokploy

This project packages a small NestJS API, a BullMQ worker, Postgres, Redis, and a full observability toolkit (Prometheus, Grafana, Loki, Tempo, OpenTelemetry) into a single stack that can be deployed on a VPS through Dokploy. Two reverse proxy options are included: Dokploy's built-in proxy (default) and an alternative Traefik setup with ACME TLS.

## Prerequisites

- Docker Engine & Docker Compose v2
- Dokploy deployed on your VPS
- DNS records pointing to your VPS for the domains you plan to use

## Repository Layout

The stack lives in `devops-playground/` and includes two compose files:

- `docker-compose.yml` &rarr; Dokploy built-in proxy (default)
- `docker-compose.traefik.yml` &rarr; Traefik reverse proxy with ACME certificates

## Configuration

1. Copy the example environment file:
   ```bash
   cd devops-playground
   make init
   ```
   Update `.env` with secure values before deploying.
2. In Dokploy, create an app pointing at this repo and choose the appropriate compose file.

### Option A: Dokploy Proxy (recommended)

1. Use `docker-compose.yml`.
2. In Dokploy, keep the built-in proxy enabled and map the API, Grafana, and Prometheus services to your desired domains via the Dokploy UI.
3. No Traefik labels are required; the services only expose internal ports for Dokploy to route.

### Option B: Traefik Proxy

1. Use `docker-compose.traefik.yml` instead when configuring the Dokploy deployment.
2. Disable Dokploy's proxy for this app so Traefik can handle HTTP(S) traffic.
3. Populate the following variables in `.env`:
   - `ACME_EMAIL`
   - `TRAEFIK_HOST`
   - `API_HOST`
   - `PROM_HOST`
   - `GRAFANA_HOST`
4. Ensure corresponding DNS records point at your VPS. Traefik will request certificates via ACME TLS-ALPN.

## Running Locally

```bash
make up    # build and start everything
make logs  # tail API and worker logs
make ps    # show container status
make down  # tear down the stack and volumes
```

## Services & Endpoints

- API health: `https://<api-domain>/health`
- API metrics: `https://<api-domain>/metrics`
- Grafana: `https://<grafana-domain>` (admin / value of `GRAFANA_PASSWORD`)
- Prometheus: `https://<prom-domain>`
- Loki logs: Grafana Explore (datasource **Loki**)
- Tempo traces: Grafana Explore (datasource **Tempo**)

Grafana automatically provisions:

- Prometheus, Loki, and Tempo data sources
- **BullMQ Overview** dashboard (two time-series panels for waiting/active jobs)

## Queue Testing

Enqueue a sample job once the stack is running:

```bash
curl -X POST https://<api-domain>/jobs \
  -H 'Content-Type: application/json' \
  -d '{"type":"resize","imageUrl":"https://example.com/image.jpg"}'
```

The worker logs should display the job lifecycle, and `bullmq_waiting` / `bullmq_active` metrics will fluctuate accordingly.

## Observability Checks

1. Prometheus Targets page should report `UP` for:
   - `api`
   - `redis_exporter`
   - `postgres_exporter`
   - `cadvisor`
   - `node_exporter`
2. Grafana Explore &rarr; Tempo should show traces for API calls (e.g. `/health`, `/jobs`).
3. Grafana Explore &rarr; Loki should list container logs ingested by Promtail.

## Troubleshooting

- **Prometheus target down** &rarr; Confirm service container is healthy and attached to the `internal` network.
- **Grafana missing data sources** &rarr; Check startup logs for provisioning errors; restart Grafana if necessary.
- **Exporter pod fails** &rarr; Review container logs (`docker compose logs <service>`); ensure Redis/Postgres credentials match `.env`.
- **BullMQ gauges stay at zero** &rarr; Verify worker connectivity to Redis and that jobs are being enqueued.
- **Traces absent** &rarr; Confirm API/worker `OTEL_EXPORTER_OTLP_ENDPOINT` matches the collector service (`http://otelcol:4317`).

## Security Notes

- Replace default passwords (`POSTGRES_PASSWORD`, `GRAFANA_PASSWORD`) before deployment.
- Restrict Grafana/Prometheus exposure in Dokploy or via Traefik middleware/IP allow lists.
- Rotate secrets regularly and prefer storing them in Dokploy's secret manager.
- Consider enforcing mTLS or VPN access for observability endpoints in production environments.
