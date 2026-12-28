#!/usr/bin/env bash
set -euo pipefail # Stop on errors, unset variables, or failed commands in a pipeline.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)" # Find this script's folder, even when called from elsewhere.
ROOT_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)" # The project root is the parent of scripts/.
cd "$ROOT_DIR" # Run all following commands relative to the project root.

echo "Starting Acquisitions in development mode" # Let you know which setup is running.

# Create a local env file from its example if it does not exist yet.
ensure_env_file() {
    local file="$1" # The ignored local env file the app or proxy reads.
    local example="$2" # The tracked template to copy when needed.

    # Do not overwrite an existing env file, since it may contain your secrets.
    if [[ ! -f "$file" ]]; then
        cp "$example" "$file" # Make a private working copy from the safe template.
        echo "Created $file from $example. Fill in its required values and rerun." # Explain why startup stops.
        exit 1 # Require configuration before attempting to start containers.
    fi
}

ensure_env_file .env.development .env.development.example # App settings, including its local database URL.
ensure_env_file .env.neon-local .env.neon-local.example # Neon Local credentials and branch settings.

mkdir -p .neon_local # Store Neon Local's branch metadata so it can reuse the branch after restarts.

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

# Fail early if a required setting is missing or still has the template value.
require_value() {
    local file="$1" # File where the setting must be defined.
    local key="$2" # Name of the required env setting.
    local value # Holds the setting while it is checked.

    value="$(env_value "$file" "$key")" # Read just this setting from the file.
    # Reject an empty value and the placeholder used by the example templates.
    if [[ -z "$value" || "$value" == *replace_with* ]]; then
        echo "$key must be set to a real value in $file." >&2 # Send the actionable error to the terminal.
        exit 1 # Avoid starting with invalid configuration.
    fi
}

require_value .env.development JWT_SECRET # The app needs this to sign and verify login tokens.
require_value .env.neon-local NEON_API_KEY # Neon Local uses this to create its temporary branch.
require_value .env.neon-local NEON_PROJECT_ID # Identifies the Neon project for that branch.
require_value .env.neon-local PARENT_BRANCH_ID # Identifies which branch to clone for development.

# Check Docker and Compose are installed before using them.
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
    echo "Docker with the Compose plugin is required." >&2 # Explain the missing prerequisite.
    exit 1 # Stop because container commands cannot run.
fi

# Check that the Docker daemon is running, not just that the CLI is installed.
if ! docker info >/dev/null 2>&1; then
    echo "Docker is not running. Start Docker Desktop and retry." >&2 # Give the next step.
    exit 1 # Do not attempt Compose startup.
fi

# Docker Compose reads the root .env file for interpolation; export ARCJET_KEY
# so it is also passed into the app container by docker-compose.dev.yml.
if [[ -z "${ARCJET_KEY:-}" && -f .env ]]; then
    ARCJET_KEY="$(env_value .env ARCJET_KEY)" # Read only the Arcjet key setting.
    export ARCJET_KEY # Make the setting available to Docker Compose.
fi

# The Arcjet SDK requires keys that begin with this actor-key prefix.
if [[ "${ARCJET_KEY:-}" != ajkey_* ]]; then
    echo "Set a valid ARCJET_KEY in the root .env file or your shell." >&2 # Do not print the key itself.
    exit 1 # Stop before starting an app that would fail during startup.
fi

docker compose -f docker-compose.dev.yml config --quiet # Check Compose syntax and required values without starting containers.

echo "Neon Local will reuse a persistent dev branch for the current Git branch." # Explain the branch lifecycle.
echo "The API will be available at http://localhost:${APP_HOST_PORT:-8080}." # Show the host port; defaults to 8080.
echo "Press Ctrl+C to stop the development stack." # Explain how to stop the foreground Compose command.
exec docker compose -f docker-compose.dev.yml up --build # Build and run the app plus Neon Local; replace this script process.
