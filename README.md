# macro-tracker-backend

Proxy pra Open Food Facts com cache real (Redis) e rate-limit. Fica fora do repo do
app (`app.macro-tracker`) porque não é bundlado pelo Metro. O app hoje **não**
está conectado a esse proxy — `FoodApiClient` (`lib/food-api.ts` no app) já está
isolado atrás de uma interface, então a troca é só implementar um client que
aponte pra cá, quando/se isso for decidido.

## Rodando local

```bash
cp .env.example .env
docker compose up -d   # sobe Redis em :6379
npm install
npm run dev             # servidor em :3000 (ou $PORT)
```

## Endpoints

- `GET /search?q=<query>&page=<n>` — busca produtos, cache 1h.
- `GET /barcode/:code` — busca por código de barras, cache 24h (misses cacheiam por 60s).
- `GET /health` — healthcheck.

## Duas camadas de rate-limit

1. **Upstream throttle** (`src/off-client.ts`): serializa requests pra OFF com gap
   mínimo de 350ms + retry com backoff em 503/429 — protege a OFF de todos os
   clientes do proxy combinados.
2. **Rate-limit de entrada** (`src/index.ts`, `express-rate-limit`): 60 req/min
   por IP — protege o proxy em si de abuso.

## Fora do escopo (v1)

- Auth/API key — só espelha dados públicos da OFF, sem dado sensível.
- Deploy/hosting — só ambiente de dev local (docker compose) por agora.
