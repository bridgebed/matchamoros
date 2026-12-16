import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export type { Database, Json, Tables, TablesInsert, TablesUpdate, Enums } from "./database.types";

/** Cliente tipado que reciben los repositorios (inversión de dependencias). */
export type AppSupabaseClient = SupabaseClient<Database>;
