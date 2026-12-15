"""V3 quote and opt-in submission CLI."""

import argparse
import csv
import json
import os
import re
import urllib.request
from pathlib import Path

from . import VgenvClient, VgenvError


def run(argv=None, client=None):
    parser = argparse.ArgumentParser(allow_abbrev=False)
    parser.add_argument("command", choices=["estimate", "generate", "batch", "status"])
    parser.add_argument("value", nargs="?")
    parser.add_argument("--prompt", default="A paper city at dawn")
    parser.add_argument(
        "--tier",
        choices=["swift", "fast", "standard", "enhanced", "quality"],
        default="swift",
    )
    parser.add_argument("--duration", type=int, choices=range(2, 16), default=5)
    parser.add_argument("--count", type=int, default=1)
    parser.add_argument(
        "--submit", help="Paid generation. Reuse the key only for an identical retry."
    )
    parser.add_argument("--wait", action="store_true")
    a = parser.parse_args(argv)
    if a.submit is not None and (
        a.command not in ("generate", "batch")
        or not re.fullmatch("[a-zA-Z0-9_-]{8,80}", a.submit)
    ):
        parser.error("Expected generate or batch and an 8–80 character key")
    if not 1 <= a.count <= 10000 or (a.count != 1 and a.command != "estimate"):
        parser.error("Only estimate accepts --count (1..10000)")
    if a.command == "estimate" and client is None and not os.getenv("VGENV_API_KEY"):
        if a.value:
            parser.error("Unexpected argument")
        with urllib.request.urlopen(
            "https://api.vgenv.com/v1/billing/config", timeout=15
        ) as response:
            products = json.load(response)["models"]["standard"]["products"]
        rate = products[a.tier]["displayUnitPriceMicrosByResolution"]["768p"]["USD"]
        if type(rate) is not int or rate <= 0:
            raise ValueError("Invalid public rate")
        print("Public USD catalog", f"{rate * a.duration * a.count / 1000000:.6f}")
        return
    client = client or VgenvClient(os.getenv("VGENV_API_KEY"))
    if a.command == "status":
        video = client.get_video(a.value or "")
        print(video["id"], video["status"], (video.get("output") or {}).get("url", ""))
        return
    rows = [{"prompt": a.prompt}]
    if a.command == "batch":
        if not a.value or Path(a.value).stat().st_size > 1048576:
            parser.error("Expected CSV up to 1 MiB")
        with open(a.value, encoding="utf-8-sig", newline="") as f:
            rows = []
            for row in csv.DictReader(f):
                if len(rows) >= 100:
                    parser.error("Maximum 100 rows")
                rows.append(row)
        if not rows:
            parser.error("CSV is empty")
    elif a.value:
        parser.error("Unexpected argument")
    jobs = []
    total = 0
    currency = None
    for row in rows:
        if not (row.get("prompt") or "").strip():
            parser.error("Missing prompt")
        job = {
            "model": "base",
            "tier": a.tier,
            "duration": a.duration,
            "resolution": "768p",
            "aspect_ratio": "16:9",
            "prompt": row["prompt"],
        }
        if row.get("image_url"):
            if not row["image_url"].startswith("https://"):
                parser.error("Expected HTTPS image")
            job["image_url"] = row["image_url"]
        price = client.quote_video(job)["price"]
        if (
            price["currency"] not in ("USD", "CNY")
            or currency
            and currency != price["currency"]
            or type(price["amount_micros"]) is not int
            or price["amount_micros"] <= 0
        ):
            raise ValueError("Invalid or mixed quotes")
        currency = price["currency"]
        total += price["amount_micros"] * a.count
        jobs.append(job)
    print(currency, f"{total / 1000000:.6f}")
    if a.submit:
        for i, job in enumerate(jobs, 1):
            key = f"{a.submit}-{i}" if a.command == "batch" else a.submit
            video = client.create_video(job, idempotency_key=key)
            print(video["id"], video["price"], flush=True)
            if a.wait:
                video = client.wait_for_video(video["id"])
                if video["status"] != "succeeded":
                    raise RuntimeError(video["status"])
                print(video["output"]["url"])


def main():
    try:
        run()
    except VgenvError as e:
        raise SystemExit(f"API HTTP {e.status}") from None


if __name__ == "__main__":
    main()
