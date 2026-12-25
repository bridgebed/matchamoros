import { describe, expect, it } from "vitest";
import type { LocalMoment } from "@/modules/cafes/domain";
import { addDays, appliesOn, describeCurrent, describeRule, describeWhen, happeningPhase, happeningStatus, scheduleHappenings, whenLabel } from "./schedule";
import { happeningInputSchema, type Happening } from "./schemas";
import { EVENTO, PROMO, TEMPORADA } from "./test-kinds";

// Miércoles 16 dic 2026
const at = (hhmm: string, date = "2026-12-16"): LocalMoment => {
  const [h, m] = hhmm.split(":").map(Number);
  return { date, weekday: new Date(`${date}T00:00:00Z`).getUTCDay() as LocalMoment["weekday"], minutes: h * 60 + m };
};

const base: Happening = {
  id: "x",
  kind: EVENTO,
  title: "Noche de jazz",
  description: null,
  startsOn: "2026-12-16",
  endsOn: "2026-12-16",
  weekdays: [],
  startsAt: "19:00",
  endsAt: "21:00",
  priceMxn: null,
  link: null,
};

describe("fechas", () => {
  it("suma días cruzando meses y años", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("respeta rango y días de la semana", () => {
    const martes = { ...base, startsOn: "2026-12-01", endsOn: null, weekdays: [2] };
    expect(appliesOn(martes, "2026-12-15")).toBe(true);
    expect(appliesOn(martes, "2026-12-16")).toBe(false);
    expect(appliesOn(martes, "2026-11-24")).toBe(false);
  });
});

describe("happeningStatus", () => {
  it("evento de hoy: más tarde, ahora y terminado", () => {
    expect(happeningStatus(base, at("10:00"))).toEqual({ state: "today", date: "2026-12-16" });
    expect(happeningStatus(base, at("19:30"))).toEqual({ state: "now", date: "2026-12-16" });
    expect(happeningStatus(base, at("21:00"))).toBeNull();
  });

  it("promo de los martes: la próxima es el martes siguiente", () => {
    const promo = { ...base, kind: PROMO, endsOn: null, weekdays: [2], startsAt: null, endsAt: null };
    expect(happeningStatus(promo, at("10:00"))).toEqual({ state: "upcoming", date: "2026-12-22" });
    expect(happeningStatus(promo, at("10:00", "2026-12-22"))).toEqual({ state: "now", date: "2026-12-22" });
  });

  it("temporada vigente todo el día y ya vencida", () => {
    const temporada = { ...base, kind: TEMPORADA, startsOn: "2026-11-01", endsOn: "2026-12-31", startsAt: null, endsAt: null };
    expect(happeningStatus(temporada, at("08:00"))?.state).toBe("now");
    expect(happeningStatus(temporada, at("08:00", "2027-01-01"))).toBeNull();
  });
});

describe("scheduleHappenings y describeWhen", () => {
  const list: Happening[] = [
    { ...base, id: "lejos", title: "Feria", startsOn: "2027-03-01", endsOn: "2027-03-01" },
    { ...base, id: "luego", title: "Cata", startsOn: "2026-12-20", endsOn: "2026-12-20", startsAt: "17:00", endsAt: null },
    { ...base, id: "hoy" },
    { ...base, id: "ahora", kind: TEMPORADA, title: "Ponche", startsOn: "2026-12-01", endsOn: "2026-12-31", startsAt: null, endsAt: null },
  ];

  it("ordena ahora, hoy, próximo y deja fuera lo lejano", () => {
    expect(scheduleHappenings(list, at("12:00")).map((s) => s.happening.id)).toEqual(["ahora", "hoy", "luego"]);
  });

  it("describe cuándo en español", () => {
    const now = at("12:00");
    const [ahora, hoy, luego] = scheduleHappenings(list, now);
    expect(describeWhen(ahora.happening, ahora.status, now)).toBe("Ahora · hasta 31 dic");
    expect(describeWhen(hoy.happening, hoy.status, now)).toBe("Hoy · 7:00 p.m. – 9:00 p.m.");
    expect(describeWhen(luego.happening, luego.status, now)).toBe("dom 20 dic · desde 5:00 p.m.");
    const martes = { ...base, startsOn: "2026-12-01", endsOn: "2027-01-31", weekdays: [2, 4], startsAt: null, endsAt: null };
    expect(describeWhen(martes, happeningStatus(martes, now)!, now)).toBe("Mañana · Los martes y jueves · hasta 31 ene");
  });
});

describe("textos del boleto y pestañas", () => {
  const now = at("12:00");
  const recurring: Happening = { ...base, startsOn: "2026-12-01", endsOn: "2026-12-31", weekdays: [1, 2, 3, 4, 5], startsAt: "16:00", endsAt: "18:00" };

  it("resume la regla", () => {
    expect(describeRule(recurring)).toBe("Lun a Vie · 4:00 p.m. – 6:00 p.m. · hasta el 31 dic");
    expect(describeRule({ ...recurring, weekdays: [], startsAt: null, endsAt: null, endsOn: null })).toBe("Todos los días");
    expect(describeRule(base)).toBe("7:00 p.m. – 9:00 p.m.");
    expect(describeRule({ ...base, startsAt: null, endsAt: null })).toBe("Todo el día");
  });

  it("etiqueta cuándo toca", () => {
    expect(whenLabel({ state: "now", date: now.date }, now)).toBe("Ahora");
    expect(whenLabel({ state: "today", date: now.date }, now)).toBe("Hoy");
    expect(whenLabel({ state: "upcoming", date: "2026-12-17" }, now)).toBe("Mañana");
    expect(whenLabel({ state: "upcoming", date: "2026-12-20" }, now)).toBe("dom 20 dic");
  });

  it("una promo entre semana sigue vigente en sábado", () => {
    expect(happeningPhase(recurring, at("12:00", "2026-12-19"))).toBe("current");
    expect(happeningPhase({ ...recurring, startsOn: "2026-12-20" }, now)).toBe("upcoming");
    expect(happeningPhase(recurring, at("12:00", "2027-01-02"))).toBe("past");
  });
});

describe("happeningInputSchema", () => {
  it("limpia vacíos y valida horas y fechas", () => {
    const ok = happeningInputSchema.parse({
      kind: "promo",
      title: " 2x1 en lattes ",
      startsOn: "2026-12-16",
      endsOn: "",
      weekdays: [4, 2, 2],
      startsAt: "",
      endsAt: "",
      priceMxn: "",
      link: "",
    });
    expect(ok).toMatchObject({ title: "2x1 en lattes", endsOn: null, weekdays: [2, 4], startsAt: null, priceMxn: null, link: null });
    const bad = happeningInputSchema.safeParse({ kind: "evento", title: "x", startsOn: "2026-12-16", endsOn: "2026-12-01", startsAt: "20:00", endsAt: "19:00" });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues.map((i) => i.path.join("."))).toEqual(["endsOn", "endsAt"]);
  });
});

describe("describeCurrent", () => {
  it("nombra lo vigente y lo que viene, no lo que ya pasó", () => {
    const past = { ...base, title: "Posada", startsOn: "2026-12-01", endsOn: "2026-12-01" };
    expect(describeCurrent([past, base], at("12:00"))).toBe("1 vigente: Noche de jazz");
    expect(describeCurrent([past], at("12:00"))).toBeNull();
  });
});
