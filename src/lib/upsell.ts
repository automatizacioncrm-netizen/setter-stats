import { z } from "zod";

export const UPSELL_CALENDAR = "Sesión Upsell CM - Clientes EM";
export const UPSELL_PRODUCT = "Circulo Millonario";
export const UPSELL_SALE_STAGE = "Ventas Confirmadas / Reserva";
export const UPSELL_LABEL = "Upsell Clientes EM - CM";

const count = z.number().int().nonnegative();
const stages = z.array(z.object({ fase: z.string(), total: count }));
const section = z.object({ upsell: z.unknown().optional() });
const metrics = z.object({
  summary: z.object({
    totalLeads: count,
    conCitaCalendar: count,
    sinCitaCalendar: count,
    estados: z.object({ confirmado: count, asistio: count, cancelado: count, noShow: count }),
    calendars: z.array(z.object({ calendar: z.literal(UPSELL_CALENDAR), count })),
  }),
  stages: z.object({ totalLeads: count, porEtapa: stages }),
  seteo: z.object({ seteados: count, faltanSetear: count }),
  conversion: z.object({
    pipeline: z.literal("upsell"),
    leads: count,
    ventas: count,
    conversionPct: z.number().finite().nullable(),
  }),
  sales: z.object({
    total: count,
    byStage: z.array(z.unknown()),
    productSummary: z.array(z.unknown()),
    conversionPorProductoMensual: z.array(z.unknown()),
    rows: z.array(z.unknown()),
  }),
});

export type UpsellMetrics = Pick<z.infer<typeof metrics>, "stages" | "seteo" | "conversion">;

export function readUpsellMetrics(data: Record<string, unknown>) {
  const business = z
    .object({
      conversionPorEmbudo: z.array(z.object({ pipeline: z.string() }).passthrough()),
      seteoPorEmbudo: section.optional(),
    })
    .safeParse(data["businessMetrics"]);
  const result = metrics.safeParse({
    summary: section.safeParse(data["pipelineSummary"]).data?.upsell,
    stages: z.object({ porEmbudo: section }).safeParse(data["etapasPorEmbudo"]).data?.porEmbudo
      .upsell,
    seteo:
      section.safeParse(data["seteoPorEmbudo"]).data?.upsell ??
      business.data?.seteoPorEmbudo?.upsell,
    conversion: business.data?.conversionPorEmbudo.find((row) => row.pipeline === "upsell"),
    sales: data["sales"],
  });
  if (result.success) {
    const { stages, seteo, conversion } = result.data;
    return { stages, seteo, conversion };
  }
  return undefined;
}
