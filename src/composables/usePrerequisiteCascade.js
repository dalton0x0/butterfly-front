// Assignation de blocs avec contrôle des prérequis.
//
// Le backend refuse une assignation qui laisserait un bloc inatteignable : un bloc ajouté
// sans son prérequis, ou un bloc gardé alors que son prérequis est retiré. Ce composable
// demande d'abord l'aperçu. S'il est vide, l'opération part tout de suite. Sinon, l'aperçu
// est gardé dans `pending` pour que l'écran demande confirmation, puis l'opération part
// avec cascade=true.
import {ref} from 'vue'

/**
 * @typedef {{id: number, name: string}} BlockRef
 * @typedef {{prerequisitesToAdd: BlockRef[], dependentsToRemove: BlockRef[], affectedUsers: number}} AssignmentPlan
 */

/**
 * @param {AssignmentPlan | null | undefined} plan
 * @returns {boolean} true si l'opération passe telle quelle
 */
export function isEmptyPlan(plan) {
    return !plan || (plan.prerequisitesToAdd.length === 0 && plan.dependentsToRemove.length === 0)
}

export function usePrerequisiteCascade() {
    /** @type {import('vue').Ref<{plan: AssignmentPlan, apply: (cascade: boolean) => Promise<unknown>} | null>} */
    const pending = ref(null)

    /**
     * Lance l'opération, après confirmation si l'aperçu n'est pas vide.
     * Une erreur de l'aperçu remonte à l'appelant, comme celle de l'opération.
     *
     * @param {() => Promise<AssignmentPlan>} preview calcule l'aperçu
     * @param {(cascade: boolean) => Promise<unknown>} apply lance l'opération
     */
    async function run(preview, apply) {
        const plan = await preview()
        if (isEmptyPlan(plan)) {
            return apply(false)
        }
        pending.value = {plan, apply}
    }

    /** Applique l'opération en attente avec la cascade. */
    function confirm() {
        const current = pending.value
        pending.value = null
        return current?.apply(true)
    }

    /** Abandonne l'opération en attente : rien n'est envoyé. */
    function cancel() {
        pending.value = null
    }

    return {pending, run, confirm, cancel}
}
