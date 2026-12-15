import VgenvClient from "./vgenv-node/index.mjs";
import { run } from "./vgenv-node/cli.mjs";
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== "--submit"))
  throw Error("Usage: node quickstart.mjs [--submit KEY]");
const client = new VgenvClient({ apiKey: process.env.VGENV_API_KEY });
let id;
await run(
  ["generate", "--prompt", "A paper city at dawn", ...args],
  client,
  (data) => {
    console.log(data);
    id = data.id;
  },
);
if (id) {
  const video = await client.waitForVideo(id);
  if (video.status !== "succeeded") throw Error(video.status);
  console.log(video.output.url);
}
