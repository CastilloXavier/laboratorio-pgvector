// El único sitio donde se decide el almacén.
import { config } from "../config.ts";
import type { Search } from "../types.ts";
import { createMemorySearch } from "./memory.ts";
import { createPgSearch } from "./pg.ts";

export async function createSearch(): Promise<Search> {
  if (config.databaseUrl) return createPgSearch(config.databaseUrl);
  return createMemorySearch();
}

export { createMemorySearch } from "./memory.ts";
export { closePools, createPgSearch, createPgSearchSince, getPool } from "./pg.ts";
