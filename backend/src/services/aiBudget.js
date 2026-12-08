import prisma from "../prisma/prisma.js";

class BudgetExhausted extends Error {}

export function parseBudget(value) {
  if (!value) return null;
  const values = value.split(",").map(Number);
  if (values.length !== 4 || !values.every(limit => Number.isInteger(limit) && limit > 0 && limit <= 1_000_000_000)) return null;
  return values;
}

export async function reserveBudget(key, limits, tokens = 0) {
  const [rpm, tpm, rpd, tpd] = limits;
  const now = Date.now();
  const minute = new Date((Math.floor(now / 60_000) + 1) * 60_000);
  const day = new Date((Math.floor(now / 86_400_000) + 1) * 86_400_000);

  try {
    await prisma.$transaction(async tx => {
      for (const [suffix, boundary, requests, tokenLimit] of [
        ["minute", minute, rpm, tpm], ["day", day, rpd, tpd],
      ]) {
        if (tokens > tokenLimit) throw new BudgetExhausted();
        const touched = await tx.$executeRaw`
          INSERT INTO "AiBudget" ("key", "hits", "tokens", "until")
          VALUES (${key + ":" + suffix}, 1, ${tokens}, ${boundary})
          ON CONFLICT ("key") DO UPDATE
          SET "hits" = CASE WHEN "AiBudget"."until" < EXCLUDED."until" THEN 1 ELSE "AiBudget"."hits" + 1 END,
            "tokens" = CASE WHEN "AiBudget"."until" < EXCLUDED."until" THEN EXCLUDED."tokens" ELSE "AiBudget"."tokens" + EXCLUDED."tokens" END,
            "until" = EXCLUDED."until"
          WHERE "AiBudget"."until" < EXCLUDED."until"
             OR ("AiBudget"."until" = EXCLUDED."until" AND "AiBudget"."hits" < ${requests}
                  AND "AiBudget"."tokens" <= ${tokenLimit - tokens})
        `;
        if (!touched) throw new BudgetExhausted();
      }
    });
    return true;
  } catch (error) {
    if (error instanceof BudgetExhausted) return false;
    throw error;
  }
}

export async function isProviderPaused(provider) {
  const pause = await prisma.aiBudget.findUnique({
    where: { key: `pause:${provider}` }, select: { until: true },
  });
  return Boolean(pause && pause.until.getTime() > Date.now());
}

export async function pauseProvider(provider, duration) {
  const expiry = new Date(Date.now() + duration);
  await prisma.$executeRaw`
    INSERT INTO "AiBudget" ("key", "hits", "tokens", "until") VALUES (${`pause:${provider}`}, 0, 0, ${expiry})
    ON CONFLICT ("key") DO UPDATE SET "until" = GREATEST("AiBudget"."until", EXCLUDED."until")
  `;
}
