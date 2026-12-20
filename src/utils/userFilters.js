// Filtres de la liste des utilisateurs, dans l'adresse de la page.
//
// ?role=USER, ?statut=actifs|desactives, ?vue=corbeille, ?promotion=4 et ?relance=1.
// Avec les filtres dans
// l'adresse, la barre latérale et les cartes du tableau de bord ouvrent la liste déjà
// filtrée, et le bouton Retour ou un rechargement les gardent.
// Un paramètre inconnu est ignoré : l'adresse vient du navigateur, pas du code.
import {ROLES} from '@/utils/roles'

const STATUS_TO_QUERY = {ACTIVE: 'actifs', INACTIVE: 'desactives'}
const QUERY_TO_STATUS = {actifs: 'ACTIVE', desactives: 'INACTIVE'}
const KNOWN_ROLES = new Set(Object.values(ROLES))

/**
 * @param {Record<string, string | string[] | undefined>} query
 * @returns {{role: string, status: string, deleted: boolean, promotionId: number | null, inactive: boolean}}
 * ALL veut dire « aucun filtre »
 */
export function filtersFromQuery(query) {
    const deleted = query.vue === 'corbeille'
    const promotionId = Number(query.promotion)
    return {
        role: KNOWN_ROLES.has(query.role) ? query.role : 'ALL',
        // La corbeille n'a ni statut, ni promotion, ni relance : ce sont des comptes supprimés.
        status: !deleted && QUERY_TO_STATUS[query.statut] ? QUERY_TO_STATUS[query.statut] : 'ALL',
        deleted,
        promotionId: !deleted && Number.isInteger(promotionId) && promotionId > 0 ? promotionId : null,
        inactive: !deleted && query.relance === '1'
    }
}

/**
 * @param {{role: string, status: string, deleted: boolean, promotionId?: number | null, inactive?: boolean}} filters
 * @returns {Record<string, string>} les seuls paramètres utiles, rien pour ALL
 */
export function queryFromFilters({role, status, deleted, promotionId = null, inactive = false}) {
    const query = {}
    if (role !== 'ALL') {
        query.role = role
    }
    if (deleted) {
        query.vue = 'corbeille'
        return query
    }
    if (status !== 'ALL') {
        query.statut = STATUS_TO_QUERY[status]
    }
    if (promotionId) {
        query.promotion = String(promotionId)
    }
    if (inactive) {
        query.relance = '1'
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
