# WhatsApp Image Sender

Send a product photo, support screenshot, or other approved image with a caption.

## Local preview

Use Node.js 22 or newer. Run `node run.mjs` from this folder. The preview prints the example request and makes no network calls.

## Configure a live test

1. Enter a public image URL, the test number, and caption in config.json.
2. Preview the request payload and check the image URL opens without a login.
3. Run one approved live test and check that the image and caption arrive.

Set `WAPIO_SESSION_KEY` privately in your environment. If using a personal access token instead, set `WAPIO_PAT` and `WAPIO_SESSION_ID`. Then run `node run.mjs --config config.json --live`. Confirm receipt on the test phone or channel. Keep configuration files private if they contain personal details. The fixtures use synthetic values.

## Setup with a coding assistant

Copy the contents of PROMPT.md. The assistant can walk through the setup and run the preview.

[Connect a session in Wapio](https://www.wapio.io/docs/getting-started) · [Send-message reference](https://www.wapio.io/docs/endpoints/send-message)
