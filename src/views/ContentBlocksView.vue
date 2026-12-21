<script setup>
// Espace formateur, gestion de contenu : les blocs.
// Un formateur ne voit et ne gère que ses blocs assignés (filtrage côté back).
// GET /api/blocks (liste), POST/PUT/DELETE /api/blocks (CRUD, ADMIN/TEACHER).
// Un bloc informatif (règlement, livret d'accueil) est visible par tous les comptes et
// n'a pas de progression. Seuls l'administrateur et le gestionnaire le gèrent.
import {computed, onMounted, reactive, ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useAsyncTask} from '@/composables/useAsyncTask'
import {blockService} from '@/services/blockService'
import {settingsService} from '@/services/settingsService'
import {useAuthStore} from '@/stores/auth'
import {mediaService, MEDIA_USAGE} from '@/services/mediaService'
import {ALLOWED_IMAGE_ACCEPT, mediaUrl, validateImageFile} from '@/utils/media'
import Icon from '@/components/Icon.vue'
import BlockCover from '@/components/BlockCover.vue'
import Modal from '@/components/Modal.vue'

const auth = useAuthStore()

const {loading, error, run} = useAsyncTask('Impossible de charger les blocs.', {loadingFromStart: true})
const blocks = ref([])
const success = ref('')
const router = useRouter()
const importing = ref(false)
const importError = ref('')

// Gestion des blocs réservée à l'administration : un formateur ne crée plus de bloc et ne
// modifie plus leur fiche ni leurs prérequis. Le serveur refuse de toute façon, l'interface
// évite seulement de proposer des boutons qui échoueraient.
const blockManagementRestricted = ref(false)
const canManageBlocks = computed(() => auth.hasGlobalScope || !blockManagementRestricted.value)

// Le back renvoie aussi les blocs informatifs au formateur, car il peut les lire.
// Il ne peut pas les modifier : on les retire de son espace de gestion.
const manageableBlocks = computed(() =>
  auth.hasGlobalScope ? blocks.value : blocks.value.filter((b) => !b.informational)
)

// Administration : la barre latérale sépare les blocs pédagogiques (?type=pedagogiques)
// des blocs informatifs (?type=informatifs). Sans paramètre, tous les blocs s'affichent.
const route = useRoute()
const BLOCK_KINDS = {
  pedagogiques: {title: 'Blocs pédagogiques', empty: 'Aucun bloc pédagogique.', informational: false},
  informatifs: {title: 'Blocs informatifs', empty: 'Aucun bloc informatif.', informational: true}
}
const kind = computed(() => (auth.hasGlobalScope ? BLOCK_KINDS[route.query.type] : undefined))
const shownBlocks = computed(() => kind.value
  ? manageableBlocks.value.filter((b) => Boolean(b.informational) === kind.value.informational)
  : manageableBlocks.value)

// Formulaire (création / modification)
const showForm = ref(false)
const editingId = ref(null) // null = création
const form = reactive({name: '', description: '', cover: '', informational: false})
// Etat enregistré du bloc modifié : sert à prévenir quand on le convertit en informatif.
const wasInformational = ref(false)
const formError = ref('')
const saving = ref(false)

// Suppression
const showDelete = ref(false)
const deleting = ref(null)
const deleteError = ref('')
const removing = ref(false)

// Upload de la cover
const coverInput = ref(null)
const uploadingCover = ref(false)
const coverError = ref('')

// URL d'une cover uploadée dans cette session mais pas encore enregistrée.
// Permet de supprimer le fichier transitoire si on le remplace ou si on annule.
const pendingCover = ref(null)

function openCoverPicker() {
  coverInput.value?.click()
}

async function onCoverSelected(event) {
  const file = (event.target.files || [])[0]
  event.target.value = ''
  if (!file) {
    return
  }
  const validationError = validateImageFile(file)
  if (validationError) {
    coverError.value = validationError
    return
  }
  coverError.value = ''
  uploadingCover.value = true
  try {
    const media = await mediaService.uploadImage(file, MEDIA_USAGE.COVER)
    // On remplace : l'ancienne image transitoire (jamais enregistrée) devient orpheline.
    if (pendingCover.value) {
      await mediaService.deleteMedia(pendingCover.value)
    }
    pendingCover.value = media.url
    form.cover = media.url
  } catch (err) {
    coverError.value = err.message || "L'envoi de l'image a échoué."
  } finally {
    uploadingCover.value = false
  }
}

