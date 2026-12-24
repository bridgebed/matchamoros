import { toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import {
  counterCustomerSchema,
  deskSchema,
  givenStampSchema,
  myLoyaltySchema,
  type CounterCustomer,
  type GivenStamp,
  type LoyaltyDesk,
  type MyLoyalty,
  type ProgramInput,
} from "../domain";
import type { LoyaltyRepository } from "./loyalty-repository";

export class SupabaseLoyaltyRepository implements LoyaltyRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async mine(): Promise<MyLoyalty> {
    const { data, error } = await this.db.rpc("my_loyalty");
    if (error) throw toRepositoryError(error, "No se pudieron cargar tus tarjetas");
    return myLoyaltySchema.parse(data);
  }

  async join(cafeId: string, name: string): Promise<void> {
    const { error } = await this.db.rpc("join_loyalty", { p_cafe_id: cafeId, p_name: name });
    if (error) throw toRepositoryError(error, "No se pudo crear tu tarjeta");
  }

  async desk(cafeId: string): Promise<LoyaltyDesk | null> {
    const { data, error } = await this.db.rpc("loyalty_desk", { p_cafe_id: cafeId });
    if (error) throw toRepositoryError(error, "No se pudo cargar la tarjeta");
    return deskSchema.nullable().parse(data);
  }

  async saveProgram(cafeId: string, input: ProgramInput): Promise<void> {
    const { error } = await this.db.rpc("save_loyalty_program", {
      p_cafe_id: cafeId,
      p_program: {
        is_active: input.isActive,
        color: input.color,
        stamp: input.stamp,
        tagline: input.tagline,
        goal: input.goal,
        reward: input.reward,
        mid_at: input.midAt,
        mid_reward: input.midReward,
        min_purchase: input.minPurchase,
        daily_max: input.dailyMax,
        reward_days: input.rewardDays,
        double_weekday: input.doubleWeekday,
      },
    });
    if (error) throw toRepositoryError(error, "No se pudo guardar la tarjeta");
  }

  async findCustomer(cafeId: string, code: string): Promise<CounterCustomer> {
    const { data, error } = await this.db.rpc("loyalty_customer", { p_cafe_id: cafeId, p_code: code });
    if (error) throw toRepositoryError(error, "No se encontró al cliente");
    return counterCustomerSchema.parse(data);
  }

  async giveStamp(cafeId: string, code: string): Promise<GivenStamp> {
    const { data, error } = await this.db.rpc("give_loyalty_stamp", { p_cafe_id: cafeId, p_code: code });
    if (error) throw toRepositoryError(error, "No se pudo poner el sello");
    return givenStampSchema.parse(data);
  }

  async undoStamp(visitId: string): Promise<void> {
    const { error } = await this.db.rpc("undo_loyalty_stamp", { p_visit_id: visitId });
    if (error) throw toRepositoryError(error, "No se pudo deshacer");
  }

  async redeem(cafeId: string, code: string, rewardId: string): Promise<void> {
    const { error } = await this.db.rpc("redeem_loyalty_reward", { p_cafe_id: cafeId, p_code: code, p_reward_id: rewardId });
    if (error) throw toRepositoryError(error, "No se pudo entregar el premio");
  }
}
