# vgenv for Node.js

Official Node.js client for the [vgenv](https://vgenv.com) AI video generation API: create 2–15 second (768p) or 4–15 second (480p) [MiniMax H3](https://vgenv.com/en/minimax-h3) videos from text, frames, or reference images, billed per output second. Zero runtime dependencies.

- [Developer documentation](https://vgenv.com/developers/docs)
- [API pricing](https://vgenv.com/en/minimax-h3-api)
- [API keys](https://vgenv.com/api-keys)

## Install

```bash
npm install @sgcy1991/vgenv
```

## Paid creation example

```js
import { VgenvClient } from "@sgcy1991/vgenv";

const vgenv = new VgenvClient({ apiKey: process.env.VGENV_API_KEY });

const video = await vgenv.createVideo(
  {
    model: "base",
    tier: "fast",
    prompt: "A cinematic paper city waking at sunrise, tiny windows lighting up one by one",
    duration: 5,
    resolution: "480p",
    aspect_ratio: "9:16",
  },
  { idempotencyKey: "checkout-item-42" },
);

const result = await vgenv.waitForVideo(video.id, {
  onProgress: (current) => console.log(`${current.status}: ${current.progress}%`),
});

if (result.status === "succeeded") {
  console.log(result.output.url); // signed URL, store it before it expires
}
```

Keep your key server-side; never ship it in a browser or mobile bundle. Reuse one `Idempotency-Key` only for the same logical creation request, and back off on `429` responses using `Retry-After` (the client already does this while polling).

> vgenv is an independent service and is not affiliated with or endorsed by MiniMax.

## License

MIT

## CLI

Without VGENV_API_KEY, estimate reads only the public USD catalog. Other commands require a project key.

Set VGENV_API_KEY on your server. Test locally with Node 22+.

```sh
npx vgenv estimate --duration 10 --count 100
npx vgenv animate https://example.org/photo.jpg --prompt "Slow pan"
npx vgenv generate --prompt "Slow pan" --submit shot-0001
npx vgenv status VIDEO_ID
npx vgenv download VIDEO_ID --out result.mp4
npx vgenv batch shots.jsonl
```

Only --submit creates paid jobs. Quotes do not lock prices. JSONL accepts up to 100 lines like {"prompt":"Morning fog"} with optional image_url. Retry the same ordered file and key after interruption. Do not reuse a key for different work. Installed command: vgenv.
