/*
  Service des blocs de compétences.

  Correspondance avec le back :
  - GET /api/blocks vers Page<BlockResponse> (id, name, description, cover), ?search= filtre le nom
  - GET /api/blocks/{id} vers BlockResponse (avec ses modules)
  - POST /api/blocks vers BlockResponse (création, ADMIN/TEACHER)
  - PUT /api/blocks/{id} vers BlockResponse (modification, ADMIN/TEACHER)
  - DELETE /api/blocks/{id} (suppression, refusée si le bloc contient des modules)
  - GET /api/blocks/{id}/prerequisites vers List<BlockPrerequisiteResponse>
  - PUT /api/blocks/{id}/prerequisites vers List<BlockPrerequisiteResponse> (graphe vérifié sans cycle)
  - GET /api/blocks/{id}/members vers Page<UserResponse> (comptes assignés, ADMIN/MANAGER)
  - GET /api/blocks/{id}/members/candidates vers Page<UserResponse> (comptes ajoutables)
  - POST /api/blocks/{id}/members et /members/promotions/{promotionId} vers {updated, unchanged}
  - DELETE /api/blocks/{id}/members?userIds=1,2 vers {updated, unchanged}
  - POST .../preview, .../promotions/{promotionId}/preview et GET .../removal-preview vers
    l'aperçu des prérequis {prerequisitesToAdd, dependentsToRemove, affectedUsers}
    (les ajouts et retraits acceptent cascade=true pour appliquer cet aperçu)
  - GET /api/blocks/{id}/correctors vers List<BlockCorrectorResponse> (ADMIN/MANAGER)
  - POST /api/blocks/{id}/correctors/transfer vers le nombre d'exercices transférés

  Pour un USER, l'API ne renvoie que les blocs qui lui sont assignés.
  Pour un TEACHER, la liste ne contient que ses blocs assignés.
*/

import http from './http'
import {buildPageParams, DEFAULT_PAGE_SIZE, normalizePage} from '@/utils/pagination.js'

/** @typedef {import('@/composables/usePrerequisiteCascade').AssignmentPlan} AssignmentPlan */

