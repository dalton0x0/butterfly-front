/*
  Outils de texte partagés.
*/

/**
 * @param {string} text
 * @returns {string} le texte en minuscules, sans accents ni espaces autour
 */
export function normalize(text) {
    return (text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}
