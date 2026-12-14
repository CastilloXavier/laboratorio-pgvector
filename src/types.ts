// Tipos compartidos por todo el proyecto.

/** Un documento del corpus, tal como está en los JSON. */
export interface Documento {
  id: string;
  titulo: string;
  fuente: string;
  fecha: string; // AAAA-MM-DD
  texto: string;
}

/** Un resultado de búsqueda: el documento más su similitud coseno (de -1 a 1, más es mejor). */
export interface SearchResult extends Documento {
  similitud: number;
}

/**
 * El contrato de búsqueda. Lo cumplen el buscador en memoria y el de pgvector,
 * así que el RAG no sabe (ni le importa) en qué almacén se busca.
 */
export type Search = (pregunta: string, k: number) => Promise<SearchResult[]>;
