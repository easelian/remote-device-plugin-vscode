# Device selection and permissions

## Start with the question, not a guessed device name

Use `list_devices` with `{}`. The directory contains identity, access role and
connection status. Online rows may also include `os` and `agent_version`.
Older servers may report these under `capabilities`. If a required permission
is false, stop. For owners, show the selected device's `permissions.settings_url`.
If `online_edit` is false, check local policy and Agent support. Do not open or
change permissions for the user. A missing field is unknown. A positive summary
still requires the current device policy and client approval. After a grant,
refresh `device_info` and check the requested operation before resuming.

| Request | Calls for a fresh request |
| --- | --- |
| Which machines are online? | `list_devices` only. Never run a command to check presence. |
| What OS or Agent version is reported? | Use the list. Only if missing, ask `device_info` for a uniquely selected online device. |
| What roots or permissions does my device have? | `list_devices`, then `device_info` on the selected ID. |
| Run a command | `list_devices`, `device_info`, then `start_process` if allowed. Read the same job only as needed. |

1. Check `complete` before concluding a device is missing. A partial list can omit another
   match. Refresh before relying on uniqueness. If still partial, report the
   limitation; do not guess or recommend pairing based on a missing row.
2. An exact returned `device_id` identifies a device. Otherwise match only
   attributes the user specified, such as a name or OS. Names need not be
   unique. If several rows match, ask the user to choose; show a short list
   of names, roles, status and distinguishing IDs. Never choose the first row,
   the only writable row or an online namesake of an offline target.
3. Prefer `connection_status`. `unknown` is not offline. If a legacy list has
   only `online`, confirm details before acting. Refresh after an account,
   connection, role or policy change. Never carry authorization across turns.
4. For a confirmed empty list offer [Connect a computer](https://rdh.easelian.com/connect)
   on the target computer. Keep codes on the pairing page. Check the account
   and invitations there. An accessible shared computer counts. For offline
   devices restart the existing Agent. Pairing needs explicit approval. Report `agent_version`, not the OS or protocol version.
   `online_update_status: supported` is not an update notification. Only the
   owner can manage updates in the console; there is no MCP update tool.

## Check access for the requested operation

Read `roots`, `allow_shell`, `allow_write`, `hardening` and limits from
`device_info`. Protocol flags such as `operation_receipts` are under
`device_info.capabilities`. Keep the role from the selected list row. A missing
field is not permission. Refresh details after any change of device, account,
role, connection or policy. Do not automatically query every row.

- For a command, require a complete current list, unambiguous online status,
  a known role, the named root, `allow_shell`, `start_process` in
  `hardening.effective_operations` and applicable limits from `device_info`.
  Check the actual requested operation for follow-ups. If information is missing,
  ambiguous or stale, refresh it. If explicitly denied, stop, do not retry.
- Check `allow_write`, `hardening.readonly_roots` and protected paths before
  file changes. A truncated path list is not proof a path is writable. Ask if
  several roots fit. Never use shell to evade a file restriction.
- `readonly` members can read and search, not write or run commands. `operator`
  members can also write and run commands when permitted. Members may manage
  only their own jobs and searches under the current grant. Shared access needs
  an accepted invitation and active Pro for both parties. One-time and recurring
  Pro qualify; credits alone do not. Browser and local MCP require the owner.

When the host can compose calls, it may await the list and then request
details in one model step. Apply the same checks and approvals in order. Use
only declared MCP arguments; never supply a device name in place of an ID.
