#!/usr/bin/env python3
"""
Make Asha call your phone (free testing with a Vobiz trial number, which can call out but not receive calls).

Usage:
    python3 scripts/call_me.py 9876543210
    python3 scripts/call_me.py 9876543210 --agent "Asha"

Before the first run, in Rasen:
  1. Phone numbers: connect Vobiz (Auth ID + Auth Token), import your trial number,
     and add the agent as an OUTBOUND agent on that number.
  2. Publish the agent.
  3. Developers -> API keys: create a key with calls.write, calls.read and config.read
     (short expiry, e.g. 7 days). The script asks for it; it is never printed or saved.

Each call uses Vobiz credit (~Rs 0.5/min) plus your Rasen plan's per-minute charge.
Standard library only (no installs).
"""
import argparse
import getpass
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import uuid

API = "https://api.rasen.ai/v1"

HINTS = {
    "number_not_outbound": "No outbound number on this agent. Rasen -> Phone numbers -> your Vobiz number -> add the agent as an OUTBOUND agent.",
    "outbound_number_ambiguous": "The agent has several outbound numbers and no primary one. Remove the extras or set one as primary.",
    "agent_not_live": "The agent isn't live. Click Publish in Rasen (and make sure it isn't paused).",
    "agent_not_published": "The agent isn't published. Click Publish in Rasen.",
    "forbidden": "The API key is missing a permission. It needs calls.write, calls.read and config.read.",
    "unauthenticated": "The API key is wrong, expired or revoked. Create a new one in Rasen -> Developers -> API keys.",
    "rate_limited": "Too many requests. Wait a minute and try again.",
}


def request(method, path, key, body=None):
    headers = {"Authorization": f"Bearer {key}", "Accept": "application/json"}
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
        headers["Idempotency-Key"] = str(uuid.uuid4())
    req = urllib.request.Request(API + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}")
        except ValueError:
            return e.code, {}
    except urllib.error.URLError as e:
        sys.exit(f"Couldn't reach Rasen ({e.reason}). Check your internet connection.")


def fail(status, payload):
    err = (payload or {}).get("error") or {}
    code = err.get("code") or ""
    details = err.get("details") or {}
    reason = details.get("reason") or details.get("conflict") or ""
    msg = HINTS.get(reason) or HINTS.get(code) or err.get("message") or f"HTTP {status}"
    extra = f" (needs: {', '.join(details['required_capabilities'])})" if details.get("required_capabilities") else ""
    sys.exit(f"Rasen said: {code or status}{(' / ' + reason) if reason else ''}\n-> {msg}{extra}")


def to_e164(raw):
    d = re.sub(r"\D", "", raw)
    if len(d) == 12 and d.startswith("91"):
        d = d[2:]
    elif len(d) == 11 and d.startswith("0"):
        d = d[1:]
    if not re.fullmatch(r"[6-9]\d{9}", d):
        sys.exit("Give a 10-digit Indian mobile number, e.g. 9876543210")
    return "+91" + d


def main():
    ap = argparse.ArgumentParser(description="Make the published Rasen agent call your phone.")
    ap.add_argument("phone", help="your 10-digit mobile number")
    ap.add_argument("--agent", default="", help="part of the agent's name, if you have more than one live agent")
    args = ap.parse_args()

    to = to_e164(args.phone)
    key = os.environ.get("RASEN_CALL_KEY") or getpass.getpass("Rasen API key (hidden, not saved): ").strip()
    if not key:
        sys.exit("No key given.")

    status, payload = request("GET", "/agents?state=live&limit=200", key)
    if status != 200:
        fail(status, payload)
    agents = payload.get("items") or []
    if args.agent:
        agents = [a for a in agents if args.agent.lower() in (a.get("name") or "").lower()]
    if not agents:
        sys.exit("No live (published) agent found" + (f" matching '{args.agent}'." if args.agent else ". Publish the agent in Rasen first."))
    if len(agents) > 1:
        names = ", ".join(a.get("name") or a["id"] for a in agents)
        sys.exit(f"Several live agents: {names}\nRun again with --agent \"<name>\".")
    agent = agents[0]

    print(f"\nAgent: {agent.get('name')}   Calling: {to[:3]} {to[3:8]} {to[8:]}")
    try:
        input("Press Enter to start the call (Ctrl+C to cancel) ")
    except (KeyboardInterrupt, EOFError):
        sys.exit("\nCancelled. No call made.")

    # metadata.phone lets the portal show who was called (Rasen webhooks never include phone numbers)
    status, payload = request("POST", "/calls", key, {"agent_id": agent["id"], "to": to, "metadata": {"phone": to, "source": "call_me"}})
    if status not in (200, 201, 202):
        fail(status, payload)
    call_id = payload["call_id"]
    print(f"Call started ({call_id}). Your phone should ring in a few seconds.\n")

    wait = payload.get("poll_after_seconds") or 5
    last = None
    started = time.time()
    while time.time() - started < 20 * 60:
        time.sleep(max(2, min(int(wait or 5), 15)))
        status, call = request("GET", f"/calls/{call_id}", key)
        if status != 200:
            fail(status, call)
        state = call.get("state")
        if state != last:
            print(f"  status: {state}")
            last = state
        wait = call.get("poll_after_seconds") or 5
        if call.get("terminal"):
            print(f"\nCall ended. Reason: {call.get('end_reason')}")
            if call.get("dial_outcome"):
                print(f"Dial outcome: {call.get('dial_outcome')} (SIP {call.get('dial_sip_code')})")
            if call.get("transfer_destination_label"):
                print(f"Transferred to: {call.get('transfer_destination_label')}")
            print("Transcript, summary and recording: portal Calls page in a minute or two.")
            return
    print("Still running after 20 minutes; stopped watching. Check Rasen -> Call history.")


if __name__ == "__main__":
    main()
