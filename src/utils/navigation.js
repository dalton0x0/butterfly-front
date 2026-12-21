// Navigation de la barre latérale, par rôle.
//
// Fonction pure : elle reçoit les droits du compte et renvoie les entrées à afficher.
// Une entrée peut avoir des enfants : elle devient alors un groupe qui se déplie.
// Les filtres de la liste des utilisateurs passent dans l'adresse (?role=, ?statut=,
// ?vue=corbeille) : un lien du menu ouvre directement la liste filtrée.
import {ROLES} from '@/utils/roles'

/**
 * @typedef {{label: string, to: string, icon?: string, count?: number, dynamic?: boolean}} NavLink
 * dynamic : lien tiré des données (une promotion), que la palette ne propose qu'à la recherche.
 * @typedef {{label: string, icon: string, to?: string, count?: number, match?: string[], children?: NavLink[]}} NavItem
 * match : autres préfixes d'adresse qui rendent l'entrée active (ses sous-pages).
 * count : nombre affiché à droite du libellé, absent tant qu'il n'est pas connu.
 *
 * @typedef {{learners?: number, teachers?: number, managers?: number, admins?: number,
 *   disabled?: number, deleted?: number, pending?: number}} NavCounts
 * @typedef {{id: number, name: string, userCount?: number}} NavPromotion
 */

const USERS = '/admin/utilisateurs'

// Au-delà, le menu Promotions s'allongerait sans fin : le lien « Toutes les promotions »
// mène à la page complète.
export const MAX_SIDEBAR_PROMOTIONS = 8

function userChildren(isAdmin, counts) {
    return [
        {label: 'Apprenants', to: `${USERS}?role=${ROLES.USER}`, count: counts.learners},
        {label: 'Formateurs', to: `${USERS}?role=${ROLES.TEACHER}`, count: counts.teachers},
        // Un gestionnaire ne voit ni les administrateurs ni les autres gestionnaires.
        ...(isAdmin
            ? [
                {label: 'Gestionnaires', to: `${USERS}?role=${ROLES.MANAGER}`, count: counts.managers},
                {label: 'Administrateurs', to: `${USERS}?role=${ROLES.ADMIN}`, count: counts.admins}
            ]
            : []),
        {label: 'Désactivés', to: `${USERS}?statut=desactives`, count: counts.disabled},
        ...(isAdmin ? [{label: 'Corbeille', to: `${USERS}?vue=corbeille`, count: counts.deleted}] : [])
    ]
}

/**
 * Promotions actives, chacune vers ses utilisateurs, puis la page de gestion complète.
 * @param {NavPromotion[]} promotions
 */
function promotionChildren(promotions) {
    return [
        ...promotions.slice(0, MAX_SIDEBAR_PROMOTIONS).map((promotion) => ({
            label: promotion.name,
            to: `${USERS}?promotion=${promotion.id}`,
            count: promotion.userCount,
            dynamic: true
        })),
        {label: 'Toutes les promotions', to: '/admin/promotions'}
    ]
}

/**
 * Entrées de la barre latérale pour le compte connecté.
 *
 * @param {{isAdmin: boolean, isManager: boolean, isTeacher: boolean, canReview: boolean}} access
 * @param {{counts?: NavCounts, promotions?: NavPromotion[]}} [data] compteurs et promotions
 * actives, quand ils sont chargés
 * @returns {NavItem[]}
 */
export function buildNavigation({isAdmin, isManager, isTeacher, canReview}, {counts = {}, promotions = []} = {}) {
    if (isAdmin || isManager) {
        return [
            {label: 'Tableau de bord', to: '/admin', icon: 'dashboard'},
            // Promotions avant Utilisateurs : un organisme raisonne d'abord par promotion.
            {label: 'Promotions', icon: 'school', children: promotionChildren(promotions)},
            {label: 'Utilisateurs', icon: 'group', children: userChildren(isAdmin, counts)},
            {
                label: 'Contenus', icon: 'category', children: [
                    {label: 'Blocs pédagogiques', to: '/admin/contenus?type=pedagogiques'},
                    {label: 'Blocs informatifs', to: '/admin/contenus?type=informatifs'}
                ],
                // Les pages d'édition des contenus sont communes avec le formateur.
                match: ['/admin/contenus', '/formateur/contenus']
            },
            ...(canReview
                ? [{label: 'Corrections', to: '/formateur/corrections', icon: 'rate_review', count: counts.pending}]
                : []),
            ...(isAdmin ? [{label: 'Badges', to: '/admin/badges', icon: 'military_tech'}] : []),
            {label: 'Réglages', to: '/admin/reglages', icon: 'settings'}
        ]
    }
    if (isTeacher) {
        return [
            {label: 'Tableau de bord', to: '/formateur', icon: 'dashboard'},
            {label: 'Corrections', to: '/formateur/corrections', icon: 'rate_review', count: counts.pending},
            {label: 'Contenus', to: '/formateur/contenus', icon: 'category'},
            {label: 'Apprenants', to: '/formateur/apprenants', icon: 'group'}
        ]
    }
    return [
        {label: 'Tableau de bord', to: '/', icon: 'dashboard'},
        {label: 'Mes blocs', to: '/blocs', icon: 'view_module'},
        {label: 'Mes exercices', to: '/exercices', icon: 'terminal'},
        {label: 'Mes quiz', to: '/quiz', icon: 'quiz'},
        {label: 'Mes badges', to: '/badges', icon: 'military_tech'}
    ]
}

/**
 * Dit si un lien correspond à la page affichée.
 *
 * Un lien avec paramètres (?role=USER) n'est actif que si ces paramètres sont présents.
 * Un lien simple est actif sur sa page et ses sous-pages (/blocs couvre /blocs/3), sauf
 * les tableaux de bord, actifs seulement sur leur propre adresse.
 *
 * @param {string} to l'adresse du lien
 * @param {{path: string, query: Record<string, string>}} route la page affichée
 */
export function isLinkActive(to, route) {
    const [path, search] = to.split('?')
    if (search) {
        if (route.path !== path) {
            return false
        }
        const params = new URLSearchParams(search)
        return [...params.entries()].every(([key, value]) => route.query[key] === value)
    }
    if (['/', '/admin', '/formateur'].includes(path)) {
        return route.path === path
    }
    return route.path === path || route.path.startsWith(`${path}/`)
}
