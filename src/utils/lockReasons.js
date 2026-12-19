// Textes des verrous affichés à l'apprenant.
//
// Les raisons viennent de GET /users/me/lock-reasons. Chaque fonction renvoie une phrase
// complète, prête à afficher sous l'élément verrouillé. Sans raison connue, un texte
// générique reste plus utile qu'un simple « Verrouillé ».

/** Texte de secours quand la raison précise n'est pas connue. */
export const GENERIC_LOCK_TEXT = "Terminez d'abord les prérequis."

/** Exercice verrouillé dans un module ouvert : un cours placé avant lui reste à terminer. */
export const EXERCISE_LOCK_TEXT = "Terminez d'abord les cours qui le précèdent."

/** Quiz verrouillé dans un module ouvert : un cours du module reste à terminer. */
export const QUIZ_LOCK_TEXT = "Terminez d'abord tous les cours du module."

/**
 * Joint des noms à la française : « A », « A et B », « A, B et C ».
 * @param {string[]} names
 */
export function joinNames(names) {
    if (names.length <= 1) {
        return names.join('')
    }
    return `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`
}

/**
 * Range la réponse de l'API par identifiant, pour une lecture directe.
 * @param {{blocks?: {blockId: number, missingBlocks: object[]}[], modules?: {moduleId: number, missingModules: object[]}[]} | null} response
 * @returns {{blocks: Map<number, object[]>, modules: Map<number, object[]>}}
 */
export function indexLockReasons(response) {
    return {
        blocks: new Map((response?.blocks ?? []).map((lock) => [lock.blockId, lock.missingBlocks])),
        modules: new Map((response?.modules ?? []).map((lock) => [lock.moduleId, lock.missingModules]))
    }
}

/**
 * « Terminez d'abord le bloc Java. »
 * @param {{name: string}[] | undefined} missingBlocks
 */
export function blockLockText(missingBlocks) {
    if (!missingBlocks?.length) {
        return GENERIC_LOCK_TEXT
    }
    const noun = missingBlocks.length > 1 ? 'les blocs' : 'le bloc'
    return `Terminez d'abord ${noun} ${joinNames(missingBlocks.map((b) => b.name))}.`
}

/**
 * « Terminez d'abord le module Introduction. »
 * @param {{name: string}[] | undefined} missingModules
 */
export function moduleLockText(missingModules) {
    if (!missingModules?.length) {
        return GENERIC_LOCK_TEXT
    }
    const noun = missingModules.length > 1 ? 'les modules' : 'le module'
    return `Terminez d'abord ${noun} ${joinNames(missingModules.map((m) => m.name))}.`
}

/**
 * Raison du verrou d'un module : ses propres prérequis d'abord, sinon ceux de son bloc.
 * Un module peut être verrouillé seulement parce que son bloc l'est.
 *
 * Sans raison de module ni de bloc, le verrou vient de l'intérieur du module (ordre des
 * cours) : l'appelant fournit alors le texte qui convient.
 *
 * @param {ReturnType<typeof indexLockReasons>} reasons
 * @param {number} moduleId
 * @param {number | undefined} blockId
 * @param {string} fallback texte sans raison de module ni de bloc
 */
export function moduleOrBlockLockText(reasons, moduleId, blockId, fallback = GENERIC_LOCK_TEXT) {
    const missingModules = reasons.modules.get(moduleId)
    if (missingModules?.length) {
        return moduleLockText(missingModules)
    }
    const missingBlocks = blockId == null ? undefined : reasons.blocks.get(blockId)
    if (missingBlocks?.length) {
        return `Ce bloc est verrouillé. ${blockLockText(missingBlocks)}`
    }
    return fallback
}
