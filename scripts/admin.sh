#!/usr/bin/env zsh
# Host wrapper for admin commands. Runs on the macOS host (zsh) and starts the work in the `tools`
# container. Pattern borrowed from danse-competition/scripts/admin.sh, trimmed for this app.
#
# Usage:
#   ./scripts/admin.sh <local|prod> user <login> [name]
#   ./scripts/admin.sh <local|prod> password <login>
#   ./scripts/admin.sh <local|prod> reset
#
# local: gathers nothing. The container uses the Compose defaults (local development database).
#
# prod:
#   BETTER_AUTH_SECRET  (user and password) from the environment if set, else the macOS login keychain item
#                       "reps-prod-auth-secret", else a hidden prompt.
#   ADMIN_DATABASE_URL  from the environment if set, else the keychain item "reps-prod-db-url",
#                       else a hidden prompt. It must be the direct (not pooled) Neon URL.
#   Both go to the container by name (-e NAME), so the values never appear in the process
#   argument list. The target host and database name are printed before anything is written.
#
# password: changes an existing account's password (same hidden prompt) and signs it out everywhere.
# user:  the password is read with a hidden prompt (asked twice) and passed as ADMIN_PASSWORD.
# reset: prints a dry run (schemas, tables, row counts), then asks for confirmation (prod: type the
#        database name; local: y) before it wipes the database and re-runs the migrations. A reset
#        removes all accounts too: run `user` again afterwards.
#
# Keychain items (created once on the Mac; type the value at the prompt, never in the command
# line, a file or Git). See docs/deployment.md.
#   security add-generic-password -s reps-prod-auth-secret -a "$USER" -w
#   security add-generic-password -s reps-prod-db-url -a "$USER" -w
#
# Exit status: 2 for usage errors, 1 for a missing or invalid input or a declined confirmation,
# otherwise the status of the container command.
set -euo pipefail

usage() {
  cat >&2 <<'EOF'
Usage: scripts/admin.sh <local|prod> user <login> [name]
       scripts/admin.sh <local|prod> password <login>
       scripts/admin.sh <local|prod> reset

  user   Creates an account. The password is asked at a hidden prompt.
  password  Changes an account's password and signs it out. Its data is kept.
  reset  Wipes the database after a dry run and a confirmation, then re-runs the migrations.
  Examples:
    scripts/admin.sh local user alex
    scripts/admin.sh prod user alex "Alex G."
    scripts/admin.sh prod reset
EOF
  exit 2
}

fail() {
  echo "Error: $1" >&2
  exit 1
}

cd "${0:A:h}/.."

(( $# >= 2 )) || usage
target="$1"
subcommand="$2"
shift 2

case "$target" in
  local | prod) ;;
  *) usage ;;
esac

# Read a secret from the keychain, else ask for it at a hidden prompt. $1 keychain item, $2 label.
secret_from_keychain_or_prompt() {
  local value
  value="$(security find-generic-password -s "$1" -w 2>/dev/null || true)"
  if [[ -z "$value" ]]; then
    read -r -s "value?$2 (not found in keychain item $1): " || true
    print >&2
  fi
  [[ -n "$value" ]] || fail "no $2 for $target. Add the keychain item $1 or enter it at the prompt."
  printf '%s' "$value"
}

# prod only: gather the direct database URL, validate it, print the target (never the credentials)
# and export it as DATABASE_URL for the container. Sets db_name.
load_prod_database_url() {
  if [[ -z "${ADMIN_DATABASE_URL:-}" ]]; then
    ADMIN_DATABASE_URL="$(secret_from_keychain_or_prompt reps-prod-db-url "direct database URL")"
  fi
  case "$ADMIN_DATABASE_URL" in
    postgres://* | postgresql://*) ;;
    *) fail "the database URL must start with postgres:// or postgresql://." ;;
  esac
  local db_host
  db_host="$(printf '%s' "$ADMIN_DATABASE_URL" | sed -E 's#^[a-z]+://[^@]*@([^/:?]+).*#\1#')"
  db_name="$(printf '%s' "$ADMIN_DATABASE_URL" | sed -E 's#^[^@]*@[^/]*/([^?]*).*#\1#')"
  case "$db_host" in
    *-pooler*) fail "the database URL is a pooled one (host $db_host). Use the direct URL." ;;
  esac
  echo "target prod: host $db_host database $db_name" >&2
  export DATABASE_URL="$ADMIN_DATABASE_URL"
}

run_in_tools() {
  # -T: no TTY needed (secrets come from the environment, not from the container's stdin).
  # --no-deps on prod: do not start the local database for a hosted target.
  local -a deps=()
  [[ "$target" == prod ]] && deps=(--no-deps)
  docker compose run --rm -T "${deps[@]}" "$@"
}

case "$subcommand" in
  user | password)
    if [[ "$subcommand" == user ]]; then
      (( $# >= 1 && $# <= 2 )) || usage
    else
      (( $# == 1 )) || usage
    fi
    login="$1"
    name="${2:-}"

    read -r -s "password?New password for $login: " || true
    print >&2
    read -r -s "again?Repeat password: " || true
    print >&2
    [[ -n "${password:-}" ]] || fail "no password entered."
    [[ "$password" == "${again:-}" ]] || fail "the two passwords differ."
    export ADMIN_PASSWORD="$password"
    unset password again

    env_flags=(-e ADMIN_PASSWORD)

    if [[ "$target" == prod ]]; then
      if [[ -z "${BETTER_AUTH_SECRET:-}" ]]; then
        BETTER_AUTH_SECRET="$(secret_from_keychain_or_prompt reps-prod-auth-secret BETTER_AUTH_SECRET)"
      fi
      load_prod_database_url
      export BETTER_AUTH_SECRET
      env_flags+=(-e BETTER_AUTH_SECRET -e DATABASE_URL)
    fi

    script=user:create
    [[ "$subcommand" == password ]] && script=user:password
    run_in_tools "${env_flags[@]}" tools npm run "$script" -- "$login" ${name:+"$name"}
    ;;
  reset)
    (( $# == 0 )) || usage

    env_flags=()
    if [[ "$target" == prod ]]; then
      load_prod_database_url
      env_flags=(-e DATABASE_URL)
    else
      db_name="the local development database"
    fi

    # Dry run first: nothing is written.
    run_in_tools "${env_flags[@]}" tools npm run db:reset

    if [[ "$target" == prod ]]; then
      read -r "answer?This WIPES the prod database. Type the database name ($db_name) to confirm: " || true
      [[ "${answer:-}" == "$db_name" ]] || fail "confirmation did not match, nothing was changed."
    else
      read -r "answer?This WIPES the local development database. Continue? [y/N] " || true
      [[ "${answer:-}" == [yY] ]] || fail "not confirmed, nothing was changed."
    fi

    run_in_tools "${env_flags[@]}" tools npm run db:reset -- --yes
    echo "Done. All accounts were removed: run ./scripts/admin.sh $target user <login>" >&2
    ;;
  *)
    usage
    ;;
esac
