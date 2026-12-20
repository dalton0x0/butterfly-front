import {describe, it, expect} from 'vitest'
import {countsFromAdminDashboard} from './useNavData.js'

describe('countsFromAdminDashboard', () => {
    it('reprend les compteurs du tableau de bord', () => {
        expect(countsFromAdminDashboard({
            learners: 42, teachers: 5, managers: 2, admins: 1,
            disabledAccounts: 3, deletedAccounts: 1, pendingCount: 6
        })).toEqual({learners: 42, teachers: 5, managers: 2, admins: 1, disabled: 3, deleted: 1, pending: 6})
    })

    it('laisse absent ce que le gestionnaire ne reçoit pas', () => {
        const counts = countsFromAdminDashboard({learners: 42, teachers: 5, pendingCount: 0})

        expect(counts.admins).toBeUndefined()
        expect(counts.deleted).toBeUndefined()
    })
})
