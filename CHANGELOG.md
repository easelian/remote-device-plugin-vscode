# Changelog

All notable changes to the Remote Device Hub VS Code extension are documented in
this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.7] - 2026-12-30

### Changed

- Renamed the bundled skill from `remote-device-operations` to `rdh`. Update
  any prompts or instructions that refer to the old name.
- Updated the skill to distinguish offline devices from incomplete device
  lists and to offer pairing only when a complete list is empty.
- The skill now checks device permissions before requesting tool approval and
  directs owners to device settings when access is disabled.
- Added guidance for using approved device-local MCP tools and checking
  operation receipts before retrying interrupted work.

## [0.1.6] - 2026-12-13

### Changed

- Clarified sharing in the bundled skill. Both the owner and member need active
  Pro from a one-time purchase or subscription. Credits alone do not qualify.
  Browser tools remain available only to the owner.

## [0.1.5] - 2026-12-12

### Changed

- Documented that browser access is off by default. Only a device owner with
  active Pro can use it after enabling it for that device.

### Fixed

- Credential locking handles Windows `EACCES` bind failures, checks for an
  existing lock owner, and uses dispersed fallback ports when the original
  candidate block is unavailable.

## [0.1.4] - 2026-11-14

### Changed

- Clarified direct RDH MCP tool use in the default Agent and troubleshooting
  for tools unavailable in a child agent.
- The operating skill explains tool discovery in the current agent, distinguishes
  unavailable tools from authentication failures, and prohibits local shell
  substitutes for MCP calls.

## [0.1.3] - 2026-11-13

### Security

- The access token no longer reaches VS Code's stored server entry. Earlier
  versions handed VS Code the token so chat could call RDH, and VS Code could
  write it to disk in plain text. Chat now goes through a proxy the extension
  runs on `127.0.0.1`; the stored entry holds only that local address and a key
  that works on this machine while the window is open.
- After upgrading, run **Sign Out** and then **Sign In**. This revokes the
  earlier sign-in; updating does not erase copies that older versions left in
  VS Code's workspace caches.
- Logs and notifications show only the extension's own messages, never response
  bodies or arbitrary errors.

### Changed

- Renewing the sign-in no longer restarts the RDH server in chat.

## [0.1.2] - 2026-11-13

### Changed

- The Marketplace description says what the extension is for: Copilot working
  securely on your private machines, encrypted, with no SSH and no open ports.
- The overview lists what you need before the first step, including an RDH
  account, and notes that a new device is read-only.
- The terminology page describes RDH at product level.

## [0.1.1] - 2026-11-12

### Changed

- Searching the Marketplace for `rdh` now finds the extension: the description
  names Remote Device Hub (RDH), and `rdh`, `remote device hub`, and `easelian`
  are keywords.

## [0.1.0] - 2026-11-12

### Removed

- The `@remote-device-hub` chat participant, its `remoteDeviceHub.chat.permissions`
  and `remoteDeviceHub.chat.maxDurationMinutes` settings, and the **Set Chat
  Permissions** command. VS Code has deprecated chat participants and the Local
  harness that runs them, and the Copilot harness does not load them. Ask for the
  task directly instead: the extension's MCP server and the
  `remote-device-operations` skill serve every harness, and tool calls use VS
  Code's own tool approvals. Saved sign-in is unchanged.

### Changed

- The extension is fully supported in Restricted Mode. It no longer has features
  that depend on workspace trust.
- The MCP server is published only while the extension has saved credentials,
  and the definition carries them. Previously it carried credentials only when
  the editor resolved it; a Copilot session can use a forwarded definition
  without resolving it, which left the editor to start its own OAuth flow and
  show a **Dynamic Client Registration not supported** dialog. While signed out,
  the server is no longer listed.
- The first time the editor looks for the server, the extension asks once
  whether to connect. A declined, cancelled, or failed attempt, and **Sign Out**,
  are remembered: after those, only **Sign In** starts authentication.
- A window with saved credentials keeps them refreshed in the background. A
  saved sign-in that can no longer be renewed is reported once with a **Sign In**
  action.
- Rewrote the Marketplace overview around what a user needs: what the extension
  does, three steps to start, its limits, commands, troubleshooting, and
  privacy. Contributor notes moved to `CONTRIBUTING.md`.
- Sharpened the Marketplace description and keywords, and moved the categories
  to `AI` and `Chat`.

### Fixed

- Releasing the credential lock no longer waits for a local peer that connected
  to the lock port and never disconnected, which could leave sign-in or token
  refresh pending indefinitely.
- Background token refresh retries after a transient scheduling failure (for
  example OAuth discovery while offline) instead of staying off until the next
  explicit use.

## [0.0.27] - 2026-11-12

### Added

- Agent Plugins 1.0 package (`plugin.json`, `mcp.json`, `skills/remote-device-operations/`)
  for agent clients that do not load the extension.
- `remote-device-operations` skill, contributed by the extension through
  `contributes.chatSkills` and shipped in both the VSIX and the plugin package.
- `capabilities.untrustedWorkspaces` set to `limited`, so the extension loads in
  Restricted Mode with Read only and Ask for approval. Full access and per-task
  device grants still require a trusted workspace.

### Changed

- The extension's MCP server label is now `remote-device-hub`, matching the agent
  plugin, so VS Code's name-based MCP server deduplication applies.
- Activation and MCP definition discovery no longer read credentials, contact RDH,
  or start authentication. Sign-in and background refresh begin on first use.
- Requires VS Code 1.118 or later.
- `@types/vscode` is pinned to the declared minimum, so the build cannot use APIs
  that are unavailable in the supported editor.
- The MCP `initialize` request reports the installed extension version instead of
  a fixed value.

### Fixed

- The credential lock identifies its listener with a scope-bound greeting and
  scans candidate ports, so an unrelated local service on the derived port no
  longer blocks sign-in until the timeout expires.
- A credential check that finishes after another window signs out or switches
  accounts no longer hands the earlier token to the MCP provider.

## [0.0.26] - 2026-11-09

- Last release published without a changelog. See the Git history and GitHub
  releases for earlier changes.

[Unreleased]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.1.7...HEAD
[0.1.7]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.1.4...v0.1.5
[0.1.3]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.0.27...v0.1.0
[0.0.27]: https://github.com/easelian/remote-device-plugin-vscode/compare/v0.0.26...v0.0.27
[0.0.26]: https://github.com/easelian/remote-device-plugin-vscode/releases/tag/v0.0.26
