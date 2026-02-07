# Swarm settings for this project

- **Config**: `swarm.yaml` — orchestrator, workers, budget, permissions, resilience.
- **Task**: See repo root `TASK.md` for the full static site generator spec.

## Run swarm

```bash
# From repo root (recommended: safe permissions + trace)
attocode --swarm --permission auto-safe --trace "$(cat TASK.md)"

# Or point at the task file
attocode --swarm --permission auto-safe --trace - < TASK.md

# Paid models only (if you hit rate limits)
attocode --swarm --paid-only --permission auto-safe "$(cat TASK.md)"
```

## Resume a session

```bash
attocode --swarm-resume <session-id>
```

Session state is under `.agent/swarm-state/` when persistence is enabled.
