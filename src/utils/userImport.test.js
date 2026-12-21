import {describe, expect, it} from 'vitest'
import {buildImportRows, guessMapping, matchPromotion, mergeReport, missingFields, parseRole} from './userImport'

const PROMOTIONS = [{id: 2, name: 'CDA 2026'}]

describe('guessMapping', () => {
    it('reconnaît les en-têtes usuels, sans accents ni majuscules', () => {
        expect(guessMapping(['Prénom', 'Nom', 'Adresse e-mail', 'Rôle', 'Promo'])).toEqual(
            {firstName: 0, lastName: 1, email: 2, role: 3, promotion: 4})
    })

    it('ne confond pas « Prénom » avec « Nom » et laisse vide ce qu\'il ne trouve pas', () => {
        expect(guessMapping(['prenom', 'courriel pro'])).toEqual(
            {firstName: 0, lastName: null, email: 1, role: null, promotion: null})
    })
})

describe('missingFields', () => {
    it('liste les champs obligatoires sans colonne', () => {
        expect(missingFields({firstName: 0, lastName: null, email: null})).toEqual(['Nom', 'E-mail'])
    })
})

describe('parseRole et matchPromotion', () => {
    it('traduit les rôles usuels', () => {
        expect(parseRole('Formatrice')).toBe('TEACHER')
        expect(parseRole('élève')).toBe('USER')
        expect(parseRole('USER')).toBe('USER')
        expect(parseRole('')).toBeNull()
        expect(parseRole('stagiaire pro')).toBeUndefined()
    })

    it('trouve une promotion par son nom', () => {
        expect(matchPromotion(' cda 2026 ', PROMOTIONS)).toBe(2)
        expect(matchPromotion('', PROMOTIONS)).toBeNull()
        expect(matchPromotion('Inconnue', PROMOTIONS)).toBeUndefined()
    })
})

describe('buildImportRows', () => {
    const mapping = {firstName: 0, lastName: 1, email: 2, role: 3, promotion: 4}
    const defaults = {role: 'USER', promotionId: 2}

    it('applique les valeurs par défaut aux cellules vides', () => {
        const [learner, teacher] = buildImportRows([
            {line: 2, cells: ['Alice', 'Martin', 'alice@test.fr', '', '']},
            {line: 3, cells: ['Bob', 'Durand', 'bob@test.fr', 'formateur', '']}
        ], mapping, defaults, PROMOTIONS)

        expect(learner.payload).toEqual(
            {line: 2, firstName: 'Alice', lastName: 'Martin', email: 'alice@test.fr', role: 'USER', promotionId: 2})
        // Pas de promotion par défaut pour un formateur.
        expect(teacher.payload.promotionId).toBeNull()
    })

    it('signale un rôle ou une promotion inconnus sans envoyer la ligne', () => {
        const [row] = buildImportRows([{line: 4, cells: ['Alice', 'Martin', 'a@test.fr', 'chef', 'CDA 2030']}],
            mapping, defaults, PROMOTIONS)
        expect(row.payload).toBeNull()
        expect(row.role).toBeNull()
        expect(row.errors).toEqual(['Rôle « chef » inconnu.', 'Promotion « CDA 2030 » introuvable.'])
    })
})

describe('buildImportRows et les doublons', () => {
    it('repère une adresse reprise, même si la première ligne est en erreur', () => {
        const mapping = {firstName: 0, lastName: 1, email: 2, role: 3, promotion: null}
        const [first, second] = buildImportRows([
            {line: 2, cells: ['Alice', 'Martin', 'alice@test.fr', 'chef']},
            {line: 13, cells: ['Paul', 'Girard', 'ALICE@test.fr', '']}
        ], mapping, {role: 'USER', promotionId: null}, [])

        expect(first.payload).toBeNull()
        expect(second.payload).toBeNull()
        expect(second.errors).toEqual(['Adresse déjà présente à la ligne 2 du fichier.'])
    })
})

describe('mergeReport', () => {
    it('réunit les erreurs locales et le rapport du serveur', () => {
        const rows = [
            {line: 2, firstName: 'Alice', lastName: 'Martin', email: 'a@test.fr', role: 'USER', errors: []},
            {line: 3, firstName: 'Bob', lastName: '', email: 'b@test.fr', role: 'USER', errors: ['Rôle « x » inconnu.']}
        ]
        const merged = mergeReport(rows, {rows: [{line: 2, status: 'READY', errors: []}]})
        expect(merged[0]).toMatchObject({name: 'Alice Martin', status: 'READY'})
        expect(merged[1]).toMatchObject({name: 'Bob', status: 'ERROR', errors: ['Rôle « x » inconnu.']})
    })
})
