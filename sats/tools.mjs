// SATS community MCP (phase 1 and 2, Espen 2026-12-05): centers and group class timetables from the
// public booking page www.sats.no/booke (the data is embedded in the page), and a link to the class on
// sats.no where the member books it. No sign-in: SATS keeps its session in HttpOnly cookies, which a
// bookmark cannot read, and VegvisAI never takes a password (Espen 2026-12-05). Never books, cancels or
// pays (Espen: «Bekreftelser bør kjøres på sats.no sin plattform»).
import { api, cached, config } from "./runtime.mjs";

const PAGE = "https://www.sats.no/booke";
const RULES = "SATS booking rules: book up to 7 days ahead (Premium 14); at most 6 bookings (Premium 14) and 3 a day; cancel at least 2 hours before; 3 missed classes in 30 days give a 14-day booking block (sats.no/legal/bookingregler).";

function props(html) {
  const m = /<script data-props="true" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error("SATS has changed its booking page, so the timetable cannot be read right now. Use www.sats.no/booke.");
  return JSON.parse(m[1]);
}
const norm = (s) => String(s ?? "").toLowerCase().replace(/å/g, "aa").replace(/ø/g, "o").replace(/æ/g, "ae").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const ids = (list) => [...new Set((list || []).map(String))].filter((x) => /^\d{1,5}$/.test(x)).slice(0, 5);
const link = (clubId) => `${PAGE}?clubIds=${clubId}`;

async function centers() {
  return cached("centers", async () => {
    const d = props(await api("/booke", { as: "text" }));
    const groups = d.filters?.filters?.filters?.find((f) => f.formContentOptions?.content?.content?.[0]?.categories?.[0]?.queryName === "clubIds");
    const out = [];
    for (const country of groups?.formContentOptions?.content?.content ?? []) {
      for (const cat of country.categories ?? []) {
        for (const o of cat.options ?? []) out.push({ id: String(o.value), name: o.label, area: cat.id, country: country.header });
      }
    }
    if (!out.length) throw new Error("SATS has changed its booking page, so the list of centers cannot be read right now.");
    return out;
  });
}

// A class from the page, built from an allow-list of fields.
function klass(e, date) {
  const m = e.metadata || {};
  const club = String(e.id || "").split("p")[0];
  return {
    class_id: e.id,
    name: m.name,
    center: m.clubName,
    center_id: club,
    date: (m.startsAt || date || "").slice(0, 10),
    time: m.time,
    starts_at: m.startsAt,
    duration_min: m.duration,
    instructor: String(m.instructor || "").replace(/^m\/\s*/, ""),
    full: !!e.hasWaitingList,
    waiting_list: e.hasWaitingList ? e.waitingListCount ?? 0 : 0,
    status: e.hasWaitingList ? `Full, ${e.waitingListCount ?? 0} on the waiting list` : "Places free when the page was read",
    book_on_sats: link(club),
  };
}

async function timetable(centerIds) {
  return cached(`tt:${centerIds.join(",")}`, async () => {
    const s = props(await api(`/booke?clubIds=${centerIds.join(",")}`, { as: "text" })).schedule || {};
    return (s.events || []).flatMap((day) => (day.events || []).map((e) => ({ raw: e, c: klass(e, day.date) })));
  });
}

const centerIds = { type: "array", items: { type: "string", pattern: "^[0-9]{1,5}$" }, minItems: 1, maxItems: 5, description: "SATS center ids from find_centers, for example \"221\" for Ullevaal." };

