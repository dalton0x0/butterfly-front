import {describe, it, expect, vi} from 'vitest'
import {isEmptyPlan, usePrerequisiteCascade} from './usePrerequisiteCascade.js'

const emptyPlan = {prerequisitesToAdd: [], dependentsToRemove: [], affectedUsers: 0}
const planWithPrerequisite = {prerequisitesToAdd: [{id: 1, name: 'Java'}], dependentsToRemove: [], affectedUsers: 1}

describe('isEmptyPlan', () => {
    it('considère un aperçu sans bloc comme vide', () => {
        expect(isEmptyPlan(emptyPlan)).toBe(true)
        expect(isEmptyPlan(null)).toBe(true)
    })

    it("signale un prérequis ou un dépendant", () => {
        expect(isEmptyPlan(planWithPrerequisite)).toBe(false)
        expect(isEmptyPlan({...emptyPlan, dependentsToRemove: [{id: 2, name: 'Spring'}]})).toBe(false)
    })
})

describe('usePrerequisiteCascade', () => {
    it("applique sans cascade ni attente quand l'aperçu est vide", async () => {
        const {pending, run} = usePrerequisiteCascade()
        const apply = vi.fn().mockResolvedValue('ok')

        await expect(run(async () => emptyPlan, apply)).resolves.toBe('ok')

        expect(apply).toHaveBeenCalledWith(false)
        expect(pending.value).toBeNull()
    })

    it("attend la confirmation puis applique avec la cascade", async () => {
        const {pending, run, confirm} = usePrerequisiteCascade()
        const apply = vi.fn().mockResolvedValue('ok')

        await run(async () => planWithPrerequisite, apply)
        expect(apply).not.toHaveBeenCalled()
        expect(pending.value.plan).toEqual(planWithPrerequisite)

        await confirm()
        expect(apply).toHaveBeenCalledWith(true)
        expect(pending.value).toBeNull()
    })

    it("n'envoie rien après une annulation", async () => {
        const {pending, run, cancel} = usePrerequisiteCascade()
        const apply = vi.fn()

        await run(async () => planWithPrerequisite, apply)
        cancel()

        expect(pending.value).toBeNull()
        expect(apply).not.toHaveBeenCalled()
    })

    it("laisse remonter une erreur de l'aperçu sans rien appliquer", async () => {
        const {run} = usePrerequisiteCascade()
        const apply = vi.fn()

        await expect(run(async () => { throw new Error('refus') }, apply)).rejects.toThrow('refus')
        expect(apply).not.toHaveBeenCalled()
    })
})
