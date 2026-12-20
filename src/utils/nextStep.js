/*
  Textes de la carte « Continuer » du tableau de bord apprenant.

  Le back donne la prochaine étape (nextStep du tableau de bord). Ce fichier choisit le
  titre, le texte et le lien selon son statut. Il est séparé du composant pour être testé.
*/
import {CONTENT_TYPES, contentKindLabel, contentRoute} from '@/utils/moduleSequence'

export const NEXT_STEP_STATUS = Object.freeze({
    NEXT: 'NEXT',
    WAITING_CORRECTION: 'WAITING_CORRECTION',
    LOCKED: 'LOCKED',
    DONE: 'DONE'
})

const KIND_ICON = {
    [CONTENT_TYPES.COURSE]: 'menu_book',
    [CONTENT_TYPES.EXERCISE]: 'terminal',
    [CONTENT_TYPES.QUIZ]: 'quiz'
}

/**
 * @param {number} count nombre d'exercices rendus
 * @returns {string} la phrase sur les corrections en attente, vide sans correction
 */
export function pendingText(count) {
    if (!count) {
        return ''
    }
    return count > 1
        ? `${count} exercices rendus attendent leur correction.`
        : '1 exercice rendu attend sa correction.'
}

/**
 * Contenu de la carte pour une prochaine étape.
 *
 * @param {{status: string, contentType?: string, contentId?: number, contentName?: string,
 *          blockName?: string, moduleName?: string, pendingCorrections?: number} | null} step
 * @returns {{icon: string, label: string, title: string, context: string, note: string,
 *            to: string, action: string} | null} null quand il n'y a rien à afficher
 */
export function nextStepCard(step) {
    if (!step?.status) {
        return null
    }
    const note = pendingText(step.pendingCorrections)

    switch (step.status) {
        case NEXT_STEP_STATUS.NEXT: {
            const item = {_type: step.contentType, id: step.contentId}
            return {
                icon: KIND_ICON[step.contentType] ?? 'play_arrow',
                label: `Continuer · ${contentKindLabel(item) ?? 'Contenu'}`,
                title: step.contentName,
                context: [step.blockName, step.moduleName].filter(Boolean).join(' › '),
                note,
                to: contentRoute(item),
                action: 'Continuer'
            }
        }
        case NEXT_STEP_STATUS.WAITING_CORRECTION:
            return {
                icon: 'hourglass_top',
                label: 'En attente',
                title: 'Vos exercices sont en correction',
                context: 'Les contenus suivants se débloqueront après la correction.',
                note,
                to: '/exercices',
                action: 'Mes exercices'
            }
        case NEXT_STEP_STATUS.LOCKED:
            return {
                icon: 'lock',
                label: 'Verrouillé',
                title: 'Les contenus restants sont verrouillés',
                context: 'Ils attendent un prérequis. Votre formateur peut vous aider.',
                note: '',
                to: '/blocs',
                action: 'Mes blocs'
            }
        case NEXT_STEP_STATUS.DONE:
            return {
                icon: 'celebration',
                label: 'Terminé',
                title: 'Bravo, vos blocs sont terminés !',
                context: 'Retrouvez les badges obtenus pendant votre parcours.',
                note: '',
                to: '/badges',
                action: 'Mes badges'
            }
        default:
            return null
    }
}
