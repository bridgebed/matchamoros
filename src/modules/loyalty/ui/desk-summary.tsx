import { formatShortDate, toLocalInputValue } from "@/shared/lib/datetime";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { AlertIcon } from "@/shared/ui/icons";
import { Card } from "@/shared/ui/page-shell";
import { ShowMoreList } from "@/shared/ui/show-more-list";
import { describeMovement, type LoyaltyDesk } from "../domain";

/** "24 dic, 4:12 p.m." en la zona de la app. */
function when(instant: string): string {
  const [date, time] = toLocalInputValue(new Date(instant), APP_TIME_ZONE).split("T");
  const [hour, minute] = time.split(":").map(Number);
  return `${formatShortDate(date)}, ${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "a.m." : "p.m."}`;
}

/** Cómo va la tarjeta y quién puso cada sello, para notar trampas. */
export function DeskSummary({ desk }: { desk: LoyaltyDesk }) {
  const stats = [
    { value: desk.customers, label: desk.customers === 1 ? "cliente con tarjeta" : "clientes con tarjeta" },
    { value: desk.stampsThisWeek, label: "sellos en 7 días" },
    { value: desk.rewardsGiven, label: desk.rewardsGiven === 1 ? "premio entregado" : "premios entregados" },
  ];
  return (
    <>
      <dl className="grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse justify-end rounded-3xl bg-card p-3.5 shadow-soft">
            <dt className="text-sm leading-tight">{s.label}</dt>
            <dd className="font-serif text-3xl font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>
      {desk.alert ? (
        <section role="alert" className="flex gap-3 rounded-3xl bg-promo p-4 text-clay-ink">
          <AlertIcon className="shrink-0 text-clay-deep" />
          <p>
            <strong>Revisa esto:</strong> la cuenta {desk.alert.staff} puso 10 sellos o más en 10 minutos ({when(desk.alert.at)}).
          </p>
        </section>
      ) : null}
      {desk.movements.length > 0 ? (
        <Card>
          <h2 className="mb-1 font-serif text-xl font-semibold">Movimientos</h2>
          <ShowMoreList
            step={10}
            items={desk.movements.map((m) => ({
              key: m.id,
              node: (
                <div className="border-t border-dashed border-latte pt-2">
                  <p className={`font-extrabold ${m.kind === "undone" ? "text-forest" : ""}`}>{describeMovement(m)}</p>
                  <p className="text-sm text-forest">
                    {when(m.at)} · {m.staff}
                  </p>
                </div>
              ),
            }))}
          />
        </Card>
      ) : null}
    </>
  );
}
