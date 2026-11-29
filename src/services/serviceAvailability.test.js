import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {
    MAX_RETRIES,
    isReconnecting,
    isRetryableRequest,
    retryDelay,
    retryWhileUnavailable
} from './serviceAvailability.js'

const unavailable = {status: 502}
const isUnavailable = (error) => error.status === 502

describe('requêtes relancées', () => {
    it('relance une lecture sur 502, 503 ou 504', () => {
        for (const status of [502, 503, 504]) {
            expect(isRetryableRequest({method: 'get'}, status)).toBe(true)
        }
    })

    it('ne relance jamais une écriture', () => {
        for (const method of ['post', 'put', 'patch', 'delete']) {
            expect(isRetryableRequest({method}, 502)).toBe(false)
        }
    })

    it('ne relance pas les autres erreurs', () => {
        for (const status of [0, 400, 401, 404, 500]) {
            expect(isRetryableRequest({method: 'get'}, status)).toBe(false)
        }
    })
})

describe('délais', () => {
    it('double le délai puis le plafonne à 10 secondes', () => {
        expect([0, 1, 2, 3, 9].map(retryDelay)).toEqual([2000, 4000, 8000, 10000, 10000])
    })
})

describe('nouvelles tentatives', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('rend la réponse dès que le backend revient', async () => {
        const send = vi.fn()
            .mockRejectedValueOnce(unavailable)
            .mockResolvedValueOnce('réponse')

        const pending = retryWhileUnavailable(send, isUnavailable)
        await vi.runAllTimersAsync()

        await expect(pending).resolves.toBe('réponse')
        expect(send).toHaveBeenCalledTimes(2)
    })

    it('signale la reconnexion pendant l\'attente seulement', async () => {
        const send = vi.fn().mockResolvedValue('réponse')

        const pending = retryWhileUnavailable(send, isUnavailable)
        expect(isReconnecting.value).toBe(true)

        await vi.runAllTimersAsync()
        await pending
        expect(isReconnecting.value).toBe(false)
    })

    it('abandonne après le nombre maximal de tentatives', async () => {
        const send = vi.fn().mockRejectedValue(unavailable)

        const pending = retryWhileUnavailable(send, isUnavailable)
        const assertion = expect(pending).rejects.toBe(unavailable)
        await vi.runAllTimersAsync()

        await assertion
        expect(send).toHaveBeenCalledTimes(MAX_RETRIES)
        expect(isReconnecting.value).toBe(false)
    })

    it('s\'arrête dès que l\'erreur change de nature', async () => {
        const notFound = {status: 404}
        const send = vi.fn().mockRejectedValue(notFound)

        const pending = retryWhileUnavailable(send, isUnavailable)
        const assertion = expect(pending).rejects.toBe(notFound)
        await vi.runAllTimersAsync()

        await assertion
        expect(send).toHaveBeenCalledTimes(1)
    })
})
