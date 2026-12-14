// Embeddings: convertir texto en vectores, y la similitud coseno calculada a mano.
import { config, openai } from "./config.ts";
import type { Documento } from "./types.ts";

/** Pide los embeddings de varios textos en una sola llamada. */
export async function embedMany(textos: string[]): Promise<number[][]> {
  const respuesta = await openai.embeddings.create({
    model: config.modeloEmbedding,
    input: textos,
    encoding_format: "float", // con el formato por defecto el servicio del curso devuelve vectores inservibles
  });
  // La API puede devolverlos desordenados: los colocamos por su índice.
  return respuesta.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

export async function embed(texto: string): Promise<number[]> {
  const [vector] = await embedMany([texto]);
  return vector;
}

/**
 * Texto que se convierte en vector para cada documento. Incluye el título porque
 * aporta contexto. Lo usan los dos almacenes, así que sus vectores son idénticos.
 */
export function textToEmbed(doc: Documento): string {
  return `${doc.titulo}\n\n${doc.texto}`;
}

/** Similitud coseno: producto escalar dividido entre el producto de las normas. */
export function cosineSimilarity(a: number[], b: number[]): number {
  let punto = 0;
  let normaA = 0;
  let normaB = 0;
  for (let i = 0; i < a.length; i++) {
    punto += a[i] * b[i];
    normaA += a[i] * a[i];
    normaB += b[i] * b[i];
  }
  return punto / (Math.sqrt(normaA) * Math.sqrt(normaB));
}
