/*
  Pages proposées par la palette de commandes (Ctrl+K).

  Les pages viennent du menu de la barre latérale du rôle : la palette ne propose jamais
  une page que le menu cache. Les liens tirés des données (une promotion) n'apparaissent
  qu'à la recherche : sans saisie, ils allongeraient la liste. Le filtre ignore la casse et les accents : « reglages »
  trouve « Réglages ».
*/

// Pages hors barre latérale, ouvertes depuis le menu du compte.
const ACCOUNT_PAGES = [
    {label: 'Mon profil', to: '/profil', icon: 'person'}
]

// Au-delà, la liste des pages pousserait les résultats du serveur hors de l'écran.
export const MAX_FILTERED_PAGES = 6

/**
 * @param {string} text
 * @returns {string} le texte en minuscules, sans accents
 */
export function normalize(text) {
    return (text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/**
 * Aplatit les entrées du menu en pages. Un lien d'un groupe garde le nom du groupe en
 * contexte : « Apprenants » se lit « Utilisateurs ».
 *
 * @param {Array<{label: string, to?: string, icon?: string, children?: Array<{label: string, to: string}>}>} navItems
 * @returns {Array<{type: 'PAGE', id: string, title: string, context: string, to: string, icon: string, searchOnly: boolean}>}
 */
export function paletteSections(navItems) {
    const pages = []
    for (const item of [...navItems, ...ACCOUNT_PAGES]) {
        if (item.children) {
            item.children.forEach((child) =>
                pages.push(page(child.label, item.label, child.to, item.icon, Boolean(child.dynamic))))
        } else if (item.to) {
            pages.push(page(item.label, '', item.to, item.icon))
        }
    }
    return pages
}

function page(title, context, to, icon, searchOnly = false) {
    return {type: 'PAGE', id: to, title, context, to, icon, searchOnly}
}

/**
 * Pages dont le titre ou le contexte contient chaque mot saisi. Sans saisie, les pages
 * sont proposées dans l'ordre du menu, sauf celles réservées à la recherche.
 *
 * @param {ReturnType<typeof paletteSections>} pages
 * @param {string} term
 */
export function filterPages(pages, term) {
    const words = normalize(term).split(/\s+/).filter(Boolean)
    if (words.length === 0) {
        return pages.filter((candidate) => !candidate.searchOnly)
    }
    return pages
        .filter((candidate) => {
            const haystack = normalize(`${candidate.title} ${candidate.context}`)
            return words.every((word) => haystack.includes(word))
        })
        .slice(0, MAX_FILTERED_PAGES)
}

/**
 * Libellé du raccourci selon le système : ⌘K sur Mac, Ctrl K ailleurs.
 * @param {string} [platform] navigator.userAgent, injectable pour les tests
 */
export function shortcutLabel(platform = globalThis.navigator?.userAgent ?? '') {
    return /Mac|iPhone|iPad/.test(platform) ? '⌘K' : 'Ctrl K'
}

/**
 * @param {KeyboardEvent} event
 * @returns {boolean} vrai pour Ctrl+K ou ⌘K
 */
export function isPaletteShortcut(event) {
    return Boolean(event.ctrlKey || event.metaKey) && !event.altKey && event.key?.toLowerCase() === 'k'
}
