// Buscador en memoria: guarda los vectores en un array y compara uno a uno.
import { loadDocuments } from "../corpus.ts";
import { cosineSimilarity, embed, embedMany, textToEmbed } from "../embeddings.ts";
import type { Documento, Search } from "../types.ts";

export async function createMemorySearch(documentos: Documento[] = loadDocuments()): Promise<Search> {
  // Se calculan los embeddings del corpus una sola vez, al crear el buscador.
  const vectores = await embedMany(documentos.map(textToEmbed));

  return async (pregunta, k) => {
    const vectorPregunta = await embed(pregunta);
    return documentos
      .map((doc, i) => ({ ...doc, similitud: cosineSimilarity(vectorPregunta, vectores[i]) }))
      .sort((a, b) => b.similitud - a.similitud)
      .slice(0, k);
  };
}
