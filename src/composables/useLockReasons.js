// Raisons des verrous de l'apprenant connecté, chargées à la demande.
//
// L'écran appelle load() seulement s'il affiche un élément verrouillé : sans verrou,
// aucune requête ne part. Un échec n'empêche pas la page de s'afficher : les textes
// retombent alors sur une phrase générique.
import {ref} from 'vue'
import {progressService} from '@/services/progressService'
import {blockLockText, indexLockReasons, moduleOrBlockLockText} from '@/utils/lockReasons'

export function useLockReasons() {
    const reasons = ref(indexLockReasons(null))

    async function load() {
        try {
            reasons.value = indexLockReasons(await progressService.getLockReasons())
        } catch {
            reasons.value = indexLockReasons(null)
        }
    }

    /** Raison du verrou d'un bloc. */
    function blockText(blockId) {
        return blockLockText(reasons.value.blocks.get(blockId))
    }

    /**
     * Raison du verrou d'un module ou celle de son bloc.
     * @param {string} [fallback] texte quand ni le module ni le bloc ne sont en cause
     */
    function moduleText(moduleId, blockId, fallback) {
        return moduleOrBlockLockText(reasons.value, moduleId, blockId, fallback)
    }

    return {load, blockText, moduleText}
}
