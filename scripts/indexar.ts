// Ejecuta esquema.sql y guarda los documentos en pgvector sin duplicar.
//   npm run indexar              -> indexa corpus/documentos.json
//   npm run indexar -- --nuevo   -> indexa además corpus/documento-nuevo.json
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "../src/config.ts";
import { loadDocuments, RUTA_CORPUS, RUTA_DOCUMENTO_NUEVO } from "../src/corpus.ts";
import { embedMany, textToEmbed } from "../src/embeddings.ts";
import { closePools, getPool } from "../src/search/pg.ts";

if (!config.databaseUrl) throw new Error("Falta DATABASE_URL en el .env");
const pool = getPool(config.databaseUrl);

// 1. Esquema (idempotente: IF NOT EXISTS).
const esquema = readFileSync(fileURLToPath(new URL("../esquema.sql", import.meta.url)), "utf8");
await pool.query(esquema);

// 2. Documentos a indexar.
const documentos = loadDocuments(RUTA_CORPUS);
if (process.argv.includes("--nuevo")) documentos.push(...loadDocuments(RUTA_DOCUMENTO_NUEVO));

// 3. Embeddings (una llamada para todos).
const vectores = await embedMany(documentos.map(textToEmbed));

// 4. Upsert: si el id ya existe se actualiza en lugar de insertar otra fila.
for (const [i, doc] of documentos.entries()) {
  const { id, texto, ...metadatos } = doc;
  await pool.query(
    `INSERT INTO chunks (id, contenido, metadatos, embedding)
     VALUES ($1, $2, $3, $4::vector)
     ON CONFLICT (id) DO UPDATE
       SET contenido = EXCLUDED.contenido,
           metadatos = EXCLUDED.metadatos,
           embedding = EXCLUDED.embedding`,
    [id, texto, metadatos, JSON.stringify(vectores[i])],
  );
}

const { rows } = await pool.query("SELECT count(*)::int AS filas FROM chunks");
console.log(`Indexados ${documentos.length} documentos (dimensión ${vectores[0].length}).`);
console.log(`Filas en la tabla chunks: ${rows[0].filas}`);

await closePools();
