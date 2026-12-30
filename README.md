# PalmWorks plugins

Plugins for Claude Code, made by PalmWorks. Each one has its own folder in `plugins/`.

| Plugin | What it does |
|---|---|
| [persona-test](plugins/persona-test/README.md) | Five made-up testers who use your app like real people, then give you one report of what went wrong. |
| [stream-guest](plugins/stream-guest/README.md) | For guests on a stream: makes Claude's window the right shape and size for viewers to read, then puts it back. Windows only. |

## Install

In Claude Code:

```
/plugin marketplace add palmworks-app/plugins
/plugin install persona-test@persona-test
```

The part after the `@` is this collection's name inside Claude Code. It's still `persona-test`, so copies people already have keep working.

This repo used to be called `palmworks-app/persona-test`. The old address still brings you here.

## Adding to it

- **A plugin** goes in `plugins/<name>/` with its own `.claude-plugin/plugin.json`, then gets listed in `.claude-plugin/marketplace.json`.
- **A single skill** that isn't part of a plugin goes in `skills/<name>/SKILL.md`. There are none yet.

## Licence

MIT. See [LICENSE](LICENSE).
