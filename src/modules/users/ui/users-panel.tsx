"use client";

import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatRelativeDays } from "@/shared/lib/datetime";
import { Button, StatusMessage } from "@/shared/ui/form";
import { Card } from "@/shared/ui/page-shell";
import { useSheet } from "@/shared/ui/sheet";
import { SheetRow } from "@/shared/ui/sheet-row";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { setUserAccess } from "../actions/user-actions";
import { groupUsers, type AppUser } from "../domain/user";

const visits = (n: number) => (n === 1 ? "1 visita" : `${n} visitas`);

/** Solicitudes por aprobar, quién tiene acceso y a quién se le quitó. `today` es la fecha local. */
export function UsersPanel({ users, today }: { users: AppUser[]; today: string }) {
  const { requests, active, blocked } = groupUsers(users);
  return (
    <>
      <section aria-labelledby="solicitudes" className="flex flex-col gap-2">
        <h2 id="solicitudes" className="font-serif text-xl font-semibold">
          Solicitudes
        </h2>
        {requests.length === 0 ? <Card>No hay solicitudes por revisar.</Card> : requests.map((u) => <RequestCard key={u.id} user={u} today={today} />)}
      </section>

      <section aria-labelledby="con-acceso" className="flex flex-col gap-2">
        <h2 id="con-acceso" className="mt-2 font-serif text-xl font-semibold">
          Con acceso ({active.length})
        </h2>
        {active.map((u) => (
          <SheetRow key={u.id} title={u.name} summary={`${u.isAdmin ? "Administrador · " : ""}${visits(u.visitCount)}`}>
            <UserDetail user={u} today={today} />
          </SheetRow>
        ))}
      </section>

      {blocked.length > 0 ? (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-forest">Sin acceso ({blocked.length})</summary>
          <div className="mt-2 flex flex-col gap-2">
            {blocked.map((u) => (
              <SheetRow key={u.id} title={u.name} summary={u.email}>
                <UserDetail user={u} today={today} />
              </SheetRow>
            ))}
          </div>
        </details>
      ) : null}
    </>
  );
}

function Contact({ user }: { user: AppUser }) {
  const linkClass = "flex min-h-11 items-center break-all font-bold text-forest underline";
  return (
    <div className="flex flex-wrap gap-x-4">
      {user.email ? (
        <a href={`mailto:${user.email}`} className={linkClass}>
          {user.email}
        </a>
      ) : null}
      {user.instagram ? (
        <a href={`https://instagram.com/${encodeURIComponent(user.instagram)}`} target="_blank" rel="noreferrer" className={linkClass}>
          @{user.instagram}
        </a>
      ) : null}
    </div>
  );
}

function RequestCard({ user, today }: { user: AppUser; today: string }) {
  const { pending, result, run } = useActionFeedback();
  const notify = useNotify();
  const set = (status: "approved" | "blocked") =>
    run(
      () => setUserAccess(user.id, status),
      () => notify(status === "approved" ? `${user.name} ya puede entrar` : "Solicitud rechazada"),
    );
  return (
    <Card>
      <h3 className="text-base font-extrabold">{user.name}</h3>
      <p className="text-sm text-forest">Lo pidió {formatRelativeDays(user.createdAt, today, APP_TIME_ZONE)}</p>
      <Contact user={user} />
      {user.requestNote ? <p className="whitespace-pre-line rounded-2xl bg-paper p-3 wrap-anywhere">{user.requestNote}</p> : null}
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => set("blocked")}>
          Rechazar
        </Button>
        <Button className="flex-[2]" disabled={pending} onClick={() => set("approved")}>
          Dar acceso
        </Button>
      </div>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </Card>
  );
}

function UserDetail({ user, today }: { user: AppUser; today: string }) {
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();
  const hasAccess = user.status === "approved";
  return (
    <>
      <Contact user={user} />
      <p className="text-forest">
        {visits(user.visitCount)} en su diario ·{" "}
        {user.lastSignInAt ? `entró por última vez ${formatRelativeDays(user.lastSignInAt, today, APP_TIME_ZONE)}` : "aún no entra"}
      </p>
      {user.requestNote ? <p className="whitespace-pre-line rounded-2xl bg-card p-3 wrap-anywhere">{user.requestNote}</p> : null}
      {user.isAdmin ? (
        <p className="text-sm text-forest">Los administradores siempre tienen acceso.</p>
      ) : (
        <>
          <p className="text-sm text-forest">
            {hasAccess
              ? "Si le quitas el acceso ya no podrá ver ni guardar visitas. No se borran: vuelven si se lo devuelves."
              : "Al darle acceso podrá usar su diario; no podrá editar cafeterías."}
          </p>
          <Button
            variant={hasAccess ? "danger" : "primary"}
            disabled={pending}
            onClick={() =>
              run(
                () => setUserAccess(user.id, hasAccess ? "blocked" : "approved"),
                () => sheet?.done(hasAccess ? "Ya no tiene acceso" : `${user.name} ya puede entrar`),
              )
            }
          >
            {hasAccess ? "Quitar acceso" : "Dar acceso"}
          </Button>
        </>
      )}
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </>
  );
}
