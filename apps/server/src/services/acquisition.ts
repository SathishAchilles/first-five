/**
 * Acquisition: imported channel performance (CSV) plus where study sessions came
 * from. Every rate is computed here from stored counts and returned with its
 * numerator and denominator. Meta Ads and Google Ads connections are planned.
 */
import { Prisma, type AcquisitionChannel } from "@prisma/client";
import { ACQUISITION_CHANNELS, CHANNEL_LABELS, type AcquisitionResponse, type ChannelImportResult, type RateValue } from "@firstfive/shared";
import type { AppContext } from "../context";
import { AppError } from "../lib/errors";
import { getOwnedProject } from "./projects";

const CHANNEL_KEYS = new Set<string>(ACQUISITION_CHANNELS.map((c) => c.key));
const CHANNEL_ALIASES: Record<string, AcquisitionChannel> = {
  instagram: "instagram_ads",
  "instagram ads": "instagram_ads",
  meta: "meta_ads",
  facebook: "meta_ads",
  "meta ads": "meta_ads",
  "facebook ads": "meta_ads",
  google: "google_ads",
  "google ads": "google_ads",
  "organic search": "organic_search",
  seo: "organic_search",
  organic: "organic_search",
  referrals: "referral",
};
const MAX_ROWS = 20_000;

export const ACQUISITION_INTEGRATIONS: AcquisitionResponse["integrations"] = [
  { key: "utm_referrer", name: "Study link tags and referrers", status: "available", description: "UTM tags, ad click IDs and the referring site are recorded when a participant opens your study link." },
  { key: "csv_import", name: "Channel performance import (CSV)", status: "available", description: "Import daily visitors, orders, revenue and spend per channel from your ads or analytics exports." },
  { key: "meta_ads", name: "Meta Ads", status: "planned", description: "Planned, not connected. Import Meta numbers by CSV for now." },
  { key: "google_ads", name: "Google Ads", status: "planned", description: "Planned, not connected. Import Google Ads numbers by CSV for now." },
];

function rate(num: number, den: number): RateValue & { exact: number | null } {
  return { numerator: num, denominator: den, percent: den ? Math.round((num / den) * 100) : null, exact: den ? Math.round((num / den) * 10_000) / 100 : null };
}

function normaliseChannel(raw: string): AcquisitionChannel | null {
  const v = raw.trim().toLowerCase().replace(/[-]/g, " ");
  const key = v.replace(/\s+/g, "_");
  if (CHANNEL_KEYS.has(key)) return key as AcquisitionChannel;
  return CHANNEL_ALIASES[v] ?? null;
}

/** Splits one CSV line, honouring double quotes. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

export interface ParsedChannelRow {
  date: Date;
  channel: AcquisitionChannel;
  visitors: number;
  orders: number;
  revenue: number;
  spend: number | null;
}

/** Parses and validates the whole file; any bad line rejects the import with its line number. */
export function parseChannelCsv(text: string): ParsedChannelRow[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) throw new AppError(400, "csv_empty", "The file needs a header row and at least one data row.");
  if (lines.length - 1 > MAX_ROWS) throw new AppError(400, "csv_too_large", `Import at most ${MAX_ROWS.toLocaleString("en-IN")} rows at a time.`);
  const header = splitCsvLine(lines[0]!).map((h) => h.toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const required = ["date", "channel", "visitors", "orders", "revenue"];
  const missing = required.filter((r) => col(r) < 0);
  if (missing.length) throw new AppError(400, "csv_header", `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Expected: date, channel, visitors, orders, revenue, spend (optional).`);
  const errors: string[] = [];
  const rows: ParsedChannelRow[] = [];
  const seen = new Set<string>();
  const num = (v: string | undefined) => (v === undefined || v === "" ? NaN : Number(v.replace(/[,₹\s]/g, "")));
  lines.slice(1).forEach((line, i) => {
    const n = i + 2;
    const cells = splitCsvLine(line);
    const dateStr = cells[col("date")] ?? "";
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    const date = m ? new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)) : null;
    if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateStr) return void errors.push(`Line ${n}: date must be YYYY-MM-DD.`);
    const channel = normaliseChannel(cells[col("channel")] ?? "");
    if (!channel) return void errors.push(`Line ${n}: unknown channel "${cells[col("channel")] ?? ""}".`);
    const visitors = num(cells[col("visitors")]);
    const orders = num(cells[col("orders")]);
    const revenue = num(cells[col("revenue")]);
    const spendRaw = col("spend") >= 0 ? cells[col("spend")] : undefined;
    const spend = spendRaw === undefined || spendRaw === "" ? null : num(spendRaw);
    if (!Number.isInteger(visitors) || visitors < 0) return void errors.push(`Line ${n}: visitors must be a whole number of 0 or more.`);
    if (!Number.isInteger(orders) || orders < 0) return void errors.push(`Line ${n}: orders must be a whole number of 0 or more.`);
    if (orders > visitors) return void errors.push(`Line ${n}: orders (${orders}) can't be more than visitors (${visitors}).`);
    if (!Number.isFinite(revenue) || revenue < 0) return void errors.push(`Line ${n}: revenue must be 0 or more.`);
    if (spend !== null && (!Number.isFinite(spend) || spend < 0)) return void errors.push(`Line ${n}: spend must be 0 or more.`);
    const key = `${dateStr}|${channel}`;
    if (seen.has(key)) return void errors.push(`Line ${n}: ${dateStr} ${channel} appears twice in this file.`);
    seen.add(key);
    rows.push({ date, channel, visitors, orders, revenue, spend });
  });
  if (errors.length) throw new AppError(400, "csv_invalid", `Nothing was imported. ${errors.slice(0, 5).join(" ")}${errors.length > 5 ? ` And ${errors.length - 5} more.` : ""}`, { lines: errors.slice(0, 50).join("\n") });
  return rows;
}

