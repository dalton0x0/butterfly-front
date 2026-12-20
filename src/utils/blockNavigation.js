// Navigation d'un bloc dans la barre latérale de l'apprenant.
//
// Fonctions pures : l'état affiché d'un module et d'un contenu, et le sommaire des titres
// d'une page de lecture. Les composants n'ont plus qu'à les afficher.
import {exerciseStatusChip} from '@/utils/exerciseStatus'
import {CONTENT_TYPES} from '@/utils/moduleSequence'

/** Pages où la barre latérale montre la navigation du bloc. */
export const LEARNING_ROUTE_NAMES = Object.freeze(['block-detail', 'module-detail', 'course', 'exercise-detail', 'quiz'])

/**
 * @param {{locked?: boolean, completed?: boolean}} module
 * @returns {'locked' | 'done' | 'open'}
 */
export function moduleState(module) {
    if (module.locked) {
        return 'locked'
    }
    return module.completed ? 'done' : 'open'
}

/**
 * Icône et ton d'un contenu, dans l'ordre : verrou, puis état propre au type.
 * Le ton reprend les variantes des pastilles (success, warning, danger, primary, neutral).
 *
 * @param {{_type: string, locked?: boolean, completed?: boolean, status?: string}} item
 * @returns {{icon: string, tone: string, label: string}}
 */
export function itemState(item) {
    if (item.locked) {
        return {icon: 'lock', tone: 'muted', label: 'Verrouillé'}
    }
    if (item._type === CONTENT_TYPES.EXERCISE) {
        const chip = exerciseStatusChip(item.status)
        return {icon: chip.icon, tone: chip.variant, label: chip.label}
    }
    if (item.completed) {
        return {icon: 'check_circle', tone: 'success', label: item._type === CONTENT_TYPES.QUIZ ? 'Réussi' : 'Terminé'}
    }
    return {icon: 'radio_button_unchecked', tone: 'neutral', label: 'À faire'}
}

/**
 * Compte les contenus terminés d'une séquence de module, pour l'affichage « 2/6 ».
 * @param {Array<{completed?: boolean}>} sequence
 */
export function countDone(sequence) {
    return {done: sequence.filter((item) => item.completed).length, total: sequence.length}
}

/**
 * Sommaire d'une page : les titres, avec une profondeur relative au plus haut niveau
 * présent. Un cours qui commence ses titres en h2 a donc ses h2 en profondeur 0.
 * Les titres vides sont écartés et les niveaux au-delà de deux sous-niveaux ignorés.
 *
 * @param {Array<{level: number, text: string}>} headings dans l'ordre du document
 * @returns {Array<{index: number, text: string, depth: number}>} index : position dans headings
 */
export function buildOutline(headings) {
    const kept = headings
        .map((heading, index) => ({...heading, index, text: heading.text.trim()}))
        .filter((heading) => heading.text)
    if (kept.length === 0) {
        return []
    }
    const top = Math.min(...kept.map((heading) => heading.level))
    return kept
        .filter((heading) => heading.level - top <= 1)
        .map(({index, text, level}) => ({index, text, depth: level - top}))
}
