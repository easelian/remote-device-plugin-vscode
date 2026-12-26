# Commands and managed jobs

Check permissions and limits as described in `SKILL.md`.
`start_process` requires a named `root` even when `cwd` is omitted or `"."`.
Set `cwd` relative to that root when the command needs a particular directory.
The command can access whatever the Agent OS account can access; its working
directory does not confine it to a file root.

Use `start_process` for an authorized command and retain its returned `job_id`.
A successful start receipt covers the start call; it does not establish the
command's exit status. `wait_seconds` bounds only the initial response wait:
0 to 5 seconds, default 1. It cannot wait out a long command. `timeout_seconds`
limits job runtime. When omitted, the effective default is the smaller of
300 seconds and `max_process_seconds`. An explicit value must be
at least 1 and fit both the device limit and the current tool schema.
A job can still be running when the initial wait ends.

## Decide from the job result, not the receipt

| Observation | Action |
| --- | --- |
| `running` or `cleanup_pending: true` | Wait with backoff, then `read_process` on the same `job_id`. |
| Full output page, even after exit | Continue from `next_offset` until a short page. |
| `exited`, cleanup complete, numeric `exit_code` | Report the code. Only zero indicates a successful command. Verify requested effects separately. |
| `failed`, `timed_out` or `terminated` | Report the actual state and any error. Do not rerun automatically. |
| Terminal state, no pending cleanup, null `exit_code` | Report that no exit code is available. Do not invent zero or poll indefinitely. |
| Lost reply or `recovered: true` | Follow [Recovery](recovery.md). A receipt may omit output or even the job ID. |

The first page holds 32768 Unicode characters. A subsequent page uses the
requested `limit` (default 32768). Compare `next_offset - offset` to that page's
limit, not to a byte length. Continue with `offset` set to `next_offset`, not
zero. A numeric cursor alone does not mean more data exists. For running jobs,
back off when the cursor stops advancing. If the initial page starts at zero,
is short and complete, and exit and cleanup are confirmed, do not reread it.
Report gaps, `output_dropped` and `output_truncated` even if the command exited
successfully. Read any remaining pages, but do not try to restore lost output
by repeating a command.

For a request only to launch a background job, report its ID and observed state.
If completion cannot be verified, report it as pending or unknown. Never start
another job to poll or replace the first after a lost response.

These jobs are not PTYs. `write_process_stdin` can send input or EOF to a managed
job; that input can itself authorize or trigger changes, so apply the same
authorization boundary as for the command. Do not send an approval response
automatically to an unexpected interactive prompt.

`list_processes` lists this Agent's managed jobs, not all system processes.
`terminate_process` immediately kills a managed process group and can lose work.
Confirm the exact job and consequence unless the user has already authorized
that termination. It cannot be used with an arbitrary system PID.