function removeCover() {
  // Si la cover affichée est une image transitoire de cette session, on supprime son fichier.
  if (pendingCover.value && form.cover === pendingCover.value) {
    mediaService.deleteMedia(pendingCover.value)
    pendingCover.value = null
  }
  form.cover = ''
}

const formTitle = computed(() => (editingId.value ? 'Modifier le bloc' : 'Nouveau bloc'))

function openCreate() {
  editingId.value = null
  form.name = ''
  form.description = ''
  form.cover = ''
  // Depuis la liste des blocs informatifs, un nouveau bloc l'est par défaut.
  form.informational = Boolean(kind.value?.informational)
  wasInformational.value = false
  pendingCover.value = null
  formError.value = ''
  coverError.value = ''
  showForm.value = true
}

function openEdit(block) {
  editingId.value = block.id
  form.name = block.name || ''
  form.description = block.description || ''
  form.cover = block.cover || ''
  form.informational = Boolean(block.informational)
  wasInformational.value = form.informational
  pendingCover.value = null
  formError.value = ''
  coverError.value = ''
  showForm.value = true
}

function closeForm() {
  // Annulation : on supprime la cover transitoire qui n'a jamais été enregistrée.
  if (pendingCover.value) {
    mediaService.deleteMedia(pendingCover.value)
    pendingCover.value = null
  }
  showForm.value = false
}

async function save() {
  formError.value = ''
  const name = form.name.trim()
  if (name.length < 2 || name.length > 100) {
    formError.value = 'Le nom doit contenir entre 2 et 100 caractères.'
    return
  }
  if (form.description && form.description.length > 500) {
    formError.value = 'La description ne doit pas dépasser 500 caractères.'
    return
  }
  saving.value = true
  try {
    const payload = {
      name,
      description: form.description.trim() || null,
      cover: form.cover.trim() || null
    }
    // Un formateur n'envoie pas l'état : le back le laisse alors inchangé.
    if (auth.hasGlobalScope) {
      payload.informational = form.informational
    }
    if (editingId.value) {
      await blockService.updateBlock(editingId.value, payload)
      success.value = 'Bloc modifié avec succès.'
    } else {
      await blockService.createBlock(payload)
      success.value = 'Bloc créé avec succès.'
    }
    // La cover est désormais persistée (ou retirée) : plus un fichier transitoire.
    pendingCover.value = null
    showForm.value = false
    await load()
  } catch (err) {
    formError.value = err.message || "L'enregistrement a échoué."
  } finally {
    saving.value = false
  }
}

function openDelete(block) {
  deleting.value = block
  deleteError.value = ''
  showDelete.value = true
}

async function confirmDelete() {
  deleteError.value = ''
  removing.value = true
  try {
    await blockService.deleteBlock(deleting.value.id)
    success.value = 'Bloc supprimé.'
    showDelete.value = false
    deleting.value = null
    await load()
  } catch (err) {
    deleteError.value = err.message || 'La suppression a échoué.'
  } finally {
    removing.value = false
  }
}

// Prérequis de bloc : un bloc peut exiger que d'autres blocs soient entièrement terminés.
const showPrereq = ref(false)
const prereqBlock = ref(null)
const prereqSelected = ref(new Set())
const prereqError = ref('')
const loadingPrereq = ref(false)
const savingPrereq = ref(false)

// Un bloc informatif n'est jamais terminé : il ne peut pas servir de prérequis.
const prereqCandidates = computed(() =>
  manageableBlocks.value.filter((b) => b.id !== prereqBlock.value?.id && !b.informational)
)

async function openPrereq(block) {
  prereqBlock.value = block
  prereqError.value = ''
  prereqSelected.value = new Set()
  showPrereq.value = true
  loadingPrereq.value = true
  try {
    const current = await blockService.getPrerequisites(block.id)
    prereqSelected.value = new Set(current.map((p) => p.id))
  } catch (err) {
    prereqError.value = err.message || 'Impossible de charger les prérequis.'
  } finally {
    loadingPrereq.value = false
  }
}

function togglePrereq(id) {
  const set = new Set(prereqSelected.value)
  if (set.has(id)) {
    set.delete(id)
  } else {
    set.add(id)
  }
  prereqSelected.value = set
}

