import {describe, it, expect} from 'vitest'
import {filtersFromQuery, queryFromFilters, sameQuery} from './userFilters.js'

describe('filtersFromQuery', () => {
    it('lit le rôle, le statut et la corbeille', () => {
        expect(filtersFromQuery({role: 'TEACHER', statut: 'desactives'}))
            .toEqual({role: 'TEACHER', status: 'INACTIVE', deleted: false, promotionId: null, inactive: false})
        expect(filtersFromQuery({vue: 'corbeille'}))
            .toEqual({role: 'ALL', status: 'ALL', deleted: true, promotionId: null, inactive: false})
    })

    it('lit la promotion et la relance', () => {
        expect(filtersFromQuery({promotion: '4', relance: '1'}))
            .toEqual({role: 'ALL', status: 'ALL', deleted: false, promotionId: 4, inactive: true})
        expect(filtersFromQuery({promotion: 'abc'}).promotionId).toBeNull()
    })

    it('ignore un paramètre inconnu', () => {
        expect(filtersFromQuery({role: 'PIRATE', statut: 'peut-etre'}))
            .toEqual({role: 'ALL', status: 'ALL', deleted: false, promotionId: null, inactive: false})
    })

    it("n'applique pas de statut dans la corbeille", () => {
        expect(filtersFromQuery({vue: 'corbeille', statut: 'actifs'}).status).toBe('ALL')
    })
})

describe('queryFromFilters', () => {
    it("n'écrit que les filtres actifs", () => {
        expect(queryFromFilters({role: 'ALL', status: 'ALL', deleted: false})).toEqual({})
        expect(queryFromFilters({role: 'USER', status: 'ACTIVE', deleted: false}))
            .toEqual({role: 'USER', statut: 'actifs'})
    })

    it('fait le trajet aller-retour sans perte', () => {
        const filters = {role: 'MANAGER', status: 'INACTIVE', deleted: false, promotionId: 7, inactive: true}
        expect(filtersFromQuery(queryFromFilters(filters))).toEqual(filters)
    })
})

describe('sameQuery', () => {
    it("ignore l'ordre et les valeurs absentes", () => {
        expect(sameQuery({role: 'USER', statut: 'actifs'}, {statut: 'actifs', role: 'USER', vue: undefined})).toBe(true)
        expect(sameQuery({role: 'USER'}, {role: 'TEACHER'})).toBe(false)
    })
})
