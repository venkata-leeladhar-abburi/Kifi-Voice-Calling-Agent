# Feedback for the Rasen team

From building **Asha**, an inbound hospital appointment agent (Hinglish/English) on Rasen, with webhook tools into a
Supabase booking engine, a Vobiz phone number and a staff portal that reads Rasen's webhooks and API.
November 2026. Call IDs below are from workspace testing; happy to share more detail.

---

## What worked well

- **Tool calling is reliable and fast.** Webhook tools ran in 0.4–1.2 s; the agent used them correctly to check
  real availability and book.
- **Hinglish conversation quality** in the browser Test agent was very good after prompt tuning.
- **API design:** Standard Webhooks signing, idempotency keys, clear error envelopes, the tool-outcomes endpoint
  and transcript turn timings (`start_ms/end_ms`) made debugging possible.
- **Privacy-first defaults:** no phone numbers or recording URLs in webhooks; recordings streamed through the
  authenticated API with Range support.
- **Docs MCP server:** answering questions from the docs inside the coding tool saved a lot of time.
- **India telephony:** Vobiz connected with just Auth ID + Token; +91 numbers routed to the India region automatically.

---

## Issues and suggestions (most important first)

### P1. A failed emergency transfer hangs up on the caller
- **Seen:** `call_01m8h5yw5nyvh1ykdmjkzqr403`: agent said "connecting you to our emergency desk", `transfer_call`
  succeeded, then `transfer_handoff` ended `indeterminate / call_ended` after 10 s and the call ended. The destination
  phone never rang. (Likely a carrier limit on a Vobiz trial account, still being confirmed with Vobiz.)
- **Why it matters:** for healthcare, a dropped emergency call is the worst outcome.
- **Suggest:** when a handoff fails for any reason, return the caller to the agent with a signal it can act on (so it
  can read out the emergency number), and expose the carrier's failure reason in tool outcomes. Document
  per-carrier transfer requirements (e.g. simultaneous-call capacity).

### P1. Test agent runs the draft, phone calls run the published version, and nothing says so
- **Seen:** browser tests were good; the first phone call ran a version published hours earlier (without the fixes),
  so it interrupted callers and behaved differently.
- **Suggest:** a clear banner in Test agent ("Testing your draft. Phone calls use version X from <time>.
  Publish to update."), and a warning on Phone numbers when the draft has unpublished changes.

### P1. Outbound call with no transcript
- **Seen:** `call_01m8h3pa59epft6f79tz2e5wva` (outbound, answered, 5 min, recording present) returned
  `transcript_state: absent`, so summary and extraction were `unavailable` and our portal couldn't see the booking.
  The next outbound call (after a fresh publish) had a transcript.
- **Suggest:** explain why a transcript can be absent when a recording exists, and allow re-running analysis.

### P2. Callers hear broken audio on phone calls; recordings are clean
- **Seen:** 4 calls to 3 different phones via Vobiz (`call_01m8h4vmz3d78k8yb6ee3apnq0`,
  `call_01m8h54mkhaex60ppme3gkqhjh`, `call_01m8h59jnh72v3sa6hjqf90w2h`); one caller said "your signal is breaking".
  Browser calls were clean.
- **Suggest:** per-call media diagnostics (jitter, packet loss, late frames on the carrier stream) in Call history or
  the API, so customers can tell carrier problems from platform problems.

### P2. Dashboard tool editor format differs from the API docs
- **Seen:** pasting tool JSON in the API's shape failed one error at a time: `source` not editable,
  `schema.description` not editable, `value_type` required, then "No description" per parameter.
- **Suggest:** document the dashboard JSON shape (or accept the API shape), and show all validation errors at once.

### P2. Turn-taking is hard to tune
- **Seen:** with Response patience 400 ms, the agent cut in on 52 of 159 replies (1 in 3) because callers pause
  0.5–1 s mid-sentence (common in Hinglish speech). 800 ms would have avoided ~85%. The dashboard hint suggested
  staying under 500.
- **Suggest:** document `user_turn_timeout_ms` and recommended values per language; consider semantic end-of-turn
  detection; publish a "cut-in rate" metric per call (we computed it from transcript timings).

### P3. No "call my phone" button
- **Seen:** to test on a real phone with an outbound-only trial number we had to write a script calling `POST /calls`.
- **Suggest:** a "Call me" button in Test agent using an assigned outbound number.

### P3. Variables and dashboard flows aren't documented
- **Seen:** prompt `{{variables}}` stayed empty; only `agent_name` and `language` are built-in. Dashboard menus
  (Phone numbers, outbound assignment, Developers → Webhooks) are not described in the docs, which are API-first.
- **Suggest:** a short dashboard guide per page, and a list of built-in variables in the prompt editor.

### P3. Webhook/API convenience for operators
- **Seen:** webhooks never include caller numbers; recordings need a separate API key and call. For an inbound
  hospital line the caller's number is the main patient identifier.
- **Suggest:** an opt-in, per-endpoint setting to include the caller's number for inbound calls (with a privacy
  warning), and a short-lived signed recording link option.

---

## Questions we'd like answered

1. Do transfers on Vobiz need two simultaneous channels? What should happen when the second leg can't be placed?
2. Why was the transcript `absent` on `call_01m8h3pa59epft6f79tz2e5wva`, and can analysis be re-run?
3. Did your media servers see late or lost packets on the Vobiz stream for the choppy calls listed above?
4. Is there a supported way to tune barge-in sensitivity or end-of-turn detection beyond Response patience?
