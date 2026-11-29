/*
  Nouvelles tentatives quand le backend est momentanément injoignable.

  Pendant un déploiement, l'ancien backend s'arrête avant que le nouveau soit prêt.
  Pendant environ une minute, nginx répond 502, 503 ou 504 à la place du backend.
  Les requêtes concernées sont relancées à intervalles croissants, et un message
  prévient l'utilisateur au lieu d'afficher une erreur.

  isReconnecting est vrai tant qu'au moins une requête attend une nouvelle tentative.
  Le composant ServiceReconnectingNotice s'en sert pour afficher le message.
*/

import {computed, ref} from 'vue'

// 10 tentatives espacées de 2, 4, 8 puis 10 secondes : environ 1 min 30 au total,
// le temps de démarrage du backend avec une marge.
export const MAX_RETRIES = 10
const FIRST_DELAY_MS = 2000
const MAX_DELAY_MS = 10000

// Seules les lectures sont relancées. Une écriture a pu être traitée par le backend
// avant la coupure : la rejouer risquerait de l'appliquer deux fois.
const SAFE_METHODS = new Set(['get', 'head'])
const UNAVAILABLE_STATUSES = new Set([502, 503, 504])

const waitingRequests = ref(0)

export const isReconnecting = computed(() => waitingRequests.value > 0)

/**
 * Indique si un code HTTP signale un backend momentanément injoignable.
 */
export function isUnavailableStatus(status) {
    return UNAVAILABLE_STATUSES.has(status)
}

/**
 * Indique si une requête peut être relancée après un code d'indisponibilité.
 */
export function isRetryableRequest(config, status) {
    const method = (config?.method ?? 'get').toLowerCase()
    return SAFE_METHODS.has(method) && isUnavailableStatus(status)
}

/**
 * Délai avant la tentative de rang retry, à partir de 0.
 */
export function retryDelay(retry) {
    return Math.min(FIRST_DELAY_MS * 2 ** retry, MAX_DELAY_MS)
}

/**
 * Relance send après un premier échec, tant que l'erreur signale une indisponibilité.
 *
 * Chaque tentative attend son délai avant de partir. La dernière erreur est rendue
 * telle quelle si le backend ne revient pas à temps ou si l'erreur change de nature.
 *
 * @param {() => Promise<*>} send envoi de la requête
 * @param {(error: *) => boolean} isUnavailable vrai si l'erreur justifie une relance
 */
export async function retryWhileUnavailable(send, isUnavailable) {
    waitingRequests.value++
    try {
        for (let retry = 0; ; retry++) {
            await sleep(retryDelay(retry))
            try {
                return await send()
            } catch (error) {
                if (retry + 1 >= MAX_RETRIES || !isUnavailable(error)) {
                    throw error
                }
            }
        }
    } finally {
        waitingRequests.value--
    }
}

function sleep(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds))
}
