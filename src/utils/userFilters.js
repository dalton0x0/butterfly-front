// Filtres de la liste des utilisateurs, dans l'adresse de la page.
//
// ?role=USER, ?statut=actifs|desactives et ?vue=corbeille. Avec les filtres dans
// l'adresse, la barre latérale et les cartes du tableau de bord ouvrent la liste déjà
// filtrée, et le bouton Retour ou un rechargement les gardent.
// Un paramètre inconnu est ignoré : l'adresse vient du navigateur, pas du code.
import {ROLES} from '@/utils/roles'

const STATUS_TO_QUERY = {ACTIVE: 'actifs', INACTIVE: 'desactives'}
const QUERY_TO_STATUS = {actifs: 'ACTIVE', desactives: 'INACTIVE'}
const KNOWN_ROLES = new Set(Object.values(ROLES))

/**
 * @param {Record<string, string | string[] | undefined>} query
 * @returns {{role: string, status: string, deleted: boolean}} ALL veut dire « aucun filtre »
 */
export function filtersFromQuery(query) {
    const deleted = query.vue === 'corbeille'
    return {
        role: KNOWN_ROLES.has(query.role) ? query.role : 'ALL',
        // La corbeille n'a pas de filtre de statut.
        status: !deleted && QUERY_TO_STATUS[query.statut] ? QUERY_TO_STATUS[query.statut] : 'ALL',
        deleted
    }
}

/**
 * @param {{role: string, status: string, deleted: boolean}} filters
 * @returns {Record<string, string>} les seuls paramètres utiles, rien pour ALL
 */
export function queryFromFilters({role, status, deleted}) {
    const query = {}
    if (role !== 'ALL') {
        query.role = role
    }
    if (deleted) {
        query.vue = 'corbeille'
    } else if (status !== 'ALL') {
        query.statut = STATUS_TO_QUERY[status]
    }
    return query
}

/**
 * Compare deux jeux de paramètres, sans tenir compte de l'ordre.
 */
export function sameQuery(a, b) {
    const keysA = Object.keys(a).filter((key) => a[key] !== undefined)
    const keysB = Object.keys(b).filter((key) => b[key] !== undefined)
    return keysA.length === keysB.length && keysA.every((key) => a[key] === b[key])
}
