<script setup>
// Espace admin : gestion des utilisateurs. Liste réelle (actifs ou supprimés),
// recherche, filtres rôle et statut, et actions de cycle de vie (activer/désactiver,
// supprimer logiquement, restaurer).
// Le rôle, le statut et la corbeille sont dans l'adresse (utils/userFilters) : la barre
// latérale ouvre la liste filtrée, et Retour ou un rechargement gardent les filtres.
import {computed, onMounted, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {filtersFromQuery, queryFromFilters, sameQuery} from '@/utils/userFilters'
import {canManageAccount, manageableRoles, roleChip} from '@/utils/roles'
import {formatDate} from '@/utils/date'
import {userService} from '@/services/userService'
import {promotionService} from '@/services/promotionService'
import {useAuthStore} from '@/stores/auth'
import {usePagedList} from '@/composables/usePagedList'
import {useDebouncedRef} from '@/composables/useDebouncedRef'
import Icon from '@/components/Icon.vue'
import StatusChip from '@/components/StatusChip.vue'
import Avatar from '@/components/Avatar.vue'
import Modal from '@/components/Modal.vue'
import Pagination from '@/components/Pagination.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const message = ref('')

const initialFilters = filtersFromQuery(route.query)
const showDeleted = ref(initialFilters.deleted)
const search = ref('')
const roleFilter = ref(initialFilters.role)
const statusFilter = ref(initialFilters.status)
// Filtres sans liste déroulante : ils arrivent par la barre latérale (une promotion) ou
// par le tableau de bord (à relancer). Une pastille les affiche et permet de les retirer.
const promotionFilter = ref(initialFilters.promotionId)
const inactiveFilter = ref(initialFilters.inactive)
const promotionName = ref('')

// Adresse vers filtres : un lien de la barre latérale change l'adresse sans recréer la page.
watch(() => route.query, (query) => {
  const next = filtersFromQuery(query)
  roleFilter.value = next.role
  statusFilter.value = next.status
  showDeleted.value = next.deleted
  promotionFilter.value = next.promotionId
  inactiveFilter.value = next.inactive
})

// Filtres vers adresse : replace et non push, pour ne pas empiler un historique par filtre.
watch([roleFilter, statusFilter, showDeleted, promotionFilter, inactiveFilter],
  ([role, status, deleted, promotionId, inactive]) => {
    const query = queryFromFilters({role, status, deleted, promotionId, inactive})
    if (!sameQuery(query, route.query)) {
      router.replace({query})
    }
  })

// Nom de la promotion filtrée, pour la pastille. Sans nom, la pastille reste utilisable.
watch(promotionFilter, async (id) => {
  promotionName.value = ''
  if (!id) {
    return
  }
  try {
    promotionName.value = (await promotionService.getPromotion(id)).name
  } catch {
    promotionName.value = ''
  }
}, {immediate: true})

// La saisie déclenche une requête serveur : on attend que la frappe se stabilise.
const debouncedSearch = useDebouncedRef(search)

const showDelete = ref(false)
const deleting = ref(null)
const removing = ref(false)
const deleteError = ref('')

function isSelf(user) {
  return auth.user && user.id === auth.user.id
}

// Actions de ligne interdites : son propre compte, le compte propriétaire, ou un autre
// administrateur quand on n'est pas propriétaire. Le back refuse de la même façon.
function isLocked(user) {
  return isSelf(user) || !canManageAccount(auth.user, user)
}

function fullName(user) {
  return `${user.firstName} ${user.lastName}`
}

/*
  Filtres transmis au serveur.

  Ils étaient appliqués sur la liste déjà reçue, ce qui fonctionnait tant qu'elle était
  complète. Avec la pagination, une recherche côté client ne verrait que la page
  affichée : un utilisateur en page 3 deviendrait introuvable en silence.

  La valeur ALL signifie "aucun filtre" et n'est donc pas transmise : envoyer un filtre
  qui ne filtre rien n'a pas de sens côté serveur.
*/
const filters = computed(() => ({
  deleted: showDeleted.value,
  search: debouncedSearch.value.trim() || undefined,
  role: roleFilter.value === 'ALL' ? undefined : roleFilter.value,
  enabled: showDeleted.value || statusFilter.value === 'ALL'
    ? undefined
    : statusFilter.value === 'ACTIVE',
  promotionId: showDeleted.value ? undefined : promotionFilter.value || undefined,
  inactive: showDeleted.value ? undefined : inactiveFilter.value || undefined
}))

const {items: rows, page, totalPages, totalElements, loading, error, load, goToPage, refresh} = usePagedList(
  ({page: current, deleted, search: term, role, enabled, promotionId, inactive}) =>
    deleted
      ? userService.getDeletedUsers({page: current, search: term, role})
      : userService.getUsers({page: current, search: term, role, enabled, promotionId, inactive}),
  {filters: () => filters.value, errorMessage: 'Impossible de charger les utilisateurs.'}
)

// Distingue une liste réellement vide d'une recherche sans résultat : les deux
// affichaient le même message, ce qui laissait croire à une corbeille vide alors que le
// filtre était simplement trop restrictif.
const hasActiveFilter = computed(() =>
  Boolean(filters.value.search) || filters.value.role !== undefined || filters.value.enabled !== undefined
  || Boolean(filters.value.promotionId) || Boolean(filters.value.inactive)
)

// Le filtre ne propose que les rôles visibles : un gestionnaire ne voit ni
// administrateur ni gestionnaire, le back les retire déjà de la liste.
const roleOptions = computed(() => manageableRoles(auth.role))

// Basé sur les champs saisis et non sur les filtres envoyés : le bouton apparaît dès la
// frappe, sans attendre le délai de la recherche.
const hasFilterInput = computed(() =>
  search.value !== '' || roleFilter.value !== 'ALL' || statusFilter.value !== 'ALL'
  || Boolean(promotionFilter.value) || inactiveFilter.value
)

function resetFilters() {
  search.value = ''
  roleFilter.value = 'ALL'
  statusFilter.value = 'ALL'
  promotionFilter.value = null
  inactiveFilter.value = false
}

function flashMessage(text) {
  message.value = text
  setTimeout(() => {
    if (message.value === text) {
      message.value = ''
    }
  }, 3000)
}

// Le changement d'onglet modifie les filtres : le composable recharge et revient en
// page 1 de lui-même, aucun appel explicite n'est nécessaire.
function switchView(deleted) {
  if (showDeleted.value === deleted) {
    return
  }
  showDeleted.value = deleted
  statusFilter.value = 'ALL'
  promotionFilter.value = null
  inactiveFilter.value = false
}

async function toggleEnabled(user) {
  if (isLocked(user)) {
    return
  }
  try {
    const updated = await userService.toggleEnabled(user.id)
    user.enabled = updated.enabled
    flashMessage(`${fullName(user)} est désormais ${updated.enabled ? 'actif' : 'désactivé'}.`)
  } catch (err) {
    error.value = err.message || "Le changement d'état a échoué."
  }
}

function askDelete(user) {
  if (isLocked(user)) {
    return
  }
  deleting.value = user
  deleteError.value = ''
  showDelete.value = true
}

async function confirmDelete() {
  deleteError.value = ''
  removing.value = true
  try {
    await userService.deleteUser(deleting.value.id)
    flashMessage(`${fullName(deleting.value)} a été supprimé.`)
    showDelete.value = false
    // Rechargement plutôt que retrait local : la ligne suivante doit remonter dans la
    // page, et le total affiché doit suivre.
    await refresh()
  } catch (err) {
    deleteError.value = err.message || 'La suppression a échoué.'
  } finally {
    removing.value = false
  }
}

async function restoreUser(user) {
  try {
    await userService.restoreUser(user.id)
    flashMessage(`${fullName(user)} a été restauré.`)
    await refresh()
  } catch (err) {
    error.value = err.message || 'La restauration a échoué.'
  }
}

onMounted(load)
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
    <h1 class="text-[30px] font-semibold text-navy">Gestion des utilisateurs</h1>
    <div class="flex items-center gap-2 self-start">
      <RouterLink
        to="/admin/utilisateurs/import"
        class="h-10 px-4 rounded-[10px] border border-line bg-surface text-primary text-sm font-semibold flex items-center gap-2 hover:bg-surface-tint transition-colors"
      >
        <Icon name="upload" :size="20"/>
        Importer un CSV
      </RouterLink>
      <RouterLink
        to="/admin/utilisateurs/nouveau"
        class="h-10 px-4 rounded-[10px] bg-primary text-white text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity"
      >
        <Icon name="add" :size="20"/>
        Nouvel utilisateur
      </RouterLink>
    </div>
  </div>

  <!-- Bascule actifs / supprimés. La corbeille est réservée à l'administrateur. -->
  <div v-if="auth.isAdmin" class="flex gap-1 mb-5 border-b border-line">
    <button
      type="button"
      class="px-4 py-2.5 text-[14px] font-medium border-b-2 -mb-px transition-colors"
      :class="!showDeleted ? 'border-primary text-primary' : 'border-transparent text-ink-soft hover:text-ink'"
      @click="switchView(false)"
    >
      Comptes actifs
    </button>
    <button
      type="button"
      class="px-4 py-2.5 text-[14px] font-medium border-b-2 -mb-px transition-colors"
      :class="showDeleted ? 'border-primary text-primary' : 'border-transparent text-ink-soft hover:text-ink'"
      @click="switchView(true)"
    >
      Corbeille
    </button>
  </div>

  <p v-if="message" class="text-[14px] text-success bg-success/10 rounded-[10px] px-4 py-2.5 mb-5">{{ message }}</p>

  <!-- Barre d'outils -->
  <div class="bg-surface rounded-2xl shadow-[var(--shadow-card)] p-4 flex flex-wrap items-center gap-3 mb-6">
    <div class="flex items-center gap-2 flex-1 min-w-[200px] h-10 px-3 border border-input rounded-[10px] bg-white">
      <Icon name="search" :size="20" class="text-muted"/>
      <!-- Étiquette réservée aux outils d'assistance : le champ est identifiable
           visuellement par son icône, mais un lecteur d'écran n'a rien à énoncer sans
           elle. sr-only la retire de l'affichage sans la retirer du DOM. -->
      <label for="users-search" class="sr-only">Rechercher un utilisateur</label>
      <input id="users-search" v-model="search" placeholder="Rechercher par nom ou e-mail"
             class="flex-1 outline-none text-[14px] bg-transparent"/>
    </div>
    <label for="users-role-filter" class="sr-only">Filtrer par rôle</label>
    <select id="users-role-filter" v-model="roleFilter"
            class="h-10 px-3 border border-input rounded-[10px] text-[14px] text-ink bg-white">
      <option value="ALL">Rôle : tous</option>
      <option v-for="role in roleOptions" :key="role" :value="role">{{ roleChip(role).label }}</option>
    </select>
    <label v-if="!showDeleted" for="users-status-filter" class="sr-only">Filtrer par statut</label>
    <select v-if="!showDeleted" id="users-status-filter" v-model="statusFilter"
            class="h-10 px-3 border border-input rounded-[10px] text-[14px] text-ink bg-white">
      <option value="ALL">Statut : tous</option>
      <option value="ACTIVE">Actifs</option>
      <option value="INACTIVE">Désactivés</option>
    </select>
    <button v-if="hasFilterInput" type="button"
            class="h-10 px-3 rounded-[10px] text-[14px] font-semibold text-primary inline-flex items-center gap-1.5 hover:bg-surface-tint transition-colors"
            @click="resetFilters">
      <Icon name="close" :size="18"/>
      Réinitialiser
    </button>
  </div>

  <!-- Filtres venus de la barre latérale ou du tableau de bord -->
  <div v-if="!showDeleted && (promotionFilter || inactiveFilter)" class="flex flex-wrap gap-2 -mt-3 mb-5">
    <span v-if="promotionFilter"
          class="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full bg-surface-tint text-primary text-[13px] font-medium">
      Promotion : {{ promotionName || `n°${promotionFilter}` }}
      <button type="button" class="w-6 h-6 rounded-full flex items-center justify-center hover:bg-accent/20"
              aria-label="Retirer le filtre de promotion" @click="promotionFilter = null">
        <Icon name="close" :size="16"/>
      </button>
    </span>
    <span v-if="inactiveFilter"
          class="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full bg-surface-tint text-primary text-[13px] font-medium">
      À relancer
      <button type="button" class="w-6 h-6 rounded-full flex items-center justify-center hover:bg-accent/20"
              aria-label="Retirer le filtre à relancer" @click="inactiveFilter = false">
        <Icon name="close" :size="16"/>
      </button>
    </span>
  </div>

  <div v-if="loading" class="text-[15px] text-muted py-10 text-center">Chargement des utilisateurs...</div>
  <div v-else-if="error" class="text-[15px] text-danger bg-danger/8 rounded-[10px] px-4 py-3">{{ error }}</div>

  <!-- Table -->
  <div v-else class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden">
    <p v-if="rows.length === 0" class="px-5 py-8 text-[15px] text-muted text-center">
      {{ hasActiveFilter ? 'Aucun résultat pour cette recherche.'
        : showDeleted ? 'La corbeille est vide.' : 'Aucun utilisateur à afficher.' }}
    </p>
    <div v-else class="overflow-x-auto">
    <table class="w-full min-w-[760px] text-[14px]">
      <thead>
      <tr class="bg-surface-tint text-[13px] text-ink-soft text-left">
        <th class="px-5 py-3 font-medium">Utilisateur</th>
        <th class="px-5 py-3 font-medium">Rôle</th>
        <th class="px-5 py-3 font-medium">Promotion</th>
        <th class="px-5 py-3 font-medium">Statut</th>
        <th class="px-5 py-3 font-medium">Inscrit le</th>
        <th class="px-5 py-3 font-medium text-right">Actions</th>
      </tr>
      </thead>
      <tbody>
      <tr v-for="u in rows" :key="u.id" class="border-t border-line-soft hover:bg-surface-hover transition-colors">
        <td class="px-5 py-3">
          <div class="flex items-center gap-2.5">
            <Avatar :src="u.avatar" :name="fullName(u)" :size="36"/>
            <div class="min-w-0">
              <span class="text-ink block truncate">{{ fullName(u) }}</span>
              <span class="text-[12px] text-muted">{{ u.email }}</span>
            </div>
          </div>
        </td>
        <td class="px-5 py-3">
          <div class="flex flex-wrap gap-1">
            <StatusChip v-bind="roleChip(u.role)"/>
            <StatusChip v-if="u.owner" label="Propriétaire" variant="primary"/>
          </div>
        </td>
        <td class="px-5 py-3 text-ink-soft">{{ u.promotionName || '-' }}</td>
        <td class="px-5 py-3">
          <StatusChip v-if="showDeleted" label="Supprimé" variant="neutral"/>
          <StatusChip v-else-if="u.pendingActivation" label="Invitation en attente" variant="warning"/>
          <!-- Compte inscrit seul (ou adresse changée) qui n'a pas encore confirmé son
               adresse : il ne peut pas se connecter, l'afficher « Actif » serait trompeur. -->
          <StatusChip v-else-if="u.enabled && u.emailVerified === false" label="Adresse non confirmée"
                      variant="warning"/>
          <span v-else class="flex items-center gap-1.5 text-[13px]"
                :class="u.enabled ? 'text-[#16a34a]' : 'text-muted'">
              <span class="w-2 h-2 rounded-full" :class="u.enabled ? 'bg-[#16a34a]' : 'bg-muted'"></span>
              {{ u.enabled ? 'Actif' : 'Désactivé' }}
            </span>
        </td>
        <td class="px-5 py-3 text-ink-soft">{{ formatDate(u.createdAt, {fallback: '-'}) }}</td>
        <td class="px-5 py-3 text-right">
          <div class="flex items-center justify-end gap-1">
            <template v-if="showDeleted">
              <button class="text-primary text-[13px] font-semibold hover:underline disabled:text-line disabled:no-underline"
                      :disabled="isLocked(u)" @click="restoreUser(u)">Restaurer
              </button>
            </template>
            <template v-else>
              <RouterLink
                :to="`/admin/utilisateurs/${u.id}/apercu`"
                class="text-ink-soft hover:bg-surface-tint p-2 rounded-full transition-colors inline-flex"
                title="Aperçu et progression"
              >
                <Icon name="visibility" :size="18"/>
              </RouterLink>
              <RouterLink
                :to="`/admin/utilisateurs/${u.id}`"
                class="text-ink-soft hover:bg-surface-tint p-2 rounded-full transition-colors inline-flex"
                title="Modifier"
              >
                <Icon name="edit" :size="18"/>
              </RouterLink>
              <button
                class="p-2 rounded-full transition-colors"
                :class="isLocked(u) ? 'text-line cursor-not-allowed' : 'text-ink-soft hover:bg-surface-tint'"
                :disabled="isLocked(u)"
                :title="u.enabled ? 'Désactiver' : 'Activer'"
                @click="toggleEnabled(u)"
              >
                <Icon name="power_settings_new" :size="18"/>
              </button>
              <button
                v-if="auth.isAdmin"
                class="p-2 rounded-full transition-colors"
                :class="isLocked(u) ? 'text-line cursor-not-allowed' : 'text-[#ba1a1a] hover:bg-[#ba1a1a]/8'"
                :disabled="isLocked(u)"
                title="Supprimer"
                @click="askDelete(u)"
              >
                <Icon name="delete" :size="18"/>
              </button>
            </template>
          </div>
        </td>
      </tr>
      </tbody>
    </table>
    </div>

    <Pagination
      :page="page"
      :total-pages="totalPages"
      :total-elements="totalElements"
      item-label="utilisateurs"
      @change="goToPage"
    />
  </div>

  <!-- Modale de confirmation de suppression -->
  <Modal v-if="showDelete" @close="showDelete = false">
    <div class="px-6 pt-6 pb-6 w-full max-w-[420px] text-center">
      <div class="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto mb-4">
        <Icon name="warning" :size="26"/>
      </div>
      <h3 class="text-[18px] font-semibold text-navy mb-2">Supprimer l'utilisateur</h3>
      <p class="text-[14px] text-ink-soft mb-4">
        Confirmez-vous la suppression du compte de <strong>{{ deleting ? fullName(deleting) : '' }}</strong> ? Il pourra
        être restauré depuis la corbeille.
      </p>
      <p v-if="deleteError" class="text-[13px] text-danger mb-4">{{ deleteError }}</p>
      <div class="flex justify-center gap-3">
        <button
          type="button"
          class="h-10 px-4 rounded-[10px] border border-input text-ink text-sm font-semibold hover:bg-surface-tint transition-colors"
          @click="showDelete = false"
        >
          Annuler
        </button>
        <button
          type="button"
          :disabled="removing"
          class="h-10 px-5 rounded-[10px] bg-danger text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
          @click="confirmDelete"
        >
          {{ removing ? 'Suppression...' : 'Supprimer' }}
        </button>
      </div>
    </div>
  </Modal>
</template>
