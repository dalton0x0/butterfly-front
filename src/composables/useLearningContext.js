// Où se trouve l'apprenant dans ses contenus : bloc, module et contenu ouverts.
//
// Chaque page d'apprentissage le déclare après son chargement. La barre latérale s'en sert
// pour afficher la navigation du bloc et mettre en avant l'élément ouvert.
// Un cours ne connaît que son module : le bloc est retrouvé par la barre latérale.
// L'état vit au niveau du module, partagé entre les pages et la barre latérale.
import {ref} from 'vue'

const blockId = ref(null)
const moduleId = ref(null)
// Contenu ouvert : {type, id} avec type parmi CONTENT_TYPES, ou null.
const current = ref(null)
// Incrémenté quand une page change la progression (cours terminé, rendu envoyé) :
// la barre latérale recharge alors l'état des contenus.
const version = ref(0)

export function useLearningContext() {
    return {
        blockId,
        moduleId,
        current,
        version,
        /** Page d'un bloc. */
        showBlock(id) {
            blockId.value = id
            moduleId.value = null
            current.value = null
        },
        /** Page d'un module : son bloc est connu par la réponse du module. */
        showModule(module) {
            blockId.value = module.blockId ?? null
            moduleId.value = module.id
            current.value = null
        },
        /**
         * Page d'un contenu. Le bloc reste celui déjà affiché : la barre latérale le
         * retrouve par le module s'il change.
         */
        showContent(type, id, inModuleId) {
            if (moduleId.value !== inModuleId) {
                blockId.value = null
            }
            moduleId.value = inModuleId ?? null
            current.value = {type, id}
        },
        /** Signale un changement de progression à la barre latérale. */
        progressChanged() {
            version.value += 1
        }
    }
}
