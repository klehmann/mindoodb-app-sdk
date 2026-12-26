/** Vectors (embeddings) as document fields, for the `near` clause of a query. */

/**
 * A vector as a document field stores it: 32-bit floating point numbers,
 * lowest byte first. Much smaller in the document than a list of numbers.
 */
export function encodeMindooDBVector(vector: ArrayLike<number>): Uint8Array {
  const bytes = new Uint8Array(vector.length * 4);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < vector.length; i++) view.setFloat32(i * 4, vector[i], true);
  return bytes;
}

/** The numbers of a vector written with {@link encodeMindooDBVector}. */
export function decodeMindooDBVector(bytes: Uint8Array): Float32Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Float32Array.from({ length: bytes.byteLength >> 2 }, (_, i) => view.getFloat32(i * 4, true));
}
