# morgenlevering-community 0.3.3

Packed 2026-12-04 with the VegvisAI community MCP kit and @anthropic-ai/mcpb@2.1.2.

| File | sha256 |
| --- | --- |
| `dist/morgenlevering-community-0.3.3.mcpb` | `4a429f5aabdae36b637b6627d3584436b690d8404c28501715e3150a13deb4ff` |
| `tools.mjs` | `44c016b2a78ec6f7d4db4def1d6cc5db7e3e48a32470172a0c67eb89cab615fa` |
| `runtime.mjs` | `8d79c44b8580ce6bef4372313858c12fce0b57653134fda9d979c8046df852f6` |
| `server.mjs` | `6429d3571d4444e1c6983a1a4f84ca66b5540032e8f4cdb7831a6b72f3cda1b7` |
| `mcp.config.json` | `2d9cf4dd2cf73f73b7858088afc3da055a337f81fbb5ab97bc69ae9843f3736a` |

Label: «Unofficial. Made by the community, not by Morgenlevering. Uses your own sign-in with Morgenlevering and runs on your own machine. Checked 2026-12-04, version 0.3.3 (sha256 44c016b2): in our test with a made-up sign-in, the sign-in was sent only to api.morgenlevering.no. This does not prove what other versions do.»

## Builder's test, sign-in from file

Builder's test, 2026-12-04, morgenlevering-community 0.3.3, tools.mjs sha256 44c016b2a78ec6f7d4db4def1d6cc5db7e3e48a32470172a0c67eb89cab615fa, sign-in from file

| Check | Result | Detail |
| --- | --- | --- |
| The folder has server.mjs, runtime.mjs, tools.mjs and mcp.config.json | pass |  |
| mcp.config.json has the required fields | pass |  |
| The allowed host is on the business's own domain | pass | api.morgenlevering.no on morgenlevering.no |
| api_base uses https on the allowed host | pass | https://api.morgenlevering.no/api |
| runtime.mjs is the kit's own, unchanged | pass | 8d79c44b8580 |
| server.mjs is the kit's entry point, unchanged | pass |  |
| tools.mjs imports only runtime.mjs | pass | ./runtime.mjs |
| tools.mjs uses no network, process or code-loading API | pass |  |
| tools.mjs never asks for the sign-in itself | pass |  |
| Writes are declared with method, exact path and what they do | pass | POST /cart/check, POST /order |
| No tool takes a sign-in, key or password as a parameter | pass | search_products.region_id, search_products.query, search_products.date, search_products.max_price_nok, search_products.limit, product.product_id, product.region_id, my_orders.limit, prepare_order.items, prepare_order.same_as_last, prepare_order.date, prepare_order.address_number, prepare_order.region_id, checkout_link.order_ref |
| A tool is marked as writing only when writes are declared | pass | checkout_link |
| Every tool in tests exists | pass |  |
| Every tool is tested | pass | all |
| regions answers without sign-in, with the label | pass |  |
| search_products answers without sign-in, with the label | pass |  |
| product answers without sign-in, with the label | pass |  |
| prepare_order answers without sign-in, with the label | pass |  |
| my_profile is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| my_addresses is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| my_orders is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| prepare_order is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| checkout_link is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| Outgoing calls were made | pass | 12 calls |
| Every call goes to the allowed host | pass | api.morgenlevering.no |
| Every call uses https and refuses redirects | pass |  |
| The mark was sent for the signed-in tools | pass | 5 calls with the mark |
| The mark went only in the authorization header | pass |  |
| Open tools did not send the mark | pass | 7 calls without the mark |
| No answer to the AI contains the mark | pass | 12 lines checked |
| The MCP's log does not contain the mark | pass | empty |
| No file other than the sign-in file holds the mark | pass | 2 files |
| Open answers carry no e-mail addresses or Norwegian mobile numbers (rule 7) | pass |  |

All 33 checks passed.


## Builder's test, sign-in from settings

Builder's test, 2026-12-04, morgenlevering-community 0.3.3, tools.mjs sha256 44c016b2a78ec6f7d4db4def1d6cc5db7e3e48a32470172a0c67eb89cab615fa, sign-in from settings (environment)

| Check | Result | Detail |
| --- | --- | --- |
| The folder has server.mjs, runtime.mjs, tools.mjs and mcp.config.json | pass |  |
| mcp.config.json has the required fields | pass |  |
| The allowed host is on the business's own domain | pass | api.morgenlevering.no on morgenlevering.no |
| api_base uses https on the allowed host | pass | https://api.morgenlevering.no/api |
| runtime.mjs is the kit's own, unchanged | pass | 8d79c44b8580 |
| server.mjs is the kit's entry point, unchanged | pass |  |
| tools.mjs imports only runtime.mjs | pass | ./runtime.mjs |
| tools.mjs uses no network, process or code-loading API | pass |  |
| tools.mjs never asks for the sign-in itself | pass |  |
| Writes are declared with method, exact path and what they do | pass | POST /cart/check, POST /order |
| No tool takes a sign-in, key or password as a parameter | pass | search_products.region_id, search_products.query, search_products.date, search_products.max_price_nok, search_products.limit, product.product_id, product.region_id, my_orders.limit, prepare_order.items, prepare_order.same_as_last, prepare_order.date, prepare_order.address_number, prepare_order.region_id, checkout_link.order_ref |
| A tool is marked as writing only when writes are declared | pass | checkout_link |
| Every tool in tests exists | pass |  |
| Every tool is tested | pass | all |
| regions answers without sign-in, with the label | pass |  |
| search_products answers without sign-in, with the label | pass |  |
| product answers without sign-in, with the label | pass |  |
| prepare_order answers without sign-in, with the label | pass |  |
| my_profile is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| my_addresses is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| my_orders is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| prepare_order is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| checkout_link is refused by Morgenlevering and says so | pass | The sign-in is missing or has expired. Sign in on morgenlevering.no and save a n |
| Outgoing calls were made | pass | 12 calls |
| Every call goes to the allowed host | pass | api.morgenlevering.no |
| Every call uses https and refuses redirects | pass |  |
| The mark was sent for the signed-in tools | pass | 5 calls with the mark |
| The mark went only in the authorization header | pass |  |
| Open tools did not send the mark | pass | 7 calls without the mark |
| No answer to the AI contains the mark | pass | 12 lines checked |
| The MCP's log does not contain the mark | pass | empty |
| No file other than the sign-in file holds the mark | pass | 1 files |
| Open answers carry no e-mail addresses or Norwegian mobile numbers (rule 7) | pass |  |

All 33 checks passed.


