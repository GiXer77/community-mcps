# Community MCPs

Unofficial MCPs for businesses I use as a customer. They let my own AI assistant talk to a business I already shop at.

**None of these are made, checked or approved by the businesses.** I build them as a private person, under my own name. If you are one of the businesses and want something changed, want to take one over, or want it removed, open an issue or write to me and I will do it.

## The MCPs

| Folder | Business | Sign-in | Can write | Version |
| --- | --- | --- | --- | --- |
| [`morgenlevering/`](morgenlevering/) | Morgenlevering (morgenlevering.no) | The customer's own | Registers an order after a yes and returns the shop's payment link. Never pays | 0.3.4 |
| [`sats/`](sats/) | SATS (sats.no) | None: public timetable only | No. Gives a link to the class on sats.no, where you book it yourself | 0.2.0 |

## The rules every MCP here follows

- **Always says it is unofficial.** Every answer starts with a label that says who made it and that the business did not.
- **Never pays.** An MCP may put an order together and register it after you have said yes. You pay yourself, on the business's own payment page.
- **Your sign-in stays yours.** No tool takes a password or a key as a parameter, and no answer returns one. The sign-in is sent only to the business's own domain.
- **Only what the question needs.** Answers are built from a short list of fields. Names, phone numbers, e-mail and payment details are not passed to the AI.
- **Seldom calls.** At least one second between calls, and lists are cached.

## How a folder is laid out

Each MCP is one folder made with the VegvisAI community MCP kit:

| File | What |
| --- | --- |
| `mcp.config.json` | The business, its domain, the one host the MCP may call, every declared write, and the tests |
| `tools.mjs` | The tools, written by hand |
| `runtime.mjs`, `server.mjs` | The kit's shared runtime and entry point, unchanged |
| `TEST-REPORT.md` | The developer's test for this version, with sha256 of every file |
| `README.md` | What it does and how to use it |

To add one: a new folder with the same files, and a new row in the table above.

## Licence

Apache 2.0. See [LICENSE](LICENSE).

Espen Brathaug