export const blockService = {
    /**
     * Exporte un bloc en archive ZIP : un manifeste et un fichier Markdown par texte.
     * Réponse binaire : l'intercepteur renvoie directement le Blob.
     * @returns {Promise<Blob>}
     */
    async exportBlock(id) {
        return http.get(`/blocks/${id}/export`, {responseType: 'blob'})
    },

    /**
     * Modèle d'archive à remplir : un bloc d'exemple et un LISEZ-MOI qui explique le format.
     * @returns {Promise<Blob>}
     */
    async downloadImportTemplate() {
        return http.get('/blocks/import/template', {responseType: 'blob'})
    },

    /**
     * Crée un nouveau bloc depuis une archive d'export. En cas d'erreur, rien n'est créé.
     * @param {File} file l'archive ZIP
     * @returns {Promise<object>} le bloc créé
     */
    async importBlock(file) {
        const formData = new FormData()
        formData.append('file', file)
        const envelope = await http.post('/blocks/import', formData)
        return envelope.data
    },

    /**
     * Récupère la liste paginée des blocs filtrée par nom si un terme est fourni.
     */
    async getBlocks({page = 0, size = 100, sort, search} = {}) {
        const params = buildPageParams({page, size, sort})
        if (search) {
            params.search = search
        }
        const envelope = await http.get('/blocks', {params})
        return normalizePage(envelope.data)
    },

    /**
     * Récupère un bloc et ses modules.
     */
    async getBlock(id) {
        const envelope = await http.get(`/blocks/${id}`)
        return envelope.data
    },

    /**
     * Crée un bloc.
     * @param {{ name: string, description?: string, cover?: string }} payload
     * @returns {Promise<object>} BlockResponse
     */
    async createBlock(payload) {
        const envelope = await http.post('/blocks', payload)
        return envelope.data
    },

    /**
     * Met à jour un bloc.
     * @returns {Promise<object>} BlockResponse
     */
    async updateBlock(id, payload) {
        const envelope = await http.put(`/blocks/${id}`, payload)
        return envelope.data
    },

    /**
     * Supprime un bloc. Le back refuse la suppression si le bloc contient des modules.
     */
    async deleteBlock(id) {
        await http.delete(`/blocks/${id}`)
    },

    /**
     * Récupère les blocs prérequis d'un bloc.
     * @returns {Promise<object[]>} List<BlockPrerequisiteResponse> { id, name }
     */
    async getPrerequisites(id) {
        const envelope = await http.get(`/blocks/${id}/prerequisites`)
        return envelope.data
    },

    /**
     * Remplace l'ensemble des blocs prérequis d'un bloc.
     * @param id
     * @param {number[]} prerequisiteIds liste (éventuellement vide) des identifiants de blocs prérequis
     * @returns {Promise<object[]>} List<BlockPrerequisiteResponse>
     */
    async updatePrerequisites(id, prerequisiteIds) {
        const envelope = await http.put(`/blocks/${id}/prerequisites`, {prerequisiteIds})
        return envelope.data
    },

    /**
     * Comptes assignés au bloc (ADMIN/MANAGER).
     * @param id
     * @param {{search?: string, role?: string}} filters
     */
    async getMembers(id, {search, role} = {}, {page = 0, size = DEFAULT_PAGE_SIZE, sort = 'lastName'} = {}) {
        const params = {...buildPageParams({page, size, sort}), ...memberFilters({search, role})}
        const envelope = await http.get(`/blocks/${id}/members`, {params})
        return normalizePage(envelope.data)
    },

    /**
     * Comptes qu'on peut encore ajouter au bloc (ADMIN/MANAGER).
     * @param id
     * @param {{search?: string, role?: string, promotionId?: number}} filters
     */
    async getMemberCandidates(id, {search, role, promotionId} = {},
                              {page = 0, size = DEFAULT_PAGE_SIZE, sort = 'lastName'} = {}) {
        const params = {...buildPageParams({page, size, sort}), ...memberFilters({search, role})}
        if (promotionId) {
            params.promotionId = promotionId
        }
        const envelope = await http.get(`/blocks/${id}/members/candidates`, {params})
        return normalizePage(envelope.data)
    },

    /**
     * Ajoute des comptes au bloc. Un compte déjà membre est ignoré.
     * @param {boolean} cascade true pour ajouter aussi les prérequis manquants
     * @returns {Promise<{updated: number, unchanged: number}>}
     */
    async addMembers(id, userIds, cascade = false) {
        const envelope = await http.post(`/blocks/${id}/members`, {userIds}, {params: {cascade}})
        return envelope.data
    },

    /**
     * Ajoute au bloc tous les apprenants d'une promotion.
     * @param {boolean} cascade true pour ajouter aussi les prérequis manquants
     * @returns {Promise<{updated: number, unchanged: number}>}
     */
    async addPromotion(id, promotionId, cascade = false) {
        const envelope = await http.post(`/blocks/${id}/members/promotions/${promotionId}`, null,
            {params: {cascade}})
        return envelope.data
    },

    /**
     * Retire des comptes du bloc.
     * Les identifiants sont joints par des virgules : axios écrirait sinon userIds[]=1,
     * que Spring ne sait pas lire.
     * @param {boolean} cascade true pour retirer aussi les blocs qui en dépendent
     * @returns {Promise<{updated: number, unchanged: number}>}
     */
    async removeMembers(id, userIds, cascade = false) {
        const envelope = await http.delete(`/blocks/${id}/members`,
            {params: {userIds: userIds.join(','), cascade}})
        return envelope.data
    },

    /**
     * Aperçu d'un ajout de comptes : prérequis qui manqueraient. Ne modifie rien.
     * @returns {Promise<AssignmentPlan>}
     */
    async previewAddMembers(id, userIds) {
        const envelope = await http.post(`/blocks/${id}/members/preview`, {userIds})
        return envelope.data
    },

    /**
     * Aperçu de l'ajout d'une promotion. Ne modifie rien.
     * @returns {Promise<AssignmentPlan>}
     */
    async previewAddPromotion(id, promotionId) {
        const envelope = await http.post(`/blocks/${id}/members/promotions/${promotionId}/preview`)
        return envelope.data
    },

    /**
     * Aperçu d'un retrait de comptes : blocs qui deviendraient inatteignables. Ne modifie rien.
     * @returns {Promise<AssignmentPlan>}
     */
    async previewRemoveMembers(id, userIds) {
        const envelope = await http.get(`/blocks/${id}/members/removal-preview`,
            {params: {userIds: userIds.join(',')}})
        return envelope.data
    },

    /**
     * Correcteurs désignés sur les exercices du bloc, avec leur nombre d'exercices.
     * teachesBlock est faux pour un correcteur qui n'est plus formateur du bloc.
     * @returns {Promise<{userId: number, firstName: string, lastName: string, email: string,
     *   exerciseCount: number, teachesBlock: boolean}[]>}
     */
    async getCorrectors(id) {
        const envelope = await http.get(`/blocks/${id}/correctors`)
        return envelope.data
    },

    /**
     * Confie à un autre formateur du bloc tous les exercices corrigés par un compte.
     * @returns {Promise<{count: number, message: string}>} nombre d'exercices et message du serveur
     */
    async transferCorrections(id, fromUserId, toUserId) {
        const envelope = await http.post(`/blocks/${id}/correctors/transfer`, {fromUserId, toUserId})
        return {count: envelope.data, message: envelope.message}
    }
}

// Filtres communs aux deux listes : une valeur vide n'est pas transmise.
function memberFilters({search, role}) {
    const params = {}
    if (search) {
        params.search = search
    }
    if (role) {
        params.role = role
    }
    return params
}
