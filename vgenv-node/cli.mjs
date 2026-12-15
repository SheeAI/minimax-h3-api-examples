#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readFile, stat } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { realpathSync } from "node:fs";
import VgenvClient from "./index.mjs";

function check(ok, message) {
  if (!ok) throw Error(message);
}
export async function run(args, client, print = console.log) {
  const {
    positionals: [cmd, arg, ...extra],
    values: v,
  } = parseArgs({
    args,
    allowPositionals: true,
    options: Object.fromEntries(
      [
        "tier",
        "duration",
        "resolution",
        "prompt",
        "image",
        "count",
        "submit",
        "out",
      ].map((k) => [k, { type: "string" }]),
    ),
  });
  check(!extra.length, "Unexpected argument");
  if (!cmd || cmd === "help")
    return print(
      "vgenv estimate|generate|animate URL|batch FILE.jsonl|status ID|download ID --out FILE [--submit KEY]",
    );
  if (["status", "download"].includes(cmd)) {
    check(/^[\w-]+$/.test(arg || "") && !v.submit, "Provide a video ID");
    const video = await client.getVideo(arg);
    if (cmd === "status")
      return print({ id: video.id, status: video.status, price: video.price });
    check(
      video.status === "succeeded" &&
        v.out &&
        video.output?.url?.startsWith("https://"),
      "Expected ready video and --out FILE",
    );
    const r = await fetch(video.output.url, {
      redirect: "error",
      signal: AbortSignal.timeout(120000),
    });
    check(r.ok && r.body, "Download failed");
    await pipeline(
      r.body,
      createWriteStream(v.out, { flags: "wx", mode: 0o600 }),
    );
    return print(v.out);
  }
  check(
    ["estimate", "generate", "animate", "batch"].includes(cmd),
    "Unknown command",
  );
  check(
    ["animate", "batch"].includes(cmd) ? !!arg : !arg,
    "Check positional arguments",
  );
  const duration = Number(v.duration ?? 5),
    tier = v.tier ?? "swift",
    resolution = v.resolution ?? "768p",
    n = Number(v.count ?? 1);
  check(
    ["swift", "fast", "standard", "enhanced", "quality"].includes(tier) &&
      ["480p", "768p"].includes(resolution) &&
      Number.isInteger(duration) &&
      duration >= (resolution === "480p" ? 4 : 2) &&
      duration <= 15,
    "Invalid tier, resolution or duration",
  );
  check(
    Number.isInteger(n) &&
      n > 0 &&
      n <= 10000 &&
      (cmd === "estimate" || n === 1),
    "Only estimate supports --count (1..10000)",
  );
  if (v.submit !== undefined)
    check(
      cmd !== "estimate" && /^[\w-]{8,80}$/.test(v.submit),
      "Use an 8–80 character submission key for a paid command",
    );
  if (cmd === "estimate" && !client) {
    const response = await fetch("https://api.vgenv.com/v1/billing/config", {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    check(response.ok, "Public catalog unavailable");
    const catalog = await response.json();
    const rate =
      catalog.models?.standard?.products?.[tier]
        ?.displayUnitPriceMicrosByResolution?.[resolution]?.USD;
    const micros = rate * duration * n;
    check(
      Number.isSafeInteger(rate) && rate > 0 && Number.isSafeInteger(micros),
      "Invalid public rate",
    );
    return print({
      source: "Public USD catalog",
      clips: n,
      currency: "USD",
      total: micros / 1e6,
    });
  }
  let rows = [
    {
      prompt:
        v.prompt ??
        (cmd === "estimate" ? "A slow camera move over a paper city." : ""),
      image_url: cmd === "animate" ? arg : v.image,
    },
  ];
  if (cmd === "batch") {
    check((await stat(arg)).size <= 1048576, "File too large");
    rows = (await readFile(arg, "utf8"))
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line));
    check(rows.length <= 100, "Maximum 100 rows");
  }
  const jobs = rows.map(({ prompt, image_url }) => {
    check(typeof prompt === "string" && prompt.trim(), "Provide a prompt");
    if (image_url != null)
      check(
        typeof image_url === "string" &&
          new URL(image_url).protocol === "https:",
        "Provide an HTTPS image",
      );
    return {
      model: "base",
      tier,
      resolution,
      duration,
      aspect_ratio: "16:9",
      prompt,
      ...(image_url ? { image_url } : {}),
    };
  });
  let total = 0,
    currency;
  for (const job of jobs) {
    const { price: p } = await client.quoteVideo(job);
    check(
      ["CNY", "USD"].includes(p.currency) &&
        (!currency || currency === p.currency) &&
        Number.isSafeInteger(p.amount_micros) &&
        p.amount_micros > 0,
      "Invalid or mixed quotes",
    );
    currency = p.currency;
    total += p.amount_micros * n;
  }
  check(Number.isSafeInteger(total), "Amount overflow");
  print({ clips: jobs.length * n, currency, total: total / 1e6 });
  if (!v.submit) return;
  for (const [i, job] of jobs.entries()) {
    const idempotencyKey =
      cmd === "batch" ? v.submit + "-" + (i + 1) : v.submit;
    const video = await client.createVideo(job, { idempotencyKey });
    print({ id: video.id, status: video.status, price: video.price });
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
) {
  try {
    const args = process.argv.slice(2);
    await run(
      args,
      args.length &&
        args[0] !== "help" &&
        (args[0] !== "estimate" || process.env.VGENV_API_KEY)
        ? new VgenvClient({ apiKey: process.env.VGENV_API_KEY })
        : null,
    );
  } catch (e) {
    console.error(e.status ? "API HTTP " + e.status : e.message);
    process.exitCode = 1;
  }
}
