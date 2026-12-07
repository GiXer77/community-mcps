# Morgenlevering (unofficial)

An MCP that lets your own AI assistant read your orders at morgenlevering.no and put a new order together. **Unofficial: not made, checked or approved by Morgenlevering.**

Morgenlevering delivers breakfast and gifts early in the morning (bread, pastries, breakfast boxes, spreads, flowers). It is not a grocery store, and the tool says so, so an AI does not pick it for everyday groceries.

You can say «bestill det samme som sist fra Morgenlevering til tirsdag». The assistant shows a summary. After your yes it registers the order and gives you a link to Morgenlevering's own payment page. You pay there yourself. If you do not pay, nothing is delivered.

## Tools

| Tool | Sign-in | What it does |
| --- | --- | --- |
| `regions` | No | Delivery regions and order deadlines |
| `search_products` | No | Products in a region by words, date and price, with a link to each |
| `product` | No | One product in full (ingredients, allergens) |
| `my_profile` | Yes | Whether the sign-in works and the e-mail is verified |
| `my_addresses` | Yes | Saved delivery addresses |
| `my_orders` | Yes | Order history, with sums computed by the tool |
| `prepare_order` | Yes, or no for an estimate | Puts an order together and checks it with the shop. Changes nothing |
| `checkout_link` | Yes | Registers the order and returns the link to the shop's payment page. The only tool that writes |

## What it can and cannot do

- It never pays. `checkout_link` is the only tool that changes anything, and it takes only the reference from the summary you saw, so the AI cannot change products, date, address or total in between.
- The payment link is returned only when it is https on `dintero.com`, the shop's payment provider.
- If you cancel on the payment page, the order is cancelled and nothing is delivered. It shows as cancelled in your order history. Ask for a new summary to try again.
- It cannot fill the cart on the website or in the app. The shop keeps the cart in the browser only.
- Accounts with a company account (invoice) and orders with a total of 0 are refused.
- It calls only `api.morgenlevering.no`, the interface the shop's own website uses. Every write it may make is listed in `mcp.config.json` under `writes`; anything else is refused by the runtime.

## The sign-in

The MCP uses your own session with Morgenlevering. It never asks for your password, and no tool takes the key as a parameter. Locally it reads the key from the extension's settings or from the file `~/.config/vegvis/morgenlevering-token`. Never paste the key in a chat or show it in a screenshot.

## Run it

Node 22, no dependencies.

```
claude mcp add morgenlevering -- node /path/to/community-mcps/morgenlevering/server.mjs
```

## Checked

Version 0.3.4: the developer's test passed with the sign-in from a file and from settings, see [TEST-REPORT.md](TEST-REPORT.md). The test shows what this version does; it does not prove what other versions do.

Tried by me on 2026-11-28: an order put together by talking on a phone ended on Morgenlevering's payment page with Vipps.

## To Morgenlevering

This is your service. If you want something changed, want to take this over as your own, or want it removed, open an issue here or write to me.

Espen Brathaug
