import type { Happening, HappeningInput, HappeningKind } from "../domain/schemas";

export interface AdminHappening extends Happening {
  cafeId: string;
  isPublished: boolean;
}

export interface HappeningRepository {
  listByCafe(cafeId: string): Promise<AdminHappening[]>;
  /** Los tipos que se pueden elegir, en su orden. */
  listKinds(): Promise<HappeningKind[]>;
  save(cafeId: string, input: HappeningInput): Promise<{ id: string }>;
  setPublished(id: string, isPublished: boolean): Promise<void>;
  remove(id: string): Promise<void>;
}
