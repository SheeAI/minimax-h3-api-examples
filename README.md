# MiniMax H3 Video API examples

Generate 2–15 second (768p) or 4–15 second (480p) MiniMax H3 videos with a small, asynchronous REST API.

[![API status](https://img.shields.io/website?url=https%3A%2F%2Fapi.vgenv.com%2Fv1%2Fstatus&label=API)](https://vgenv.com/status)
[![Docs](https://img.shields.io/badge/docs-v3-b9ff66)](https://vgenv.com/developers/docs)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

- From **$0.0015 per output second** for 480p Swift generation
- Text-to-video, first/last-frame video, and ordered reference images
- Standard HTTP and JSON; no SDK dependency
- Idempotent creation, cursor pagination, queue status, and cancellation
- Paid API results are private and watermark-free

> vgenv is an independent service and is not affiliated with or endorsed by MiniMax. `base` is a vgenv public model identifier and execution commitment.

## Check a batch budget without an API key

Install the [Node.js SDK](vgenv-node/README.md) and CLI from GitHub Releases with Node.js 22 or later. The estimate command reads the [MiniMax H3 API pricing](https://vgenv.com/en/minimax-h3-api) without creating a video.

```sh
npm install https://github.com/SheeAI/minimax-h3-api-examples/releases/download/v0.2.0/sgcy1991-vgenv-0.2.0.tgz
npx vgenv estimate --duration 10 --count 100
```

From a source checkout, run either command with VGENV_API_KEY unset. These read only the [public catalog](https://vgenv.com/pricing). With a key, estimate uses the authenticated project quote and settlement currency.

```sh
node vgenv-node/cli.mjs estimate --duration 10 --count 100
PYTHONPATH=vgenv-python python3 -m vgenv.cli estimate --duration 10 --count 100
```

Last checked 2026-12-15 against the public USD catalog. The 100-clip example returns $1.95. These are budget estimates. Paid generation and the n8n templates have not been tested end to end in this release.

## Quickstart

Create an API key at [vgenv API Keys](https://vgenv.com/api-keys), add Project balance, and export the key only in your server-side shell:

```bash
export VGENV_API_KEY="vgenv_live_..."
```

Check a quote first. This does not create a job. To pay for a generation, remove `/quote` and assign a new key per logical request.

```bash
curl https://api.vgenv.com/v3/videos/quote \
  -H "Authorization: Bearer $VGENV_API_KEY" \
  -H "Idempotency-Key: h3-readme-001" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "base",
    "tier": "fast",
    "prompt": "A cinematic paper city waking at sunrise, tiny windows lighting up one by one",
    "duration": 5,
    "resolution": "480p",
    "aspect_ratio": "9:16"
  }'
```

Only creation returns a Video resource with an `id`, final price snapshot, and queue state. Poll that resource until it reaches `succeeded`, `failed`, or `cancelled`:

```bash
curl "https://api.vgenv.com/v3/videos/$VIDEO_ID" \
  -H "Authorization: Bearer $VGENV_API_KEY"
```

## Runnable examples

The examples use only standard runtimes and do not save your key to disk.

### Node.js 22+

```bash
node quickstart.mjs
```

### Python 3.11+

```bash
python3 quickstart.py
```

Both examples request a quote by default. Append `--submit my-unique-request-001` to create a **paid** job, wait for completion and display a temporary private URL. Keep the same key and payload when retrying a submission.

- [MiniMax H3 pricing and examples](https://vgenv.com/en/minimax-h3-api)
- [Node CLI](vgenv-node/) · [Python CLI](vgenv-python/) · [MCP setup](https://vgenv.com/mcp)

## Tools and integrations

- [Download the preview](https://github.com/SheeAI/minimax-h3-api-examples/releases/tag/v0.2.0) · [VS Code quote command](vscode/) · [MCP setup and skill](mcp/)
- [Community ComfyUI nodes](https://github.com/SheeAI/ComfyUI-vgenv) for text, first frames and reference images.
- [Video API Index](https://huggingface.co/spaces/sgcy2026/video-api-index) compares selected public rates. It is maintained by vgenv.

## Automation

- [n8n workflow](n8n/) — quote first and poll an approved video.
- Docker from this checkout: `docker build -t vgenv-local vgenv-node`, then `docker run --rm -e VGENV_API_KEY vgenv-local estimate --count 10`.
- Verify with `node --test cli.test.mjs n8n/test.mjs` and `PYTHONPATH=vgenv-python python3 -m unittest test_cli`.

## Image inputs

Use `frame_images` for a first frame, last frame, or both:

```json
{
  "model": "base",
  "prompt": "The paper bird takes flight as the camera slowly pushes in",
  "frame_images": [{
    "type": "image_url",
    "image_url": { "url": "https://example.com/first-frame.webp" },
    "frame_type": "first_frame"
  }]
}
```

Use `reference_images` for up to nine ordered character, product, scene, or style references:

```json
{
  "model": "base",
  "prompt": "Keep the product identity from image one and the lighting direction from image two",
  "reference_images": [
    { "type": "image_url", "image_url": { "url": "https://example.com/product.webp" } },
    { "type": "image_url", "image_url": { "url": "https://example.com/lighting.webp" } }
  ]
}
```

Images may be public HTTPS URLs or JPEG/PNG/WebP Data URLs. Each image is limited to 5 MiB. `frame_images` and `reference_images` cannot be combined in one request.

## Production checklist

- Keep `VGENV_API_KEY` on your server; never ship it in a browser or mobile bundle.
- Reuse one `Idempotency-Key` only for the same logical creation request.
- Treat `price`, supported configurations, and task state as server-authoritative.
- Back off on `429` responses using the `Retry-After` header.
- Store completed output before its signed URL expires.
- Handle `failed` and `cancelled` as terminal states; platform failures release reserved balance.

## API resources

- [MiniMax H3 API landing page](https://vgenv.com/en/minimax-h3-api)
- [Developer documentation](https://vgenv.com/developers/docs)
- [Live API status](https://vgenv.com/status)
- [Interactive OpenAPI](https://api.vgenv.com/docs)
- [Free MiniMax H3 generator](https://vgenv.com/en/minimax-h3)

## 中文说明

本仓库提供可直接运行的 MiniMax H3 REST API 示例。API 按生成秒数计费，创建时返回最终报价并冻结余额；成功后结算，平台失败或排队取消时释放冻结金额。完整字段、图片输入规则和错误码请查看[中文开发者文档](https://vgenv.com/developers/docs)。
