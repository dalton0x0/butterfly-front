// Compteurs et promotions affichés dans la barre latérale.
//
// L'administration lit son tableau de bord (comptes par rôle, désactivés, corbeille,
// rendus à corriger) et ses promotions actives. Le formateur lit son tableau de bord pour
// le nombre de rendus à corriger. L'apprenant n'a pas de compteur.
//
// Les données se rechargent à la navigation, au plus une fois par minute : assez frais
// pour suivre le travail, sans une requête à chaque clic. Un échec laisse les compteurs
// absents : la navigation reste utilisable sans eux.
import {ref} from 'vue'
import {dashboardService} from '@/services/dashboardService'
import {promotionService} from '@/services/promotionService'
import {MAX_SIDEBAR_PROMOTIONS} from '@/utils/navigation'

const REFRESH_INTERVAL_MS = 60_000

const counts = ref({})
const promotions = ref([])
let lastLoad = 0

/**
 * Transforme le tableau de bord de l'administration en compteurs de navigation.
 * Un champ absent (le gestionnaire ne reçoit pas les administrateurs) reste absent.
 */
export function countsFromAdminDashboard(dashboard) {
    return {
        learners: dashboard?.learners,
        teachers: dashboard?.teachers,
        managers: dashboard?.managers,
        admins: dashboard?.admins,
        disabled: dashboard?.disabledAccounts,
        deleted: dashboard?.deletedAccounts,
        pending: dashboard?.pendingCount
    }
}

async function loadFor(auth) {
    if (auth.hasGlobalScope) {
        const [dashboard, page] = await Promise.all([
            dashboardService.getAdminDashboard(),
            // Pas plus que ce que la barre affiche : les autres restent sur la page complète.
            promotionService.getPromotions({active: true, size: MAX_SIDEBAR_PROMOTIONS, sort: 'name'})
        ])
        counts.value = countsFromAdminDashboard(dashboard)
        promotions.value = page.items
    } else if (auth.isTeacher) {
        const dashboard = await dashboardService.getTeacherDashboard()
        counts.value = {pending: dashboard?.pendingCount}
        promotions.value = []
    } else {
        counts.value = {}
        promotions.value = []
    }
}

export function useNavData() {
    /**
     * Recharge les données si elles datent de plus d'une minute.
     * @param {object} auth le store d'authentification
     * @param {{force?: boolean}} [options] force : recharge sans attendre, par exemple
     * quand un autre compte se connecte dans le même onglet
     */
    async function refresh(auth, {force = false} = {}) {
        const now = Date.now()
        if (!force && now - lastLoad < REFRESH_INTERVAL_MS) {
            return
        }
        lastLoad = now
        try {
            await loadFor(auth)
        } catch {
            // Compteurs indisponibles : la barre s'affiche sans eux.
        }
    }

    return {counts, promotions, refresh}
}
