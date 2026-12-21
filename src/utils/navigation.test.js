import {describe, it, expect} from 'vitest'
import {buildNavigation, isLinkActive} from './navigation.js'

const none = {isAdmin: false, isManager: false, isTeacher: false, canReview: false}

function labels(items) {
    return items.map((item) => item.label)
}

function usersChildren(items) {
    return labels(items.find((item) => item.label === 'Utilisateurs').children)
}

describe('buildNavigation', () => {
    it("donne à l'apprenant son parcours", () => {
        expect(labels(buildNavigation(none)))
            .toEqual(['Tableau de bord', 'Mes blocs', 'Mes exercices', 'Mes quiz', 'Mes badges'])
    })

    it('met les corrections en tête pour le formateur', () => {
        expect(labels(buildNavigation({...none, isTeacher: true, canReview: true})))
            .toEqual(['Tableau de bord', 'Corrections', 'Contenus', 'Apprenants'])
    })

    it("donne à l'administrateur tous les rôles, la corbeille et les badges", () => {
        const items = buildNavigation({...none, isAdmin: true, canReview: true})

        expect(labels(items)).toEqual(
            ['Tableau de bord', 'Promotions', 'Utilisateurs', 'Contenus', 'Corrections', 'Badges', 'Réglages'])
        expect(usersChildren(items)).toEqual(
            ['Apprenants', 'Formateurs', 'Gestionnaires', 'Administrateurs', 'Désactivés', 'Corbeille'])
    })

    it('cache au gestionnaire les comptes qu’il ne voit pas et les corrections non ouvertes', () => {
        const items = buildNavigation({...none, isManager: true})

        expect(labels(items)).toEqual(['Tableau de bord', 'Promotions', 'Utilisateurs', 'Contenus', 'Réglages'])
        expect(usersChildren(items)).toEqual(['Apprenants', 'Formateurs', 'Désactivés'])
    })

    it("sépare les blocs pédagogiques et informatifs pour l'administration", () => {
        const contents = buildNavigation({...none, isManager: true}).find((item) => item.label === 'Contenus')

        expect(labels(contents.children)).toEqual(['Blocs pédagogiques', 'Blocs informatifs'])
        expect(contents.match).toEqual(['/admin/contenus', '/formateur/contenus'])
    })

    it('affiche les compteurs reçus', () => {
        const items = buildNavigation({...none, isAdmin: true, canReview: true},
            {counts: {learners: 42, pending: 3}})
        const users = items.find((item) => item.label === 'Utilisateurs')

        expect(users.children[0]).toMatchObject({label: 'Apprenants', count: 42})
        expect(items.find((item) => item.label === 'Corrections').count).toBe(3)
    })

    it('liste les promotions actives avec un plafond, puis la page complète', () => {
        const promotions = Array.from({length: 10}, (_, i) => ({id: i + 1, name: `P${i + 1}`, userCount: i}))
        const group = buildNavigation({...none, isManager: true}, {promotions})
            .find((item) => item.label === 'Promotions')

        expect(group.children).toHaveLength(9)
        expect(group.children[0]).toEqual({label: 'P1', to: '/admin/utilisateurs?promotion=1', count: 0, dynamic: true})
        expect(group.children.at(-1)).toEqual({label: 'Toutes les promotions', to: '/admin/promotions'})
    })

    it('ouvre les corrections au gestionnaire autorisé', () => {
        expect(labels(buildNavigation({...none, isManager: true, canReview: true}))).toContain('Corrections')
    })
})

describe('isLinkActive', () => {
    const route = (path, query = {}) => ({path, query})

    it('active un lien filtré seulement avec son filtre', () => {
        expect(isLinkActive('/admin/utilisateurs?role=USER', route('/admin/utilisateurs', {role: 'USER'}))).toBe(true)
        expect(isLinkActive('/admin/utilisateurs?role=USER', route('/admin/utilisateurs', {role: 'TEACHER'}))).toBe(false)
        expect(isLinkActive('/admin/utilisateurs?role=USER', route('/admin/utilisateurs'))).toBe(false)
    })

    it('active un lien simple sur ses sous-pages', () => {
        expect(isLinkActive('/blocs', route('/blocs/3'))).toBe(true)
        expect(isLinkActive('/blocs', route('/blocs-archives'))).toBe(false)
    })

    it("n'active un tableau de bord que sur sa propre adresse", () => {
        expect(isLinkActive('/admin', route('/admin'))).toBe(true)
        expect(isLinkActive('/admin', route('/admin/promotions'))).toBe(false)
        expect(isLinkActive('/', route('/blocs'))).toBe(false)
    })
})
