#!/bin/sh
# Runs the e2e suite, then stops its app and drops the reps_e2e database. Exit code = test result.
docker compose run --rm e2e
status=$?
docker compose --profile test stop web-e2e >/dev/null 2>&1
docker compose --profile test run --rm e2e-clean
exit $status
