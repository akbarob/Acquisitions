# Acquisitions API

## Run locally with Docker and Neon Local

Neon Local is a proxy to Neon Cloud, not a local Postgres server. The dev
Compose configuration keeps a branch for the current Git branch and reuses it
across container restarts. The app connects to the proxy on the Compose network
using `postgres://neon:npg@neon-local:5432/neondb`.

1. Run the development setup script:

   ```sh
   npm run dev:docker
   ```

   On first run, it creates ignored environment files from the example
   templates and stops so you can fill them in. Set `JWT_SECRET` in
   `.env.development`; set the Neon API key, project ID, and parent branch ID
   in `.env.neon-local`. The project ID is available in this repository's local
   Neon link configuration. Set `ARCJET_KEY` in the root ignored `.env` file or
   export it in your shell. Rerun the script after editing the files.

The API is available at <http://localhost:8080>. `NEON_LOCAL=true` switches
the serverless driver to Neon Local's HTTP SQL endpoint; the API key is passed
only to the Neon Local container. The persistent branch is based on
`PARENT_BRANCH_ID` and is retained when the container stops. Stop the stack
with `Ctrl+C`, then run:

   ```sh
   docker compose -f docker-compose.dev.yml down
   ```

   To create an independent branch for another dev or test stack, use a distinct
   Compose project name and host port:

   ```sh
   APP_HOST_PORT=8081 docker compose -p acquisitions-test -f docker-compose.dev.yml up
   ```

   Stop that project with the same `-p acquisitions-test` value and `down`.

The script starts the app and Neon Local; it does not apply schema migrations.
Run migrations separately against the intended database branch using the
project's approved migration workflow.

## Run with the Neon Cloud database

Neon Cloud is a managed service, not a database container. The production
Compose file therefore runs only the API; it does not start Neon Local or a
Postgres container.

1. Run the production setup script:

   ```sh
   npm run prod:docker
   ```

   On first run, it creates `.env.production` from the example and stops. Set
   your actual Neon Cloud `DATABASE_URL`, `ARCJET_KEY`, and `JWT_SECRET`, then
   rerun the script. Use the pooled Neon URL for application traffic. The
   optional `DATABASE_URL_UNPOOLED` is the direct URL for Drizzle migrations.
   Run production migrations separately through CI or a trusted migration
   environment; the production image intentionally excludes Drizzle Kit.

The development and production commands use separate scripts:
`scripts/dev.sh` and `scripts/prod.sh`. Each validates required configuration
before starting. In production, `NEON_LOCAL=false` leaves the serverless
driver on its normal Neon Cloud configuration. The app receives the Cloud URL
through `DATABASE_URL`; no database URL or credential is baked into the image.

For hosted deployments, inject these values through the platform's secret
environment configuration instead of committing `.env.production`. The
`.env*` files are ignored by Git and excluded from the Docker build context.
