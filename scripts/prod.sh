#!/usr/bin/env bash
set -euo pipefail # Stop on errors, unset variables, or failed commands in a pipeline.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)" # Find this script's folder, regardless of the caller's current folder.
ROOT_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)" # The project root is the parent of scripts/.
cd "$ROOT_DIR" # Run all following commands relative to the project root.

echo "Starting Acquisitions in production mode" # Let you know which setup is running.

# Create the local production env file from its template if it is missing.
if [[ ! -f .env.production ]]; then
    cp .env.production.example .env.production # Create a local copy without changing the tracked template.
    echo "Created .env.production from its example. Fill in its required values and rerun." # Explain why startup stops.
    exit 1 # Never start production with example credentials.
fi

# Print one value from an env file without displaying the rest of the file.
env_value() {
    awk -v key="$2" '
        # Match only the requested KEY= entry.
        index($0, key "=") == 1 {
            sub("^[^=]*=", "") # Remove KEY= and leave only its value.
            print # Return that value to the calling function.
            exit # Stop after the first matching setting.
        }
    ' "$1"
}

# Fail early when a required value is missing or still a template placeholder.
require_value() {
    local key="$1" # Name of the required production setting.
    local value # Holds the setting while it is checked.

    value="$(env_value .env.production "$key")" # Read only this setting from the production env file.
    # Reject blank values and example URLs or secrets.
    if [[ -z "$value" || "$value" == *replace_with* || "$value" == *YOUR-ENDPOINT* ]]; then
        echo "$key must be set to a real value in .env.production." >&2 # Do not print secret values.
        exit 1 # Avoid starting with incomplete configuration.
    fi
}

require_value DATABASE_URL # The production app must connect to Neon Cloud.
require_value ARCJET_KEY # Arcjet protects the app in production.
require_value JWT_SECRET # The app needs this to sign and verify login tokens.

# Keep production pointed at Neon Cloud, not the Neon Local development proxy.
database_url="$(env_value .env.production DATABASE_URL)"
if [[ "$database_url" != *neon.tech* ]]; then
    echo "DATABASE_URL in .env.production must be a Neon Cloud URL." >&2 # Report the expected URL type.
    exit 1 # Prevent accidentally starting with a local or unrelated database.
fi

# Catch an invalid Arcjet key before launching the production container.
if [[ "$(env_value .env.production ARCJET_KEY)" != ajkey_* ]]; then
    echo "ARCJET_KEY in .env.production must be a valid Arcjet key." >&2 # Do not print the key itself.
    exit 1 # Stop because the app would fail its Arcjet configuration.
fi

# Check Docker and Compose are installed before using them.
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
    echo "Docker with the Compose plugin is required." >&2 # Explain the missing prerequisite.
    exit 1 # Container commands cannot run without Docker Compose.
fi

# Check that the Docker daemon is running, not just that the CLI is installed.
if ! docker info >/dev/null 2>&1; then
    echo "Docker is not running. Start Docker Desktop and retry." >&2 # Give the next step.
    exit 1 # Do not attempt Compose startup.
fi

docker compose --env-file .env.production -f docker-compose.prod.yml config --quiet # Validate Compose using production env values.
docker compose --env-file .env.production -f docker-compose.prod.yml up --build -d # Build and start the app in the background; no Neon Local service runs in prod.

echo "Production app is available at http://localhost:${APP_HOST_PORT:-8080}." # Show the host URL; defaults to port 8080.
