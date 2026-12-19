import {describe, it, expect} from 'vitest'
import {
    blockLockText,
    EXERCISE_LOCK_TEXT,
    GENERIC_LOCK_TEXT,
    indexLockReasons,
    joinNames,
    moduleLockText,
    moduleOrBlockLockText
} from './lockReasons.js'

const java = {id: 1, name: 'Java', completedModules: 3, totalModules: 5}
const sql = {id: 2, name: 'SQL', completedModules: 0, totalModules: 4}

describe('joinNames', () => {
    it('joint un, deux ou trois noms à la française', () => {
        expect(joinNames(['A'])).toBe('A')
        expect(joinNames(['A', 'B'])).toBe('A et B')
        expect(joinNames(['A', 'B', 'C'])).toBe('A, B et C')
    })
})

describe('blockLockText', () => {
    it("cite un bloc par son nom", () => {
        expect(blockLockText([java])).toBe("Terminez d'abord le bloc Java.")
    })

    it('passe au pluriel pour plusieurs blocs', () => {
        expect(blockLockText([java, sql]))
            .toBe("Terminez d'abord les blocs Java et SQL.")
    })

    it('garde un texte générique sans raison connue', () => {
        expect(blockLockText(undefined)).toBe(GENERIC_LOCK_TEXT)
    })
})

describe('moduleLockText', () => {
    it('cite les modules manquants', () => {
        expect(moduleLockText([{id: 4, name: 'Introduction'}])).toBe("Terminez d'abord le module Introduction.")
        expect(moduleLockText([{id: 4, name: 'A'}, {id: 5, name: 'B'}])).toBe("Terminez d'abord les modules A et B.")
    })
})

describe('moduleOrBlockLockText', () => {
    const reasons = indexLockReasons({
        blocks: [{blockId: 9, missingBlocks: [java]}],
        modules: [{moduleId: 30, missingModules: [{id: 29, name: 'Bases'}]}]
    })

    it("préfère la raison propre au module", () => {
        expect(moduleOrBlockLockText(reasons, 30, 9)).toBe("Terminez d'abord le module Bases.")
    })

    it('reprend la raison du bloc pour un module bloqué par son bloc', () => {
        expect(moduleOrBlockLockText(reasons, 31, 9))
            .toBe("Ce bloc est verrouillé. Terminez d'abord le bloc Java.")
    })

    it('garde un texte générique sans aucune raison', () => {
        expect(moduleOrBlockLockText(indexLockReasons(null), 31, 9)).toBe(GENERIC_LOCK_TEXT)
    })

    it("utilise le texte fourni quand le verrou vient de l'intérieur du module", () => {
        expect(moduleOrBlockLockText(indexLockReasons(null), 31, 9, EXERCISE_LOCK_TEXT)).toBe(EXERCISE_LOCK_TEXT)
    })
})
