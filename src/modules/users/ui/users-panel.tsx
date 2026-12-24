"use client";

import { useState } from "react";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatRelativeDays } from "@/shared/lib/datetime";
import { Button, StatusMessage } from "@/shared/ui/form";
import { Card } from "@/shared/ui/page-shell";
import { useSheet } from "@/shared/ui/sheet";
import { SheetRow } from "@/shared/ui/sheet-row";
import { useNotify } from "@/shared/ui/toast";
import { ShowMoreList } from "@/shared/ui/show-more-list";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { deleteRequests, setUserAccess } from "../actions/user-actions";
import { groupUsers, MAX_REQUESTS, type AppUser, type CafeAssignment } from "../domain/user";
import { ManagedCafesEditor, type CafeOption } from "./managed-cafes-editor";

const visits = (n: number) => (n === 1 ? "1 visita" : `${n} visitas`);

/** Solicitudes por aprobar, quién tiene acceso y a quién se le quitó. `today` es la fecha local. */
export function UsersPanel({
  users,
  assignments,
  cafes,
  today,
}: {
  users: AppUser[];
  assignments: CafeAssignment[];
  /** Todas las cafeterías, para asignarlas. */
  cafes: CafeOption[];
  today: string;
}) {
  const managedBy = (u: AppUser) => assignments.filter((a) => a.userId === u.id);
  const activeSummary = (u: AppUser) => {
    const managed = managedBy(u).map((a) => a.cafeName);
    return [u.isAdmin ? "Administrador" : null, managed.length ? `Administra ${managed.join(", ")}` : null, visits(u.visitCount)]
      .filter(Boolean)
      .join(" · ");
  };
  const { requests, active, blocked } = groupUsers(users);
  return (
    <>
      <section aria-labelledby="solicitudes" className="flex flex-col gap-2">
        <h2 id="solicitudes" className="font-serif text-xl font-semibold">
          Solicitudes
        </h2>
        {requests.length >= MAX_REQUESTS ? (
          <p className="text-sm text-clay-ink">Llegaste al tope de {MAX_REQUESTS}: no entran más hasta que revises o borres algunas.</p>
        ) : null}
        {requests.length === 0 ? (
          <Card>No hay solicitudes por revisar.</Card>
        ) : (
          <ShowMoreList step={10} items={requests.map((u) => ({ key: u.id, node: <RequestCard user={u} today={today} /> }))} />
        )}
        {requests.length > 1 ? <DeleteAllRequests ids={requests.map((u) => u.id)} /> : null}
      </section>

      <section aria-labelledby="con-acceso" className="flex flex-col gap-2">
        <h2 id="con-acceso" className="mt-2 font-serif text-xl font-semibold">
          Con acceso ({active.length})
        </h2>
        <ShowMoreList
          items={active.map((u) => ({
            key: u.id,
            node: (
              <SheetRow title={u.name} summary={activeSummary(u)}>
                <UserDetail user={u} today={today} />
                {u.isAdmin ? null : <ManagedCafesEditor user={u} managed={managedBy(u)} cafes={cafes} />}
              </SheetRow>
            ),
          }))}
        />
      </section>

      {blocked.length > 0 ? (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-forest">Sin acceso ({blocked.length})</summary>
          <div className="mt-2 flex flex-col gap-2">
            <ShowMoreList
              items={blocked.map((u) => ({
                key: u.id,
                node: (
                  <SheetRow title={u.name} summary={u.email}>
                    <UserDetail user={u} today={today} />
                  </SheetRow>
                ),
              }))}
            />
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
  const { pending, result, run } = useActionFeedback<unknown>();
  const notify = useNotify();
  return (
    <Card>
      <h3 className="text-base font-extrabold">{user.name}</h3>
      <p className="text-sm text-forest">Lo pidió {formatRelativeDays(user.createdAt, today, APP_TIME_ZONE)}</p>
      <Contact user={user} />
      {user.requestNote ? <p className="whitespace-pre-line rounded-2xl bg-paper p-3 wrap-anywhere">{user.requestNote}</p> : null}
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => run(() => deleteRequests([user.id]), () => notify("Solicitud borrada"))}>
          Borrar
        </Button>
        <Button className="flex-[2]" disabled={pending} onClick={() => run(() => setUserAccess(user.id, "approved"), () => notify(`${user.name} ya puede entrar`))}>
          Dar acceso
        </Button>
      </div>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </Card>
  );
}

/** Limpia de una vez lo que quedó: primero se aprueban las buenas. Solo borra las que están en pantalla. */
function DeleteAllRequests({ ids }: { ids: string[] }) {
  const [confirming, setConfirming] = useState(false);
  const { pending, result, run } = useActionFeedback<{ deleted: number }>();
  const notify = useNotify();
  if (!confirming) {
    return (
      <Button variant="ghost" className="self-start" onClick={() => setConfirming(true)}>
        Borrar todas las solicitudes
      </Button>
    );
  }
  return (
    <Card>
      <p>Se borran las {ids.length} solicitudes sin revisar. Quien sí quiera entrar tendrá que pedirlo otra vez.</p>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => setConfirming(false)}>
          Cancelar
        </Button>
        <Button
          variant="danger"
          className="flex-1"
          disabled={pending}
          onClick={() =>
            run(
              () => deleteRequests(ids),
              ({ deleted }) => {
                setConfirming(false);
                notify(deleted === 1 ? "1 solicitud borrada" : `${deleted} solicitudes borradas`);
              },
            )
          }
        >
          Sí, borrarlas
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
              ? "Si le quitas el acceso ya no podrá usar su diario ni editar cafeterías. No se borra nada: todo vuelve si se lo devuelves."
              : "Al darle acceso podrá usar su diario y editar las cafeterías que le hayas asignado."}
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
