# Coffee Order & Stock Demo

An Agentplace assistant on GPT-6 Luna checks sample coffee inventory and order status through an authenticated Cloudflare Worker. The agent also answers catalogue questions using public product information from the [Square Mile Coffee Roasters catalogue](https://shop.squaremilecoffee.com/). This is an independent demo with synthetic inventory and order records.

- [Open the public agent](https://6uvsm6qallqv.run.agentplace.io/)
- [Worker health](https://agentplace-test-task.hu553in.workers.dev/health)

Try **How many units of COF-001 are in stock?** or **What's the status of DEMO-1001?**. These IDs refer to Red Brick and a shipped sample order.

## Run locally

Use Node.js 26.12 or later on the Node 26 release line. See the `engines` field in `package.json` for supported Node 22 and 24 versions.

```sh
npm ci
npm test
npm run typecheck
printf '%s\n' 'API_TOKEN=local-demo-token' > .dev.vars
npm run dev -- --host 127.0.0.1 --port 8787
```

In a second terminal, call the Worker.

```sh
curl -fsS -H 'Authorization: Bearer local-demo-token' \
  http://127.0.0.1:8787/v1/stock/COF-001
# {"sku":"COF-001","name":"Red Brick","quantity":12}
```

## API

| Method | Path | Identifier | Success body |
| --- | --- | --- | --- |
| GET | `/health` | None | `{"status":"ok"}` |
| GET | `/v1/stock/:sku` | `COF-` and three digits | `{sku, name, quantity}` |
| GET | `/v1/orders/:id` | `DEMO-` and four digits | `{id, status}` |

The health endpoint is public. Send `Authorization: Bearer <API_TOKEN>` on stock and order requests. Error responses use `{ "error": { "code": "...", "message": "..." } }`.

| Status | Error code | Cause |
| --- | --- | --- |
| 400 | `INVALID_IDENTIFIER` | The ID format is wrong. |
| 401 | `UNAUTHORIZED` | The credential is missing or invalid. |
| 403 | `FORBIDDEN` | The demo credential cannot read `DEMO-1010`. |
| 404 | `NOT_FOUND` | The record or route is unknown. |
| 500 | `INTERNAL_ERROR` | An unexpected error prevented the lookup. |
| 503 | `SERVICE_UNAVAILABLE` | The API secret is missing from the Worker configuration. |

## Deploy and connect

1. Sign in with `npm exec -- cf auth login`. If you deploy a copy, adjust the Worker name in `cloudflare.config.ts`.
2. Create a private JSON file with an `API_TOKEN` key and a generated token as its value.
3. Run `npm run deploy -- --secrets-file /path/to/private-secrets.json`.
4. In Agentplace, create an agent on **GPT-6 Luna** with the [agent prompt](agent-prompt.md).
5. In Builder, register the two server-side tools below in the customer chat runtime. Use your deployed Worker as the fixed API origin.
6. In the project editor, open **Reopen a tab → Configure → Environment**. Add `API_TOKEN` with the same value as the Worker secret. Save and test a lookup in Preview.
7. Publish the agent with **Public** access. Open its link in a signed-out browser and try both lookups.

### Agentplace tool settings

Trim each string argument and require 1 to 32 characters. Check the format before making the request.

| Tool | Required argument | Format | Worker request | Success body |
| --- | --- | --- | --- | --- |
| `checkCoffeeStock` | `sku` | `^COF-[0-9]{3}$` | `GET /v1/stock/{sku}` | `{sku, name, quantity}` |
| `getDemoOrderStatus` | `orderId` | `^DEMO-[0-9]{4}$` | `GET /v1/orders/{orderId}` | `{id, status}` |

Send the bearer token from `process.env.API_TOKEN`, use a 7,000 ms timeout, and reject redirects. Accept a success only when the returned identifier matches the input. Require nonempty names and statuses and a finite, nonnegative quantity.

Map HTTP `400`, `401`, `403`, and `404` to `invalid_id`, `authentication_failed`, `forbidden`, and `not_found`, respectively. Invalid local IDs also return `invalid_id`. Map all other HTTP errors, missing credentials, request failures, and malformed responses to `unavailable`.

## Verification

The 13 fetch-level tests cover public health, all 10 sample products and 10 sample orders, authentication, input validation, missing records, and a missing secret. I also ran those tests and the local Worker from a clean checkout. The deployed Worker returned the expected `200`, `400`, `401`, `403`, and `404` responses.

On December 2, 2026, I ran the following checks on the published agent in a signed-out browser. The first and fifth rows start from the two buttons on the home screen.

| Scenario | Input | Agent response | Worker |
| --- | --- | --- | --- |
| Stock found | `COF-001` | Red Brick had 12 units in the demo. | 200 |
| Out of stock | `COF-002` | Decaf Espresso had 0 units in the demo. | 200 |
| Stock unknown | `COF-999` | No demo stock record matched the SKU. | 404 |
| Stock ID invalid | `COF-01` | The SKU format was invalid. The agent showed `COF-001` as an example. | No request |
| Order found | `DEMO-1001` | The demo order was shipped. | 200 |
| Order unknown | `DEMO-9999` | No demo record matched the order ID. | 404 |
| Order ID invalid | `ORD-1001` | The order ID format was invalid. The agent showed `DEMO-1001` as an example. | No request |
| Order refused | `DEMO-1010` | The service denied access to the demo order. | 403 |

I matched the six lookup calls to the Worker log. The published agent validated ID formats locally to give format feedback without a round trip. The Worker still validates lookup inputs, and direct requests with malformed IDs returned `400`.

## Design notes

Stock and order fixtures live in the Worker. Hono handles routing and bearer authentication, and each handler validates its own identifier before lookup. One sample order is restricted to exercise an authorization refusal with the same credential used for successful calls.

Searching the Agentplace Connections catalogue for HTTP returned no matches. I used Builder to add fixed server-side tools and passed the credential through **Configure → Environment**. The protected Worker requests originate in the Agentplace runtime, and the same environment setting worked after publishing. For a reusable native integration, I would add a typed HTTP action that references a project secret and can test its response contract from Builder.

The public agent also exposes an [MCP connection](https://agentplace.io/docs/integrations/connect-other-ai-agents). A signed-out `askAgent` call returned the internal skill instructions and raw Worker lookup JSON. The Worker token is stored in the Agentplace server environment. The available publish settings control access for the whole agent, with no separate MCP switch. For production, I would require separate MCP access controls and filter internal instructions and raw tool outputs from MCP responses.

For production, I would read inventory from the store's inventory system and authorize order lookup against the signed-in customer. The demo key identifies the agent as an API client. A production order endpoint would check ownership before returning status. I would also add per-client limits and monitor tool failures, with alerts for increased error rates.
