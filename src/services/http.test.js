import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {AxiosError} from 'axios'
import http from './http.js'
import {ApiError} from './apiError.js'

// Stockage vide : aucune session, donc ni jeton à poser ni refresh à tenter.
const emptyStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {}
}

// Réponse simulée renvoyée à Axios à la place du réseau.
function reply(config, status, data) {
    const response = {status, statusText: '', headers: {}, config, data}
    if (status >= 400) {
        const code = status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST
        return Promise.reject(new AxiosError('échec', code, config, null, response))
    }
    return Promise.resolve(response)
}

describe('backend momentanément injoignable', () => {
    beforeEach(() => {
        vi.stubGlobal('localStorage', emptyStorage)
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
        vi.unstubAllGlobals()
    })

    it('relance une lecture jusqu\'au retour du backend', async () => {
        const adapter = vi.fn()
            .mockImplementationOnce((config) => reply(config, 502, '<html>'))
            .mockImplementationOnce((config) => reply(config, 200, {data: 'contenu'}))

        const pending = http.get('/courses', {adapter})
        await vi.runAllTimersAsync()

        await expect(pending).resolves.toEqual({data: 'contenu'})
        expect(adapter).toHaveBeenCalledTimes(2)
    })

    it('ne relance pas une écriture et explique l\'indisponibilité', async () => {
        const adapter = vi.fn((config) => reply(config, 502, '<html>'))

        const pending = http.post('/courses', {}, {adapter})
        const assertion = expect(pending).rejects.toMatchObject({
            status: 502,
            message: 'Le service est momentanément indisponible. Veuillez réessayer dans quelques instants.'
        })
        await vi.runAllTimersAsync()

        await assertion
        expect(adapter).toHaveBeenCalledTimes(1)
    })

    it('rend une ApiError quand le backend ne revient pas', async () => {
        const adapter = vi.fn((config) => reply(config, 503, '<html>'))

        const pending = http.get('/courses', {adapter})
        const assertion = expect(pending).rejects.toBeInstanceOf(ApiError)
        await vi.runAllTimersAsync()

        await assertion
    })
})
