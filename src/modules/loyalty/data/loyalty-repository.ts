import type { CounterCustomer, GivenStamp, LoyaltyDesk, MyLoyalty, ProgramInput } from "../domain";

/** Tarjetas de cliente frecuente. Todo pasa por funciones de la base, que revisan quién pregunta. */
export interface LoyaltyRepository {
  /** Tarjetas de quien tiene la sesión. */
  mine(): Promise<MyLoyalty>;
  join(cafeId: string, name: string): Promise<void>;
  /** `null` si la cuenta no atiende en esa cafetería. */
  desk(cafeId: string): Promise<LoyaltyDesk | null>;
  saveProgram(cafeId: string, input: ProgramInput): Promise<void>;
  findCustomer(cafeId: string, code: string): Promise<CounterCustomer>;
  giveStamp(cafeId: string, code: string): Promise<GivenStamp>;
  undoStamp(visitId: string): Promise<void>;
  redeem(cafeId: string, code: string, rewardId: string): Promise<void>;
}
