// Comprobación 3: el antes y el después de añadir el documento nuevo.
// Para que se pueda repetir, primero borra doc-14 si ya estaba; después pregunta,
// lo inserta con el mismo upsert que indexar y vuelve a preguntar.
import { config } from "../src/config.ts";
import { loadDocuments, RUTA_DOCUMENTO_NUEVO } from "../src/corpus.ts";
import { embed, textToEmbed } from "../src/embeddings.ts";
import { header, printRanking } from "../src/format.ts";
import { answerQuestion } from "../src/rag.ts";
import { closePools, createPgSearch, getPool } from "../src/search/pg.ts";

if (!config.databaseUrl) throw new Error("Falta DATABASE_URL en el .env");
const pool = getPool(config.databaseUrl);
const search = createPgSearch(config.databaseUrl);
const [doc] = loadDocuments(RUTA_DOCUMENTO_NUEVO);
const pregunta = process.argv[2] ?? "¿Qué gano si invito a un amigo a registrarse?";

async function preguntar(etiqueta: string) {
  const { rows } = await pool.query("SELECT count(*)::int AS n FROM chunks");
  header(`${etiqueta} (filas: ${rows[0].n})`);
  const { respuesta, chunks } = await answerQuestion(search, pregunta, 3);
  console.log(`Pregunta: ${pregunta}`);
  printRanking("Chunks recuperados:", chunks);
  console.log(`\nRespuesta:\n${respuesta}`);
}

await pool.query("DELETE FROM chunks WHERE id = $1", [doc.id]);
await preguntar(`ANTES de añadir ${doc.id}`);

const { id, texto, ...metadatos } = doc;
await pool.query(
  `INSERT INTO chunks (id, contenido, metadatos, embedding)
   VALUES ($1, $2, $3, $4::vector)
   ON CONFLICT (id) DO UPDATE
     SET contenido = EXCLUDED.contenido, metadatos = EXCLUDED.metadatos, embedding = EXCLUDED.embedding`,
  [id, texto, metadatos, JSON.stringify(await embed(textToEmbed(doc)))],
);
await preguntar(`DESPUÉS de añadir ${doc.id}`);

await closePools();