async function savePrereq() {
  prereqError.value = ''
  savingPrereq.value = true
  try {
    await blockService.updatePrerequisites(prereqBlock.value.id, [...prereqSelected.value])
    success.value = 'Prérequis mis à jour.'
    showPrereq.value = false
  } catch (err) {
    prereqError.value = err.message || 'La mise à jour des prérequis a échoué.'
  } finally {
    savingPrereq.value = false
  }
}

function load() {
  return run(async () => {
    const [page, settings] = await Promise.all([
      blockService.getBlocks({size: 100}),
      auth.hasGlobalScope ? null : settingsService.getSettings()
    ])
    blocks.value = page.items
    blockManagementRestricted.value = Boolean(settings?.blockCreationRestricted)
  })
}

// Un bloc exporté devient un nouveau bloc. En cas d'erreur, le serveur ne crée rien et
// explique ce qui ne va pas dans l'archive.
async function importBlock(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) {
    return
  }
  importError.value = ''
  importing.value = true
  try {
    const created = await blockService.importBlock(file)
    router.push(`/formateur/contenus/blocs/${created.id}`)
  } catch (err) {
    importError.value = err.message || "L'import a échoué."
  } finally {
    importing.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
    <h1 class="text-[30px] font-semibold text-navy">{{ kind?.title ?? 'Contenus - Mes blocs' }}</h1>
    <div v-if="canManageBlocks" class="flex items-center gap-2 self-start">
      <label
        class="h-10 px-4 rounded-[10px] border border-input bg-surface text-primary text-sm font-semibold flex items-center gap-2 hover:bg-surface-tint transition-colors cursor-pointer"
        :class="{ 'opacity-60 pointer-events-none': importing }"
        title="Créer un bloc depuis une archive exportée"
      >
        <Icon name="upload" :size="18"/>
        {{ importing ? 'Import...' : 'Importer un bloc' }}
        <input type="file" accept=".zip,application/zip" class="sr-only" :disabled="importing" @change="importBlock"/>
      </label>
      <button
        class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity"
        @click="openCreate"
      >
        <Icon name="add" :size="18"/>
        Nouveau bloc
      </button>
    </div>
  </div>

  <p v-if="!canManageBlocks" class="text-[14px] text-ink-soft bg-surface-tint rounded-[10px] px-4 py-2.5 mb-5">
    Les blocs sont créés et modifiés par l'administration. Vous gérez le contenu des blocs qui vous sont confiés.
  </p>
  <p v-if="success" class="text-[14px] text-success bg-success/10 rounded-[10px] px-4 py-2.5 mb-5">{{ success }}</p>
  <p v-if="importError" class="text-[14px] text-danger bg-danger/8 rounded-[10px] px-4 py-2.5 mb-5" role="alert">{{ importError }}</p>

  <div v-if="loading" class="text-[15px] text-muted py-10 text-center">Chargement des blocs...</div>
  <div v-else-if="error" class="text-[15px] text-danger bg-danger/8 rounded-[10px] px-4 py-3">{{ error }}</div>
  <div v-else-if="kind && shownBlocks.length === 0" class="text-[15px] text-muted py-10 text-center">
    {{ kind.empty }}
  </div>
  <div v-else-if="shownBlocks.length === 0" class="text-[15px] text-muted py-10 text-center">
    {{ canManageBlocks
      ? 'Aucun bloc assigné. Créez un bloc ou demandez à un administrateur de vous en assigner un.'
      : 'Aucun bloc assigné. Demandez à un administrateur de vous en assigner un.' }}
  </div>

  <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
    <div
      v-for="block in shownBlocks"
      :key="block.id"
      class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden flex flex-col"
    >
      <div class="h-[200px]">
        <img v-if="block.cover" :src="mediaUrl(block.cover)" loading="lazy" :alt="block.name" class="w-full h-[200px] object-cover"/>
        <BlockCover v-else :height="200"/>
      </div>
      <div class="p-5 flex flex-col gap-2 flex-1">
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-[17px] font-semibold text-navy">{{ block.name }}</h3>
          <span
            v-if="block.informational"
            class="shrink-0 text-[12px] font-semibold text-primary bg-surface-tint rounded-full px-2.5 py-0.5"
          >Informatif</span>
        </div>
        <p class="text-[13px] text-ink-soft line-clamp-2 flex-1">{{ block.description || 'Aucune description.' }}</p>
        <div class="flex items-center gap-2 pt-2">
          <RouterLink
            :to="`/formateur/contenus/blocs/${block.id}`"
            class="h-9 px-3 rounded-[10px] bg-primary text-white text-sm font-semibold flex items-center gap-1.5 hover:opacity-90 transition-opacity"
          >
            <Icon name="folder_open" :size="16"/>
            Gérer le contenu
          </RouterLink>
          <button
            v-if="canManageBlocks"
            class="h-9 w-9 rounded-[10px] border border-input text-primary flex items-center justify-center hover:bg-surface-tint transition-colors"
            aria-label="Modifier"
            @click="openEdit(block)"
          >
            <Icon name="edit" :size="16"/>
          </button>
          <button
            v-if="canManageBlocks && !block.informational"
            class="h-9 w-9 rounded-[10px] border border-input text-primary flex items-center justify-center hover:bg-surface-tint transition-colors"
            aria-label="Prérequis"
            title="Blocs prérequis"
            @click="openPrereq(block)"
          >
            <Icon name="lock" :size="16"/>
          </button>
          <!-- Membres : l'assignation reste réservée à l'administrateur et au gestionnaire. -->
          <RouterLink
            v-if="auth.hasGlobalScope && !block.informational"
            :to="`/admin/blocs/${block.id}/membres`"
            class="h-9 w-9 rounded-[10px] border border-input text-primary flex items-center justify-center hover:bg-surface-tint transition-colors"
            aria-label="Membres"
            title="Apprenants et formateurs du bloc"
          >
            <Icon name="group" :size="16"/>
          </RouterLink>
          <!-- Supprimer un bloc est réservé à l'administrateur : il peut être partagé
               par plusieurs formateurs et apprenants. -->
          <button
            v-if="auth.isAdmin"
            class="h-9 w-9 rounded-[10px] border border-danger text-danger flex items-center justify-center hover:bg-danger/8 transition-colors"
            aria-label="Supprimer"
            @click="openDelete(block)"
          >
            <Icon name="delete" :size="16"/>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Modale formulaire (création / modification) -->
  <Modal v-if="showForm" @close="closeForm">
    <div class="px-6 pt-6 pb-6 w-full max-w-[480px]">
      <h3 class="text-[20px] font-semibold text-navy mb-5">{{ formTitle }}</h3>

      <div class="flex flex-col gap-4">
        <div>
          <label class="block text-[13px] font-medium text-ink-soft mb-1.5" for="content-blocks-name">Nom du bloc</label>
          <input id="content-blocks-name"
            v-model="form.name"
            type="text"
            maxlength="100"
            placeholder="Ex : Administration système"
            class="w-full h-10 px-3 border border-input rounded-[10px] text-[14px] text-ink focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
          />
        </div>

        <div>
          <label class="block text-[13px] font-medium text-ink-soft mb-1.5" for="content-blocks-description">Description (facultative)</label>
          <textarea id="content-blocks-description"
            v-model="form.description"
            rows="3"
            maxlength="500"
            placeholder="Décrivez le bloc de compétences..."
            class="w-full border border-input rounded-[10px] px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors resize-none"
          ></textarea>
        </div>

        <div>
          <label for="content-blocks-cover" class="block text-[13px] font-medium text-ink-soft mb-1.5">Image de
            couverture (facultative)</label>
          <input
            id="content-blocks-cover"
            ref="coverInput"
            type="file"
            :accept="ALLOWED_IMAGE_ACCEPT"
            class="hidden"
            @change="onCoverSelected"
          />
          <div v-if="form.cover" class="mb-2 rounded-[10px] overflow-hidden border border-line">
            <img :src="mediaUrl(form.cover)" alt="Aperçu de la couverture" class="w-full h-[200px] object-cover"/>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="uploadingCover"
              class="h-10 px-4 rounded-[10px] border border-input text-primary text-sm font-semibold flex items-center gap-2 hover:bg-surface-tint transition-colors disabled:opacity-60"
              @click="openCoverPicker"
            >
              <Icon name="upload" :size="16"/>
              {{ uploadingCover ? 'Envoi...' : (form.cover ? "Changer l'image" : 'Choisir une image') }}
            </button>
            <button
              v-if="form.cover"
              type="button"
              class="h-10 px-3 rounded-[10px] border border-danger text-danger text-sm font-semibold hover:bg-danger/8 transition-colors"
              @click="removeCover"
            >
              Retirer
            </button>
          </div>
          <p class="text-[12px] text-muted mt-1">PNG, JPEG, WebP ou GIF, 5 Mo maximum.</p>
          <p v-if="coverError" class="text-[12px] text-danger mt-1">{{ coverError }}</p>
        </div>

        <div v-if="auth.hasGlobalScope">
          <label for="content-blocks-informational" class="flex items-start gap-3 cursor-pointer">
            <input
              id="content-blocks-informational"
              v-model="form.informational"
              type="checkbox"
              class="w-4 h-4 mt-0.5 accent-[var(--color-primary)]"
            />
            <span>
              <span class="block text-[14px] font-medium text-ink">Bloc informatif</span>
              <span class="block text-[12px] text-muted">
                Visible par tous les comptes, sans progression. Il ne contient que des cours.
              </span>
            </span>
          </label>
          <p v-if="form.informational && editingId && !wasInformational"
             class="text-[12px] text-ink bg-warning/15 rounded-[10px] px-3 py-2 mt-2">
            Les assignations de ce bloc seront retirées. Il ne doit contenir ni exercice, ni quiz, ni prérequis.
          </p>
        </div>

        <p v-if="formError" class="text-[13px] text-danger">{{ formError }}</p>

        <div class="flex justify-end gap-3 mt-1">
          <button
            type="button"
            class="h-10 px-4 rounded-[10px] border border-input text-ink text-sm font-semibold hover:bg-surface-tint transition-colors"
            @click="closeForm"
          >
            Annuler
          </button>
          <button
            type="button"
            :disabled="saving"
            class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
            @click="save"
          >
            {{ saving ? 'Enregistrement...' : 'Enregistrer' }}
          </button>
        </div>
      </div>
    </div>
  </Modal>

  <!-- Modale prérequis -->
  <Modal v-if="showPrereq" @close="showPrereq = false">
    <div class="px-6 pt-6 pb-6 w-full max-w-[480px]">
      <h3 class="text-[20px] font-semibold text-navy mb-1">Blocs prérequis</h3>
      <p class="text-[14px] text-ink-soft mb-1">{{ prereqBlock?.name }}</p>
      <p class="text-[13px] text-muted mb-4">
        Les blocs sélectionnés devront être entièrement terminés pour débloquer ce bloc.
      </p>

      <div v-if="loadingPrereq" class="text-[14px] text-muted py-4 text-center">Chargement...</div>
      <template v-else>
        <p v-if="prereqCandidates.length === 0" class="text-[14px] text-muted mb-4">
          Aucun autre bloc disponible comme prérequis.
        </p>
        <div v-else class="flex flex-col gap-2 mb-4 max-h-[320px] overflow-y-auto">
          <label
            v-for="candidate in prereqCandidates"
            :key="candidate.id"
            :for="`content-blocks-prereq-${candidate.id}`"
            class="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors"
            :class="prereqSelected.has(candidate.id) ? 'bg-accent/15' : 'bg-background hover:bg-surface-tint'"
          >
            <input
              :id="`content-blocks-prereq-${candidate.id}`"
              type="checkbox"
              class="w-4 h-4 accent-[var(--color-primary)]"
              :checked="prereqSelected.has(candidate.id)"
              @change="togglePrereq(candidate.id)"
            />
            <span class="text-[14px] text-ink">{{ candidate.name }}</span>
          </label>
        </div>

        <p v-if="prereqError" class="text-[13px] text-danger mb-3">{{ prereqError }}</p>

        <div class="flex justify-end gap-3">
          <button type="button"
                  class="h-10 px-4 rounded-[10px] border border-input text-ink text-sm font-semibold hover:bg-surface-tint transition-colors"
                  @click="showPrereq = false">
            Annuler
          </button>
          <button type="button" :disabled="savingPrereq"
                  class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
                  @click="savePrereq">
            {{ savingPrereq ? 'Enregistrement...' : 'Enregistrer' }}
          </button>
        </div>
      </template>
    </div>
  </Modal>

  <!-- Modale de confirmation de suppression -->
  <Modal v-if="showDelete" @close="showDelete = false">
    <div class="px-6 pt-6 pb-6 w-full max-w-[420px] text-center">
      <div class="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto mb-4">
        <Icon name="warning" :size="26"/>
      </div>
      <h3 class="text-[18px] font-semibold text-navy mb-2">Supprimer le bloc</h3>
      <p class="text-[14px] text-ink-soft mb-4">
        Confirmez-vous la suppression du bloc <strong>{{ deleting?.name }}</strong> ? Cette action est irréversible.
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
