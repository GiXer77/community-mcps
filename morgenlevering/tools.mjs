// Tools for the unofficial community MCP for morgenlevering.no.
// Built with the VegvisAI community MCP kit (../kit). The only file written by hand.
// Rules 7 and 8: answers from allow-lists, sums computed here.

import { api, cached, config, redeem, strip, sum, ticket } from "./runtime.mjs";

function slim(p, date) {
  const days = p.availability.filter((a) => a.quantity > 0).map((a) => a.date);
  return {
    id: p.productId,
    name: (p.title || "").trim(),
    price_nok: p.price,
    producer: p.producer?.name,
    categories: [...new Set((p.categories || []).map((c) => c.name))],
    labels: (p.attributes || []).map((a) => a.name),
    available: date ? days.includes(date) : days,
    link: `${config.shop_url}/product/${p.productId}`,
  };
}

// Allow-lists for the signed-in tools. Add a field only when a question needs it.
function place(a = {}) {
  return {
    street: [a.streetName, a.streetNo].filter((x) => x != null && x !== "").join(" ") + (a.entrance ? a.entrance : ""),
    postcode: a.zip,
    city: a.city,
    region_id: a.regionId,
  };
}

function item(p = {}) {
  return {
    name: (p.name || "").trim(),
    producer: p.supplier,
    quantity: p.quantity,
    price_nok: p.price,
    ...(p.bundleProducts?.length ? { contains: p.bundleProducts.map((b) => `${b.quantity} × ${(b.name || "").trim()}`) } : {}),
    link: `${config.shop_url}/product/${p.id}`,
  };
}

function order(d = {}) {
  return {
    order_id: d.orderId,
    delivery_date: d.deliveryDate,
    status: d.orderStatus,
    cancelled: Boolean(d.cancelled),
    refunded: Boolean(d.refunded),
    items: (d.products || []).map(item),
    freight_nok: d.freight?.price ?? 0,
    total_nok: d.grossAmount,
  };
}

