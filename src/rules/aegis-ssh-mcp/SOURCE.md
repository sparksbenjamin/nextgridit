# Rules source

`readonly-safe.json` is an unmodified copy of `rules/readonly-safe.json`
from the Aegis-SSH-MCP repository at main commit
`94bac97676a6d88d28ca8cd557e6def86a3d80ea`
("test: add fuzz tests for the command parser (#85)"), fetched
2027-01-01 for task bfd4050f.

Changes since the previous copy (main `5d8f6b2…`, PR #29): the
systemctl whitelist pattern is now an explicit option/operand
whitelist instead of `.*`, and the blacklist refuses `systemctl`,
`hostnamectl` and `timedatectl` run with `-H`/`--host`/`-M`/`--machine`
— a command may not switch to another host.

Earlier history: the demo was first built against the same file on the
`swarm/9-security-finding-in-the-bundled-rule-pro` branch (commit
af61087e90817deb9a3d0b2e57477dc6959a2a03), then synced to main
`5d8f6b267a2ac0a26d89bdc828e3cf40104c5c30` after PR #29 merged.
