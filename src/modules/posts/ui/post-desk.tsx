"use client";

import { useState } from "react";
import type { Photo } from "@/modules/photos";
import { Field, Select } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import type { PostCafe, PostHappening } from "../domain/content";
import { ListStudio } from "./list-studio";
import { PostStudio } from "./post-studio";

export interface DeskCafe extends PostCafe {
  photos: Pick<Photo, "id" | "url">[];
  happenings: PostHappening[];
}

/** Pantalla de posts: de una cafetería (con sus promos) o una lista de varias. */
export function PostDesk({ today, cafes, initialCafeId, initialTopic }: { today: string; cafes: DeskCafe[]; initialCafeId?: string; initialTopic?: string }) {
  const [mode, setMode] = useState<"cafe" | "lista">("cafe");
  const [cafeId, setCafeId] = useState(cafes.some((c) => c.id === initialCafeId) ? initialCafeId : (cafes.find((c) => c.isPublished) ?? cafes[0])?.id);
  const cafe = cafes.find((c) => c.id === cafeId);
  if (!cafe) return <p className="text-forest">Registra una cafetería para crear su primer post.</p>;

  return (
    <>
      <Segmented
        label="Qué quieres publicar"
        value={mode}
        onChange={(v) => v && setMode(v)}
        options={[
          { value: "cafe", label: "Una cafetería" },
          { value: "lista", label: "Una lista" },
        ]}
      />
      {mode === "lista" ? (
        <ListStudio cafes={cafes.filter((c) => c.isPublished)} />
      ) : (
        <>
          <Field label="Cafetería" htmlFor="post-cafe">
            <Select id="post-cafe" value={cafe.id} onChange={(e) => setCafeId(e.target.value)}>
              {cafes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.isPublished ? "" : " (oculta)"}
                </option>
              ))}
            </Select>
          </Field>
          {/* Cada cafetería empieza con sus textos en blanco. */}
          <PostStudio
            key={cafe.id}
            today={today}
            cafe={cafe}
            photos={cafe.photos}
            happenings={cafe.happenings}
            initialTopic={cafe.id === initialCafeId ? initialTopic : undefined}
          />
        </>
      )}
    </>
  );
}
