# Operation receipts and recovery

On devices advertising `operation_receipts`, the Hub records a receipt for a
supported change whether or not an ID was reserved. Reserving one first with
`prepare_operation` means the ID is already known if the execution response is
lost. Without it, recovery depends on an ID returned with the result or error,
or on correlating a receipt from `list_operations`.

Call the authorized tool directly by default. Keep its `operation_id` and
`support_id`. If the reply is lost, correlate `list_operations` on that
device by tool, time and any known identifiers. Do not assume the newest
receipt is yours. If several match, inspect the resulting state or leave
the outcome unknown. Never replay an uncertain action to recover output.

Reserve an ID first when exact recovery needs to survive a lost reply, for
example before an irreversible submit or when indistinguishable operations
may overlap. This option applies to commands, file changes, managed searches,
browser actions and local MCP calls that accept `operation_id`.

1. Call `prepare_operation` with `device_id` and `operation`: the target tool's
   exact name from the current enum, without a host-added namespace. Read-only
   tools are not supported. Preparation does not execute the change or grant permission.
2. Pass the returned `operation_id` unchanged to that tool on the same device,
   along with its required arguments. For example, `start_process` also needs
   the selected `root` and authorized `command`. Never invent an ID. The returned
   `expires_at` gives the receipt's expiry; do not derive it from device settings.
3. If the execution response is lost or times out, call `get_operation_status`
   with the original device and operation ID. If the ID was lost, correlate a
   receipt from `list_operations`. These queries return stored state and bounded
   summaries, may omit output or content, and do not execute the change again.

Apply the receipt flow only when both the tool and device support it. Lack of
receipt support is distinct from a rejected preparation request: do not drop
the ID or bypass a denial to force a change through.

## Resolve a lost response

Use `get_call_status` with `device_id` and `support_id` for ordinary device
calls or `list_calls` on that device if the response was lost. These summaries
can expire. For `list_devices` keep any `support_id` for support and refresh
the list if needed. There is no device history page for this lookup. Check
`complete`, `unavailable_cells` and `connection_status` before diagnosing
a missing or offline device.

`recovered: true` is a receipt, not the original response. `result_summary`
is bounded and may be empty. A missing field is not evidence of failure or of
non-execution. Use only identifiers returned for this device and this action:

- With `job_id`, call `read_process` from the last known `next_offset`, or
  zero if no output was received. With `search_id`, use `get_search_results`.
- If the ID is missing, `list_processes` or `list_searches` may help identify
  the task. Do not infer identity from recency alone. If still ambiguous, stop
  and report the uncertainty. Never send input to or terminate a guessed job.
- For a file change, read back the target and check content or whole-file hash.
  For a browser action, inspect the intended session and site state. A local MCP
  result may be unavailable; do not claim upstream success from a Hub receipt.

| Receipt state | Next step |
| --- | --- |
| `prepared` | The reservation exists. Submit the intended authorized call once if it has not been sent. |
| `pending`, `running` | Wait and query with backoff. Do not resubmit. |
| `not_sent` | Resolve the rejection before preparing a new ID for a still-authorized action. |
| `succeeded`, `failed` | Inspect the summary and actual state. A start receipt does not prove job completion. |
| `unknown` | Inspect the affected file, job or session. Explain remaining uncertainty before any further change. |

Never reuse an expired ID. Missing evidence after expiry, revocation or a
new sharing grant cannot establish non-execution. A disconnect, HTTP error
or a client's retry hint can occur after execution. Recover before retrying.
For `result_too_large` reduce a read range or recover a change from its receipt.

## Other failures

- Authentication failure: sign in again the way the connection step in
  `SKILL.md` describes for this host. Do not read credentials or replay refresh
  tokens. A lost rotation response may require signing in again.
- Missing/offline device or revoked access: refresh `list_devices` and report
  the result. Do not switch identities or devices as a workaround.
- Permission or capability failure: explain the returned restriction. Do not
  bypass it with shell or another tool. Permission changes require an explicit
  request and the owner's supported management flow.
- Read-only connection failure: retry at most once after a short delay with
  the same bounded arguments and target; otherwise report the failure.
- Schema validation rejected before dispatch: inspect the current schema and
  correct missing or misnamed fields once. Correct a change only when the
  rejection establishes that it was not dispatched; an ambiguous error or
  timeout requires recovery first.
- Stale file hash or existing-file conflict: reread and reconcile with current
  content. Never retry an overwrite using an empty `expected_sha256`.
- Busy service or unknown write outcome: retry a change only with evidence it
  was not dispatched, or after state inspection and authorization for the new
  action. Never replay browser submissions or one-use upload grants.
- `payment_required`: stop retrying. `get_billing_status` can report entitlement
  and remaining allowance. Explain observed values without initiating checkout,
  promoting plans, following payment links, or promising a refund/free retry.

Report authentication, host loading, routing, and device errors separately.
Do not interpret an empty device list as a connection failure or a missing
browser tool as an Agent crash. Only a complete empty inventory with no
unavailable regions warrants [Connect a computer](https://rdh.easelian.com/connect).
If authorization expired, reconnect from the original client. Keep existing
pairings. After setup, refresh discovery without replaying pending mutations.