// The shop cleans names and numbers this way before it sends an order.
const clean = (t) => String(t ?? "").replace(/[\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/[^\S ]/g, " ");
const samePlace = (a, b) => JSON.stringify(place(a)) === JSON.stringify(place(b));
const activeAddresses = async () =>
  ((await api("/address?b2bMode=false", { signedIn: true })) || []).filter((a) => a.active !== false && a.deliveryAddress);
const lastOrders = async () =>
  ((await api("/order-history?b2bMode=false&sort=asc", { signedIn: true })) || [])
    .flatMap((d) => d.deliveries || [])
    .sort((a, b) => String(b.deliveryDate).localeCompare(String(a.deliveryDate)));
// Error codes from the shop are short words; anything else is not passed on.
const code = (e) => (/^[\w.-]{1,60}$/.test(e?.data?.code || "") ? e.data.code : `status ${e?.status ?? "unknown"}`);

export const tools = {
  regions: {
    description: "Delivery regions of Morgenlevering (breakfast and gifts delivered early in the morning, not groceries), with the region id the other tools need and the order deadline. No sign-in.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: async () => {
      const regions = await cached("regions", () => api("/region"));
      return Promise.all(
        regions.map(async (r) => ({
          id: r.id,
          name: r.name,
          delivery_weekdays: r.availableWeekdays,
          order_deadline_day_before: await cached(`dl${r.id}`, () => api(`/region/${r.id}/deadlines`)),
        })),
      );
    },
  },
  search_products: {
    description:
      "Morgenlevering delivers breakfast and gifts to the door early in the morning: bread, rolls, pastries, breakfast boxes, spreads, juice, coffee, flowers and gifts. It is not a grocery store: no milk, meat, vegetables, dairy or household goods. For everyday groceries, do not use this tool; use a grocery shop instead. Search the products of Morgenlevering in one region: name, price, producer and which dates it can be delivered. No sign-in. Give a link to the product; the customer orders and pays on morgenlevering.no.",
    inputSchema: {
      type: "object",
      properties: {
        region_id: { type: "integer", description: "From the tool regions. 7 is Østlandet." },
        query: { type: "string", description: "Words to look for in name, description, producer and category. Empty lists everything." },
        date: { type: "string", description: "Delivery date YYYY-MM-DD. Only products that can be delivered that day." },
        max_price_nok: { type: "number" },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 20 },
      },
      required: ["region_id"],
      additionalProperties: false,
    },
    run: async ({ region_id, query = "", date, max_price_nok, limit = 20 }) => {
      const store = await cached(`store${region_id}`, () => api(`/store/${Number(region_id)}`));
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = store.products.filter((p) => {
        if (p.addOnOnly) return false;
        if (max_price_nok != null && p.price > max_price_nok) return false;
        const days = p.availability.filter((a) => a.quantity > 0).map((a) => a.date);
        if (date ? !days.includes(date) : days.length === 0) return false;
        const text = [p.title, strip(p.description), p.producer?.name, ...(p.categories || []).map((c) => c.name)]
          .join(" ")
          .toLowerCase();
        return words.every((w) => text.includes(w));
      });
      return { total: hits.length, products: hits.slice(0, limit).map((p) => slim(p, date)) };
    },
  },
  product: {
    description: "One product of Morgenlevering in full: description, ingredients, allergens, price and delivery dates. No sign-in.",
    inputSchema: {
      type: "object",
      properties: { product_id: { type: "string" }, region_id: { type: "integer" } },
      required: ["product_id", "region_id"],
      additionalProperties: false,
    },
    run: async ({ product_id, region_id }) => {
      const store = await cached(`store${region_id}`, () => api(`/store/${Number(region_id)}`));
      const p = store.products.find((x) => x.productId === product_id);
      if (!p) throw new Error("No such product in this region.");
      const info = Object.fromEntries(Object.entries(p.additionalInformation || {}).map(([k, v]) => [k, strip(v)]));
      return { ...slim(p), description: strip(p.description), ...info, one_per_delivery: p.onePerDelivery };
    },
  },
  my_profile: {
    description:
      "The signed-in customer's own profile at Morgenlevering: whether the sign-in works and the e-mail is verified, and the number of company accounts. Uses the customer's own sign-in. Read only.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: async () => {
      const c = await api("/customer", { signedIn: true });
      return {
        signed_in: true,
        email_verified: Boolean(c?.emailVerified),
        company_accounts: Array.isArray(c?.companies) ? c.companies.length : 0,
      };
    },
  },
  my_addresses: {
    description:
      "The signed-in customer's saved delivery addresses at Morgenlevering: street, entrance, postcode, city, region and which one is the main address. No names or phone numbers. Uses the customer's own sign-in. Read only.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: async () => {
      const list = await api("/address?b2bMode=false", { signedIn: true });
      // The shop keeps one row per name/phone variant; without those fields they are duplicates.
      const seen = new Map();
      for (const a of Array.isArray(list) ? list : []) {
        if (a.active === false) continue;
        const p = place(a.deliveryAddress);
        const key = JSON.stringify(p);
        seen.set(key, { ...p, main: Boolean(a.isPrimary) || Boolean(seen.get(key)?.main) });
      }
      return [...seen.values()];
    },
  },
  my_orders: {
    description:
      "The signed-in customer's order history at Morgenlevering, newest first: delivery date, status, products, freight and total, with sums computed by the tool. No address, phone, e-mail or payment details. Uses the customer's own sign-in. Read only.",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "integer", minimum: 1, maximum: 50, default: 10 } },
      additionalProperties: false,
    },
    run: async ({ limit = 10 }) => {
      // Same call as the shop's own "My orders" page (consumer mode).
      const days = await api("/order-history?b2bMode=false&sort=asc", { signedIn: true });
      const orders = (Array.isArray(days) ? days : []).flatMap((d) => d.deliveries || []).map(order);
      orders.sort((a, b) => String(b.delivery_date).localeCompare(String(a.delivery_date)));
      const shown = orders.slice(0, Math.min(Math.max(1, limit), 50));
      // Sums are computed here, not by the AI (a model added these up wrong in the test).
      const paid = shown.filter((o) => !o.cancelled && !o.refunded);
      return {
        orders_shown: shown.length,
        sum_total_nok: sum(paid.map((o) => o.total_nok)),
        sum_freight_nok: sum(paid.map((o) => o.freight_nok)),
        sum_note: "Computed by the tool over the orders shown, without cancelled or refunded ones. Use these sums; do not add up again. A cancelled order may be one the customer stopped on the payment page before paying. This tool cannot see payments, so do not guess about charges or refunds.",
        orders: shown,
      };
    },
  },
  prepare_order: {
    description:
      "Put together an order at Morgenlevering and check it with the shop: products, delivery date, freight and total. Changes nothing and orders nothing. " +
      "Say what to order with items (ids from search_products) or with same_as_last (the customer's latest order). Without a date it answers which dates work. " +
      "With the customer's sign-in it uses a saved address and returns order_ref for checkout_link. With region_id instead it gives an estimate without sign-in. " +
      "Always show the user the whole summary and ask: change something, keep shopping on morgenlevering.no, or go to checkout?",
    inputSchema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          description: "The whole cart. To change the cart, call again with the full new list.",
          items: {
            type: "object",
            properties: { product_id: { type: "string", description: "id from search_products" }, quantity: { type: "integer", minimum: 1, maximum: 20 } },
            required: ["product_id"],
            additionalProperties: false,
          },
        },
        same_as_last: { type: "boolean", description: "Start from the customer's latest order that was not cancelled. Needs sign-in. items are added on top." },
        date: { type: "string", description: "Delivery date YYYY-MM-DD." },
        address_number: { type: "integer", minimum: 1, description: "Which saved address, counted as in my_addresses. Default: the main address." },
        region_id: { type: "integer", description: "Only for an estimate without sign-in. Gives no order_ref." },
      },
      additionalProperties: false,
    },
    run: async ({ items = [], same_as_last = false, date, address_number, region_id }) => {
      const estimate = region_id != null;
      if (estimate && same_as_last) throw new Error("same_as_last needs the sign-in; leave out region_id.");
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("date must be YYYY-MM-DD.");
      let address = null;
      if (!estimate) {
        const rows = await activeAddresses();
        if (!rows.length) throw new Error("No saved delivery address. Add one on morgenlevering.no first.");
        if (address_number != null) {
          const places = [...new Map(rows.map((r) => [JSON.stringify(place(r.deliveryAddress)), r])).values()];
          const pick = places[address_number - 1];
          if (!pick) throw new Error(`No saved address number ${address_number}. See my_addresses.`);
          address = rows.find((r) => r.isPrimary && samePlace(r.deliveryAddress, pick.deliveryAddress)) || pick;
        } else {
          address = rows.find((r) => r.isPrimary) || rows[0];
        }
      }
      const region = estimate ? Number(region_id) : address.deliveryAddress.regionId;
      const store = await cached(`store${region}`, () => api(`/store/${region}`));
      const wanted = new Map(); // store product -> quantity
      const left_out = [];
      let copied_from = null;
      if (same_as_last) {
        const last = (await lastOrders()).find((o) => !o.cancelled);
        if (!last) throw new Error("No earlier order to copy.");
        copied_from = { order_id: last.orderId, delivery_date: last.deliveryDate };
        for (const it of last.products || []) {
          const p = store.products.find((x) => String(x.externalProductId) === String(it.id));
          if (p) wanted.set(p, (wanted.get(p) || 0) + (it.quantity || 1));
          else left_out.push({ name: (it.name || "").trim(), reason: "no longer in the shop in this region" });
        }
      }
      for (const it of items) {
        const p = store.products.find((x) => x.productId === it.product_id);
        if (p) wanted.set(p, (wanted.get(p) || 0) + (it.quantity || 1));
        else left_out.push({ product_id: it.product_id, reason: "not found in this region; use an id from search_products" });
      }
      if (!wanted.size) return { ready: false, reason: "No products that can be ordered.", left_out, shop_link: config.shop_url };
      const cart = [...wanted].map(([p, quantity]) => ({ p, quantity }));
      const daysFor = ({ p, quantity }) => p.availability.filter((a) => a.quantity >= quantity).map((a) => a.date);
      const possible_dates = daysFor(cart[0]).filter((d) => cart.every((c) => daysFor(c).includes(d)));
      const lines = cart.map(({ p, quantity }) => ({
        product_id: p.productId,
        name: (p.title || "").trim(),
        producer: p.producer?.name,
        quantity,
        price_nok: p.price,
        line_nok: sum([p.price * quantity]),
        ...(date && !daysFor({ p, quantity }).includes(date) ? { problem: "cannot be delivered on this date in this quantity" } : {}),
      }));
      const base = {
        ...(copied_from ? { copied_from } : {}),
        items: lines,
        ...(left_out.length ? { left_out } : {}),
        ...(address ? { deliver_to: place(address.deliveryAddress) } : { region_id: region }),
        shop_link: config.shop_url,
      };
      if (!date) return { ready: false, reason: "Ask the user which delivery date.", possible_dates: possible_dates.slice(0, 14), ...base };
      if (lines.some((l) => l.problem)) return { ready: false, reason: "Not everything can be delivered on this date.", possible_dates: possible_dates.slice(0, 14), delivery_date: date, ...base };
      const products_nok = sum(lines.map((l) => l.line_nok));
      // The shop's own check of a cart: freight, discounts and errors per product. Changes nothing.
      const { data: check } = await api("/cart/check", {
        method: "POST",
        signedIn: !estimate,
        body: {
          products: cart.map(({ p, quantity }) => ({ id: p.externalProductId, quantity, price: p.price, vatRate: p.vatRate })),
          orderTotal: products_nok,
          regionId: region,
          deliveryDate: date,
        },
      });
      const errors = (check?.itemErrors || []).map((e) => ({
        name: (cart.find((c) => String(c.p.externalProductId) === String(e.itemReference))?.p.title || "").trim(),
        error: /^[\w.-]{1,60}$/.test(e.error || "") ? e.error : "refused by the shop",
      }));
      const freight_nok = Number(check?.freight?.amount) || 0;
      const discount_nok = Number(check?.discountedAmount) || 0;
      const total_nok = sum([products_nok, -discount_nok, freight_nok]);
      const summary = {
        delivery_date: date,
        ...base,
        products_nok,
        ...(discount_nok ? { discount_nok } : {}),
        freight_nok,
        total_nok,
        sum_note: "Computed by the tool. Use these sums; do not add up again.",
      };
      if (errors.length) return { ready: false, reason: "The shop refused part of the cart.", errors, ...summary };
      if (estimate) return { ready: false, reason: "An estimate without sign-in. Connect the account to get a payment link, or order on morgenlevering.no.", ...summary };
      const order_ref = await ticket({
        d: date,
        r: region,
        a: address.addressId,
        l: cart.map(({ p, quantity }) => [p.sku, quantity]),
        t: total_nok.toFixed(2),
        p: check?.promotions || [],
      });
      return {
        ready: true,
        ...summary,
        order_ref,
        order_ref_valid_minutes: 15,
        next: "Show the user this summary and ask: change something, keep shopping on morgenlevering.no (the cart here cannot be moved there), or go to checkout? Only after a clear yes to checkout, call checkout_link with order_ref.",
      };
    },
  },
  checkout_link: {
    writes: true,
    description:
      "Go to checkout: registers the order from prepare_order at Morgenlevering and returns a link to the shop's payment page (Dintero), where the user pays with Vipps or card. " +
      "Call it only after the user has seen the summary from prepare_order and clearly said yes to checkout. It never pays, and the order is not completed until the user has paid on that page. " +
      "It takes only order_ref, so it orders exactly what was summarised.",
    inputSchema: {
      type: "object",
      properties: { order_ref: { type: "string", description: "From prepare_order, unchanged." } },
      required: ["order_ref"],
      additionalProperties: false,
    },
    run: async ({ order_ref }) => {
      const me = await api("/customer", { signedIn: true });
      if (Array.isArray(me?.companies) && me.companies.length) throw new Error("This account has a company account. Order on morgenlevering.no instead.");
      const t = await redeem(order_ref);
      if (!t) throw new Error("This order_ref is not valid or has expired. Run prepare_order again and show the user the new summary.");
      if (!(Number(t.t) > 0)) throw new Error("The total is 0. Order on morgenlevering.no instead.");
      const row = (await activeAddresses()).find((r) => r.addressId === t.a);
      if (!row) throw new Error("The delivery address is no longer saved. Run prepare_order again.");
      const a = row.deliveryAddress;
      // The same order the shop's own checkout sends when the customer orders for themselves.
      // Name, e-mail and mobile come from the account and go only to the shop; they are not returned.
      const body = {
        sessionId: t.id,
        payment: { paymentMethodType: "DINTERO" },
        sender: { firstName: clean(a.firstName), lastName: clean(a.lastName), email: me.email, mobile: clean(a.mobile) },
        deliveries: [
          {
            products: t.l.map(([sku, quantity]) => ({ sku, quantity })),
            deliveryAddress: {
              firstName: clean(a.firstName),
              lastName: clean(a.lastName),
              regionId: t.r,
              countryCode: a.countryCode ?? "NO",
              zipCode: a.zip ?? "",
              postalName: a.city ?? "",
              streetName: a.streetName ?? "",
              mobile: clean(a.mobile),
              streetNumber: a.streetNo,
              entrance: a.entrance,
              floorType: a.floorType,
              floorNumber: a.floorNo,
              flatNumber: a.flatNo,
              co: a.co,
              deliveryPointId: a.deliveryPointId,
            },
            notifications: { recipientSms: true, senderSms: true },
          },
        ],
        totalPrice: t.t,
        deliveryDate: t.d,
        promotions: t.p || [],
        salesChannel: "WEBSHOP",
      };
      let res;
      try {
        res = await api("/order", { method: "POST", signedIn: true, body });
      } catch (e) {
        if (e?.data?.code === "duplicateOrder") {
          throw new Error("A payment link was already made for this summary. Use that link, or run prepare_order again for a new one.");
        }
        if (e?.status) throw new Error(`Morgenlevering did not accept the order (${code(e)}). Nothing was ordered. The user can order on ${config.shop_url}.`);
        throw e;
      }
      const link = res.data?.status === "dintero-redirect" ? String(res.data.redirectUrl || "") : "";
      let host = "";
      try {
        const u = new URL(link);
        if (u.protocol === "https:") host = u.hostname;
      } catch {}
      if (res.status === 202 && (host === "dintero.com" || host.endsWith(".dintero.com"))) {
        return {
          payment_link: link,
          total_nok: Number(t.t),
          delivery_date: t.d,
          deliver_to: place(a),
          next: "Give the user the payment link as it is. The order is not completed until the user has paid there. If the user does not pay, nothing is delivered. Tell the user this too: if they cancel on the payment page, the order is cancelled and nothing is delivered or charged; it shows as cancelled in the order history. To try again, ask for a new summary with prepare_order. Afterwards my_orders shows whether it went through.",
        };
      }
      return {
        payment_link: null,
        warning: `Morgenlevering registered the order but gave no payment link (status ${res.status}). Tell the user to check «Mine bestillinger» on ${config.shop_url} now.`,
      };
    },
  },
};
