import "server-only";
import { connection } from "next/server";
import { toLocalMoment, type LocalMoment } from "@/modules/cafes/domain";
import { APP_TIME_ZONE } from "@/shared/lib/config";

/** La hora de esta visita. Pásala sin `await` a un componente de cliente, que la lee con `useNow`. */
export async function serverNow(): Promise<LocalMoment> {
  await connection();
  return toLocalMoment(new Date(), APP_TIME_ZONE);
}
