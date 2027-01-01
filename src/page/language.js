/** Guesses which language a sentence is in, for the voice that reads it. */
export const languageOf = t =>
  /[ãõ]|\b(não|uma|são|os|é)\b/i.test(t) ? 'pt-PT' : /[ñ¿¡]|\b(los|una|el|es)\b/i.test(t) ? 'es-ES' : 'en-US';
