import {describe, it, expect} from 'vitest'
import {buildOutline, countDone, itemState, moduleState} from './blockNavigation.js'
import {CONTENT_TYPES} from './moduleSequence.js'

describe('moduleState', () => {
    it('donne la priorité au verrou', () => {
        expect(moduleState({locked: true, completed: true})).toBe('locked')
        expect(moduleState({completed: true})).toBe('done')
        expect(moduleState({})).toBe('open')
    })
})

describe('itemState', () => {
    it('affiche un verrou avant tout', () => {
        expect(itemState({_type: CONTENT_TYPES.COURSE, locked: true, completed: true}).icon).toBe('lock')
    })

    it("reprend le statut d'un exercice", () => {
        expect(itemState({_type: CONTENT_TYPES.EXERCISE, status: 'SUBMITTED'}))
            .toEqual({icon: 'schedule', tone: 'warning', label: 'En attente de correction'})
    })

    it('distingue un cours terminé et un quiz réussi', () => {
        expect(itemState({_type: CONTENT_TYPES.COURSE, completed: true}).label).toBe('Terminé')
        expect(itemState({_type: CONTENT_TYPES.QUIZ, completed: true}).label).toBe('Réussi')
        expect(itemState({_type: CONTENT_TYPES.COURSE}).icon).toBe('radio_button_unchecked')
    })
})

describe('countDone', () => {
    it('compte les contenus terminés', () => {
        expect(countDone([{completed: true}, {}, {completed: true}])).toEqual({done: 2, total: 3})
    })
})

describe('buildOutline', () => {
    it('rend la profondeur relative au plus haut niveau présent', () => {
        expect(buildOutline([
            {level: 2, text: 'Introduction'},
            {level: 3, text: 'Détail'},
            {level: 2, text: 'Suite'}
        ])).toEqual([
            {index: 0, text: 'Introduction', depth: 0},
            {index: 1, text: 'Détail', depth: 1},
            {index: 2, text: 'Suite', depth: 0}
        ])
    })

    it('écarte les titres vides et les niveaux trop profonds en gardant les positions', () => {
        expect(buildOutline([
            {level: 1, text: 'Titre'},
            {level: 2, text: '  '},
            {level: 3, text: 'Trop profond'},
            {level: 2, text: 'Partie'}
        ])).toEqual([
            {index: 0, text: 'Titre', depth: 0},
            {index: 3, text: 'Partie', depth: 1}
        ])
    })

    it('renvoie un sommaire vide sans titre', () => {
        expect(buildOutline([])).toEqual([])
    })
})
