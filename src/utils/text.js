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

/**
 * Texte réduit à des lettres sans accents, des chiffres et des tirets, pour un nom de
 * fichier : « Les bases de Java » donne « les-bases-de-java ».
 *
 * @param {string} text
 * @param {number} [maxLength] longueur maximale
 * @returns {string}
 */
export function slugify(text, maxLength = 40) {
    const slug = normalize(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return slug.slice(0, maxLength).replace(/-$/, '') || 'sans-titre'
}