export async function importChannelPerformance(ctx: AppContext, userId: string, projectId: string, csv: string): Promise<ChannelImportResult> {
  const project = await getOwnedProject(ctx, userId, projectId);
  const rows = parseChannelCsv(csv);
  return ctx.db.$transaction(async (tx) => {
    const existing = await tx.channelPerformance.count({
      where: { projectId: project.id, OR: rows.map((r) => ({ date: r.date, channel: r.channel })) },
    });
    for (const r of rows) {
      const data = { visitors: r.visitors, orders: r.orders, revenue: new Prisma.Decimal(r.revenue), spend: r.spend === null ? null : new Prisma.Decimal(r.spend) };
      await tx.channelPerformance.upsert({
        where: { projectId_date_channel: { projectId: project.id, date: r.date, channel: r.channel } },
        create: { projectId: project.id, date: r.date, channel: r.channel, ...data },
        update: data,
      });
    }
    return { imported: rows.length - existing, replaced: existing };
  }, { timeout: 60_000 });
}

export async function getAcquisition(ctx: AppContext, userId: string, projectId: string, range: { from?: string; to?: string }): Promise<AcquisitionResponse> {
  const project = await getOwnedProject(ctx, userId, projectId);
  const parse = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00Z`) : undefined);
  const from = parse(range.from);
  const to = parse(range.to);
  const dateFilter = from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {};
  const perf = await ctx.db.channelPerformance.groupBy({
    by: ["channel"],
    where: { projectId: project.id, ...dateFilter },
    _sum: { visitors: true, orders: true, revenue: true, spend: true },
    _count: { _all: true },
  });
  const span = await ctx.db.channelPerformance.aggregate({ where: { projectId: project.id, ...dateFilter }, _min: { date: true }, _max: { date: true } });
  const channels = perf
    .map((p) => {
      const visitors = p._sum.visitors ?? 0;
      const orders = p._sum.orders ?? 0;
      const revenue = Number(p._sum.revenue ?? 0);
      return {
        channel: p.channel,
        label: CHANNEL_LABELS[p.channel],
        visitors,
        orders,
        conversion: rate(orders, visitors),
        revenue,
        spend: p._sum.spend == null ? null : Number(p._sum.spend),
        aov: orders ? Math.round(revenue / orders) : null,
      };
    })
    .sort((a, b) => b.visitors - a.visitors);
  const totals = channels.reduce((t, c) => ({ visitors: t.visitors + c.visitors, orders: t.orders + c.orders, revenue: t.revenue + c.revenue }), { visitors: 0, orders: 0, revenue: 0 });

  // Session behaviour by channel, across this project's finalized study sessions.
  const sessions = await ctx.db.studySession.findMany({
    where: { study: { projectId: project.id }, status: { in: ["completed", "dropped"] }, isRepeat: false },
    select: { id: true, status: true, acquisitionChannel: true, events: { select: { eventName: true, pagePath: true, properties: true, clientSequence: true }, orderBy: { clientSequence: "asc" } } },
  });
  const byChannel = new Map<string, typeof sessions>();
  for (const s of sessions) {
    const k = s.acquisitionChannel ?? "direct";
    byChannel.set(k, [...(byChannel.get(k) ?? []), s]);
  }
  const behaviour = [...byChannel.entries()]
    .map(([channel, list]) => {
      const completed = list.filter((s) => s.status === "completed").length;
      const drops = new Map<string, number>();
      const answers = new Map<string, number>();
      for (const s of list) {
        if (s.status === "dropped") {
          const last = [...s.events].reverse().find((e) => e.pagePath);
          if (last?.pagePath) drops.set(last.pagePath, (drops.get(last.pagePath) ?? 0) + 1);
        }
        for (const e of s.events) {
          const answer = e.eventName === "ff_prompt_answered" ? ((e.properties as { prompt?: { answer?: string } } | null)?.prompt?.answer ?? null) : null;
          if (answer) answers.set(answer, (answers.get(answer) ?? 0) + 1);
        }
      }
      const topDrop = [...drops.entries()].sort((a, b) => b[1] - a[1])[0];
      return {
        channel: channel as AcquisitionChannel,
        label: CHANNEL_LABELS[channel as AcquisitionChannel],
        sessions: list.length,
        completed,
        completion: rate(completed, list.length),
        topDropStep: topDrop ? { path: topDrop[0], count: topDrop[1] } : null,
        topAnswers: [...answers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([text, count]) => ({ text, count })),
      };
    })
    .sort((a, b) => b.sessions - a.sessions);

  const minDate = span._min.date;
  const maxDate = span._max.date;
  return {
    project: { id: project.id, name: project.name, isSample: project.isSample, currency: project.isSample ? "USD" : "INR" },
    period: {
      from: minDate?.toISOString().slice(0, 10) ?? null,
      to: maxDate?.toISOString().slice(0, 10) ?? null,
      days: minDate && maxDate ? Math.round((maxDate.getTime() - minDate.getTime()) / 86_400_000) + 1 : 0,
    },
    totals: { ...totals, conversion: rate(totals.orders, totals.visitors) },
    channels,
    behaviour,
    integrations: ACQUISITION_INTEGRATIONS,
  };
}
