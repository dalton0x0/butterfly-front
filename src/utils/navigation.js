// Navigation de la barre latérale, par rôle.
//
// Fonction pure : elle reçoit les droits du compte et renvoie les entrées à afficher.
// Une entrée peut avoir des enfants : elle devient alors un groupe qui se déplie.
// Les filtres de la liste des utilisateurs passent dans l'adresse (?role=, ?statut=,
// ?vue=corbeille) : un lien du menu ouvre directement la liste filtrée.
import {ROLES} from '@/utils/roles'

/**
 * @typedef {{label: string, to: string, icon?: string}} NavLink
 * @typedef {{label: string, icon: string, to?: string, match?: string[], children?: NavLink[]}} NavItem
 * match : autres préfixes d'adresse qui rendent l'entrée active (ses sous-pages).
 */

const USERS = '/admin/utilisateurs'

function userChildren(isAdmin) {
    return [
        {label: 'Apprenants', to: `${USERS}?role=${ROLES.USER}`},
        {label: 'Formateurs', to: `${USERS}?role=${ROLES.TEACHER}`},
        // Un gestionnaire ne voit ni les administrateurs ni les autres gestionnaires.
        ...(isAdmin
            ? [
                {label: 'Gestionnaires', to: `${USERS}?role=${ROLES.MANAGER}`},
                {label: 'Administrateurs', to: `${USERS}?role=${ROLES.ADMIN}`}
            ]
            : []),
        {label: 'Désactivés', to: `${USERS}?statut=desactives`},
        ...(isAdmin ? [{label: 'Corbeille', to: `${USERS}?vue=corbeille`}] : [])
    ]
}

/**
 * Entrées de la barre latérale pour le compte connecté.
 *
 * @param {{isAdmin: boolean, isManager: boolean, isTeacher: boolean, canReview: boolean}} access
 * @returns {NavItem[]}
 */
export function buildNavigation({isAdmin, isManager, isTeacher, canReview}) {
    if (isAdmin || isManager) {
        return [
            {label: 'Tableau de bord', to: '/admin', icon: 'dashboard'},
            {label: 'Utilisateurs', icon: 'group', children: userChildren(isAdmin)},
            {label: 'Promotions', to: '/admin/promotions', icon: 'school'},
            // Les pages d'édition des contenus sont communes avec le formateur.
            {label: 'Contenus', to: '/admin/contenus', icon: 'category', match: ['/formateur/contenus']},
            ...(canReview ? [{label: 'Corrections', to: '/formateur/corrections', icon: 'rate_review'}] : []),
            ...(isAdmin ? [{label: 'Badges', to: '/admin/badges', icon: 'military_tech'}] : [])
        ]
    }
    if (isTeacher) {
        return [
            {label: 'Tableau de bord', to: '/formateur', icon: 'dashboard'},
            {label: 'Corrections', to: '/formateur/corrections', icon: 'rate_review'},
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
