/*
  Règles du support PDF d'un cours, vérifiées avant l'envoi. Le serveur refait les mêmes
  contrôles, signature du contenu comprise.
*/

// Taille maximale des pièces jointes du serveur, dont le support de cours partage le stockage.
export const MAX_COURSE_PDF_BYTES = 10 * 1024 * 1024

/**
 * @param {File} file
 * @returns {string} le motif du refus, vide si le fichier convient
 */
export function coursePdfError(file) {
    if (!file) {
        return ''
    }
    if (!/\.pdf$/i.test(file.name)) {
        return 'Le support doit être un fichier PDF.'
    }
    if (file.size > MAX_COURSE_PDF_BYTES) {
        return 'Le PDF dépasse 10 Mo.'
    }
    return ''
}
