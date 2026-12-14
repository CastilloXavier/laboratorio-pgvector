// El RAG: buscar, montar el contexto y preguntar al modelo.
import { config, openai } from "./config.ts";
import type { Search, SearchResult } from "./types.ts";

const INSTRUCCIONES = `Eres el asistente de atención al cliente de bet4bet.
Responde SOLO con la información del contexto que se te da.
Si el contexto no contiene la respuesta, di "No tengo esa información en la documentación".
Cita entre corchetes el id de los documentos que uses, por ejemplo [doc-05].
Responde en español y de forma breve.`;

/** Convierte los chunks en un bloque de texto con sus metadatos. */
export function buildContext(chunks: SearchResult[]): string {
  return chunks
    .map((c) => `[${c.id}] ${c.titulo} (fuente: ${c.fuente}, fecha: ${c.fecha})\n${c.texto}`)
    .join("\n\n---\n\n");
}

export interface RagAnswer {
  respuesta: string;
  chunks: SearchResult[];
}

/** Recibe search como parámetro: no sabe si busca en memoria o en pgvector. */
export async function answerQuestion(search: Search, pregunta: string, k = 3): Promise<RagAnswer> {
  const chunks = await search(pregunta, k);

  const completion = await openai.chat.completions.create({
    model: config.modelo,
    temperature: 0,
    messages: [
      { role: "system", content: INSTRUCCIONES },
      { role: "user", content: `Contexto:\n\n${buildContext(chunks)}\n\nPregunta: ${pregunta}` },
    ],
  });

  return { respuesta: completion.choices[0].message.content ?? "", chunks };
}
