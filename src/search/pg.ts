// Buscador en pgvector: Postgres calcula la distancia y ordena.
import pg from "pg";
import { embed } from "../embeddings.ts";
import type { Search, SearchResult } from "../types.ts";

export interface PgSearchOptions {
  /** Si se indica (AAAA-MM-DD), solo se buscan documentos con fecha >= minDate. */
  minDate?: string;
}

// Un pool por URL, compartido por todos los buscadores que la usen.
const pools = new Map<string, pg.Pool>();
export function getPool(databaseUrl: string): pg.Pool {
  if (!pools.has(databaseUrl)) pools.set(databaseUrl, new pg.Pool({ connectionString: databaseUrl }));
  return pools.get(databaseUrl)!;
}
export async function closePools(): Promise<void> {
  await Promise.all([...pools.values()].map((p) => p.end()));
  pools.clear();
}

/**
 * Cumple el mismo contrato que createMemorySearch.
 * <=> es la distancia coseno (0 = idénticos, 2 = opuestos), así que similitud = 1 - distancia.
 */
export function createPgSearch(databaseUrl: string, options: PgSearchOptions = {}): Search {
  const pool = getPool(databaseUrl);

  return async (pregunta, k) => {
    // El vector viaja como texto ("[0.1,0.2,...]") y Postgres lo convierte con ::vector.
    const vector = JSON.stringify(await embed(pregunta));

    const parametros: unknown[] = [vector, k];
    let filtro = "";
    if (options.minDate) {
      parametros.push(options.minDate);
      // Las fechas AAAA-MM-DD se pueden comparar como texto, pero el cast a date es más seguro.
      filtro = "WHERE (metadatos->>'fecha')::date >= $3::date";
    }

    const { rows } = await pool.query(
      `SELECT id,
              contenido,
              metadatos,
              1 - (embedding <=> $1::vector) AS similitud
         FROM chunks
         ${filtro}
        ORDER BY embedding <=> $1::vector
        LIMIT $2`,
      parametros,
    );

    // Se traduce la fila de Postgres al contrato: ningún campo menciona el almacén.
    return rows.map(
      (r): SearchResult => ({
        id: r.id,
        titulo: r.metadatos.titulo,
        fuente: r.metadatos.fuente,
        fecha: r.metadatos.fecha,
        texto: r.contenido,
        similitud: Number(r.similitud),
      }),
    );
  };
}

/** La variante con filtro por metadatos: solo documentos desde una fecha mínima. */
export function createPgSearchSince(databaseUrl: string, minDate: string): Search {
  return createPgSearch(databaseUrl, { minDate });
}
