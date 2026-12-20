import {describe, expect, it} from 'vitest'
import {NEXT_STEP_STATUS, nextStepCard, pendingText} from './nextStep'

describe('pendingText', () => {
    it('ne dit rien sans correction', () => {
        expect(pendingText(0)).toBe('')
        expect(pendingText(undefined)).toBe('')
    })

    it('accorde au singulier et au pluriel', () => {
        expect(pendingText(1)).toBe('1 exercice rendu attend sa correction.')
        expect(pendingText(3)).toBe('3 exercices rendus attendent leur correction.')
    })
})

describe('nextStepCard', () => {
    it('ne montre rien sans étape', () => {
        expect(nextStepCard(null)).toBeNull()
        expect(nextStepCard({})).toBeNull()
    })

    it('mène au prochain contenu avec son bloc et son module', () => {
        const card = nextStepCard({
            status: NEXT_STEP_STATUS.NEXT, contentType: 'exercise', contentId: 7, contentName: 'Héritage',
            blockName: 'Java', moduleName: 'Objets', pendingCorrections: 1
        })
        expect(card).toMatchObject({
            title: 'Héritage',
            label: 'Continuer · Exercice',
            context: 'Java › Objets',
            to: '/exercices/7',
            note: '1 exercice rendu attend sa correction.'
        })
    })

    it('renvoie vers les exercices pendant une correction', () => {
        const card = nextStepCard({status: NEXT_STEP_STATUS.WAITING_CORRECTION, pendingCorrections: 2})
        expect(card.to).toBe('/exercices')
        expect(card.note).toBe('2 exercices rendus attendent leur correction.')
    })

    it('félicite quand tout est terminé', () => {
        expect(nextStepCard({status: NEXT_STEP_STATUS.DONE}).title).toBe('Bravo, vos blocs sont terminés !')
    })

    it('explique un reste verrouillé', () => {
        expect(nextStepCard({status: NEXT_STEP_STATUS.LOCKED}).to).toBe('/blocs')
    })
})