export const tools = {
  find_centers: {
    description: `SATS centers (gyms) by name or area, with the center id the other tools need. No sign-in. Norway, Denmark, Finland and Sweden. Ullevål is spelled Ullevaal by SATS.`,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", maxLength: 60, description: "Part of the center or area name, for example \"Ullevål\", \"Oslo\" or \"Bergen\". Empty lists all." },
        country: { type: "string", enum: ["Norway", "Denmark", "Finland", "Sweden"] },
      },
      additionalProperties: false,
    },
    run: async ({ query = "", country } = {}) => {
      const q = norm(query);
      const list = (await centers()).filter((c) => (!country || c.country === country) && (!q || norm(c.name).includes(q) || norm(c.area).includes(q)));
      return { found: list.length, centers: list.slice(0, 40), note: list.length > 40 ? "Showing 40. Narrow the search." : undefined };
    },
  },

  find_classes: {
    description: `Group classes at one or more SATS centers in the coming days (as far ahead as SATS shows publicly), with time, length, instructor and whether the class is full and how many are on the waiting list. No sign-in. Each class has a link to sats.no, where the member books it. ${RULES}`,
    inputSchema: {
      type: "object",
      properties: {
        center_ids: centerIds,
        date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Only this date (YYYY-MM-DD)." },
        from_time: { type: "string", pattern: "^\\d{2}:\\d{2}$", description: "Earliest start, HH:MM." },
        to_time: { type: "string", pattern: "^\\d{2}:\\d{2}$", description: "Latest start, HH:MM." },
        class_name: { type: "string", maxLength: 60, description: "Part of the class name, for example \"spinning\", \"yoga\" or \"pump\"." },
        only_free: { type: "boolean", description: "Leave out full classes." },
        limit: { type: "integer", minimum: 1, maximum: 60, default: 25 },
      },
      required: ["center_ids"],
      additionalProperties: false,
    },
    run: async ({ center_ids, date, from_time, to_time, class_name, only_free = false, limit = 25 }) => {
      const cs = ids(center_ids);
      if (!cs.length) throw new Error("Give at least one center id from find_centers.");
      const n = norm(class_name);
      const list = (await timetable(cs)).map((x) => x.c).filter((c) =>
        (!date || c.date === date) && (!from_time || c.time >= from_time) && (!to_time || c.time <= to_time) &&
        (!n || norm(c.name).includes(n)) && (!only_free || !c.full));
      return { found: list.length, classes: list.slice(0, limit), how_to_book: "Open book_on_sats, sign in on sats.no, choose the date and press «Book» on the class. The booking and its confirmation happen at SATS.", rules: RULES };
    },
  },

  class_details: {
    description: "One SATS group class: description, instructor, length, whether it is full, and the link to book it on sats.no. No sign-in.",
    inputSchema: {
      type: "object",
      properties: { class_id: { type: "string", pattern: "^[0-9]{1,5}p[0-9]{1,12}$", description: "class_id from find_classes." } },
      required: ["class_id"],
      additionalProperties: false,
    },
    run: async ({ class_id }) => {
      const club = class_id.split("p")[0];
      const hit = (await timetable([club])).find((x) => x.raw.id === class_id);
      if (!hit) return { found: false, note: "That class is not in SATS's public timetable now. It may have passed or been cancelled. Search again with find_classes." };
      const e = hit.raw;
      return {
        ...hit.c,
        description: String(e.text || "").slice(0, 600),
        instructor_is_pt: e.metadata?.pt === "PT" || undefined,
        instructor_pt_page: e.ptLink?.href ? `https://www.sats.no${e.ptLink.href}` : undefined,
        rules: RULES,
      };
    },
  },

  booking_link: {
    description: "The link to book a SATS group class on sats.no yourself, with what to press. The AI never books; the booking and its confirmation happen at SATS. No sign-in.",
    inputSchema: {
      type: "object",
      properties: { class_id: { type: "string", pattern: "^[0-9]{1,5}p[0-9]{1,12}$", description: "class_id from find_classes." } },
      required: ["class_id"],
      additionalProperties: false,
    },
    run: async ({ class_id }) => {
      const club = class_id.split("p")[0];
      const hit = (await timetable([club])).find((x) => x.raw.id === class_id);
      if (!hit) return { found: false, note: "That class is not in SATS's public timetable now. Search again with find_classes." };
      const c = hit.c;
      return {
        link: c.book_on_sats,
        steps: [`Open the link and sign in on sats.no if asked.`, `Choose ${c.date} in the date row.`, `Find ${c.name} at ${c.time} (${c.center}) and press «Book»${c.full ? ", or «Bli med på venteliste» since it is full" : ""}.`, "SATS shows the booking in the SATS app and on Min side."],
        class: c,
        rules: RULES,
      };
    },
  },

};
