<script setup>
// Import d'utilisateurs depuis un fichier CSV, en quatre étapes :
// 1. choisir le fichier, lu dans le navigateur (séparateur et encodage détectés) ;
// 2. faire correspondre les colonnes aux champs, devinées depuis les en-têtes ;
// 3. vérifier : le serveur applique les règles de la création sans rien créer ;
// 4. importer les lignes valides. Chaque compte reçoit son e-mail d'invitation.
import {computed, onMounted, ref, watch} from 'vue'
import {useAuthStore} from '@/stores/auth'
import {userService} from '@/services/userService'
import {promotionService} from '@/services/promotionService'
import {grantableRoles, roleChip, ROLES} from '@/utils/roles'
import {decodeCsv, parseCsv} from '@/utils/csv'
import {
  buildImportRows,
  guessMapping,
  IMPORT_FIELDS,
  MAX_IMPORT_ROWS,
  mergeReport,
  missingFields,
  templateCsv
} from '@/utils/userImport'
import Breadcrumb from '@/components/Breadcrumb.vue'
import Icon from '@/components/Icon.vue'

// Au-delà, le fichier n'est sûrement pas une liste de comptes.
const MAX_FILE_SIZE = 1024 * 1024

const STEPS = [
  {key: 'file', label: 'Fichier'},
  {key: 'mapping', label: 'Colonnes'},
  {key: 'preview', label: 'Vérification'},
  {key: 'done', label: 'Résultat'}
]

const auth = useAuthStore()

const step = ref('file')
const error = ref('')
const busy = ref(false)
const dragging = ref(false)

const fileName = ref('')
const csv = ref({headers: [], records: []})
const mapping = ref({})
const defaults = ref({role: ROLES.USER, promotionId: null})
const promotions = ref([])
const rows = ref([])
const report = ref([])
const onlyErrors = ref(false)

// Un administrateur ne s'importe pas : il se crée depuis le formulaire, compte par compte.
const roleOptions = computed(() => grantableRoles(auth.role, auth.isOwner).filter((role) => role !== ROLES.ADMIN))
const stepIndex = computed(() => STEPS.findIndex((item) => item.key === step.value))
const missing = computed(() => missingFields(mapping.value))
const firstRecord = computed(() => csv.value.records[0]?.cells ?? [])

const readyRows = computed(() => report.value.filter((row) => row.status === 'READY'))
const createdRows = computed(() => report.value.filter((row) => row.status === 'CREATED'))
const errorRows = computed(() => report.value.filter((row) => row.status === 'ERROR'))
const visibleRows = computed(() => (onlyErrors.value ? errorRows.value : report.value))

// Chaque étape s'affiche depuis le haut : la précédente pouvait être défilée.
watch(step, () => window.scrollTo({top: 0}))

onMounted(async () => {
  try {
    const page = await promotionService.getPromotions({size: 100})
    promotions.value = page.items
  } catch {
    // Sans promotions, la colonne Promotion ne sera pas reconnue : chaque ligne le dira.
    promotions.value = []
  }
})

async function readFile(file) {
  error.value = ''
  if (!file) {
    return
  }
  if (file.size > MAX_FILE_SIZE) {
    error.value = 'Le fichier dépasse 1 Mo.'
    return
  }
  const parsed = parseCsv(decodeCsv(await file.arrayBuffer()))
  if (parsed.headers.length === 0 || parsed.records.length === 0) {
    error.value = 'Le fichier ne contient aucune ligne sous les en-têtes.'
    return
  }
  if (parsed.records.length > MAX_IMPORT_ROWS) {
    error.value = `Le fichier compte ${parsed.records.length} lignes : un import en accepte ${MAX_IMPORT_ROWS} au plus.`
    return
  }
  fileName.value = file.name
  csv.value = parsed
  mapping.value = guessMapping(parsed.headers)
  step.value = 'mapping'
}

function onDrop(event) {
  dragging.value = false
  readFile(event.dataTransfer?.files?.[0])
}

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([templateCsv()], {type: 'text/csv;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'modele-import-utilisateurs.csv'
  link.click()
  URL.revokeObjectURL(url)
}

// Envoie les lignes sans erreur locale. Avec dryRun, le serveur vérifie sans rien créer.
async function send(dryRun) {
  error.value = ''
  const failure = dryRun ? 'La vérification a échoué.' : "L'import a échoué."
  busy.value = true
  try {
    const payloads = rows.value.filter((row) => row.payload).map((row) => row.payload)
    // Sans ligne valide, rien à demander au serveur : toutes les erreurs sont déjà connues.
    return payloads.length > 0 ? await userService.importUsers(payloads, {dryRun}) : null
  } catch (err) {
    error.value = err.message || failure
    return undefined
  } finally {
    busy.value = false
  }
}

async function check() {
  rows.value = buildImportRows(csv.value.records, mapping.value, defaults.value, promotions.value)
  const response = await send(true)
  if (response !== undefined) {
    report.value = mergeReport(rows.value, response)
    onlyErrors.value = false
    step.value = 'preview'
  }
}

async function importReady() {
  // Seules les lignes prêtes à la vérification partent : une ligne en erreur ne doit pas
  // passer parce que la situation a changé entre-temps.
  const readyLines = new Set(readyRows.value.map((row) => row.line))
  rows.value = rows.value.map((row) => (readyLines.has(row.line) ? row : {...row, payload: null}))
  const response = await send(false)
  if (response !== undefined) {
    report.value = mergeReport(rows.value.filter((row) => readyLines.has(row.line)), response)
    step.value = 'done'
  }
}

function restart() {
  step.value = 'file'
  fileName.value = ''
  csv.value = {headers: [], records: []}
  rows.value = []
  report.value = []
  error.value = ''
}

function statusLabel(status) {
  return {READY: 'Prête', CREATED: 'Créé', ERROR: 'Erreur'}[status]
}
</script>

<template>
  <Breadcrumb :items="[{ label: 'Utilisateurs', to: '/admin/utilisateurs' }, { label: 'Importer un CSV' }]"/>

  <div class="max-w-4xl mx-auto">
    <h1 class="text-[30px] font-semibold text-navy mb-2">Importer des utilisateurs</h1>
    <p class="text-ink-soft mb-6">
      Créez plusieurs comptes à partir d'un fichier CSV. Chaque compte reçoit un e-mail d'invitation pour
      choisir son mot de passe.
    </p>

    <!-- Étapes -->
    <ol class="flex items-center gap-2 mb-6 text-[13px]" aria-label="Étapes de l'import">
      <li v-for="(item, index) in STEPS" :key="item.key" class="flex items-center gap-2">
        <span
          class="w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-semibold"
          :class="index < stepIndex ? 'bg-primary text-white' : index === stepIndex ? 'bg-surface-tint text-primary ring-1 ring-primary' : 'bg-surface text-muted border border-line'"
        >
          <Icon v-if="index < stepIndex" name="check" :size="14"/>
          <template v-else>{{ index + 1 }}</template>
        </span>
        <span :class="index === stepIndex ? 'text-ink font-semibold' : 'text-muted'"
              :aria-current="index === stepIndex ? 'step' : undefined">{{ item.label }}</span>
        <span v-if="index < STEPS.length - 1" class="w-6 h-px bg-line mx-1" aria-hidden="true"></span>
      </li>
    </ol>

    <p v-if="error" class="text-[14px] text-danger bg-danger/8 rounded-[10px] px-4 py-2.5 mb-5" role="alert">{{ error }}</p>

    <!-- 1. Fichier -->
    <section v-if="step === 'file'" class="bg-surface rounded-2xl shadow-[var(--shadow-card)] p-6">
      <label
        class="flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-2xl px-6 py-12 cursor-pointer transition-colors text-center"
        :class="dragging ? 'border-primary bg-surface-tint' : 'border-line hover:border-primary'"
        @dragover.prevent="dragging = true"
        @dragleave="dragging = false"
        @drop.prevent="onDrop"
      >
        <Icon name="upload_file" :size="36" class="text-primary"/>
        <span class="text-[15px] font-semibold text-ink">Déposez un fichier CSV ou cliquez pour le choisir</span>
        <span class="text-[13px] text-muted">{{ MAX_IMPORT_ROWS }} lignes au plus, séparées par des virgules ou des points-virgules</span>
        <input type="file" accept=".csv,text/csv" class="sr-only" @change="readFile($event.target.files[0]); $event.target.value = ''"/>
      </label>

      <div class="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[13px] text-ink-soft">
        <p>La première ligne doit contenir les en-têtes : prénom, nom, e-mail, et au besoin rôle et promotion.</p>
        <button type="button" class="text-primary font-semibold inline-flex items-center gap-1 hover:underline shrink-0"
                @click="downloadTemplate">
          <Icon name="download" :size="18"/>
          Télécharger un modèle
        </button>
      </div>
    </section>

    <!-- 2. Colonnes -->
    <section v-else-if="step === 'mapping'" class="bg-surface rounded-2xl shadow-[var(--shadow-card)] p-6">
      <p class="text-[14px] text-ink-soft mb-5">
        <span class="font-semibold text-ink">{{ fileName }}</span> : {{ csv.records.length }} ligne{{ csv.records.length > 1 ? 's' : '' }}.
        Vérifiez la colonne de chaque champ.
      </p>

      <div class="flex flex-col divide-y divide-line">
        <div v-for="field in IMPORT_FIELDS" :key="field.key" class="grid sm:grid-cols-[160px_1fr_1fr] gap-2 sm:gap-4 items-center py-3">
          <label :for="`import-${field.key}`" class="text-[14px] font-semibold text-ink">
            {{ field.label }}<span v-if="field.required" class="text-danger"> *</span>
          </label>
          <select :id="`import-${field.key}`" v-model="mapping[field.key]"
                  class="w-full h-10 px-3 border border-input rounded-[10px] text-[14px] text-ink bg-white">
            <option :value="null">{{ field.required ? 'Choisir une colonne' : 'Ne pas importer' }}</option>
            <option v-for="(header, index) in csv.headers" :key="index" :value="index">{{ header || `Colonne ${index + 1}` }}</option>
          </select>
          <span class="text-[13px] text-muted truncate">
            {{ mapping[field.key] != null ? `Ex. : ${firstRecord[mapping[field.key]] || '(vide)'}` : '' }}
          </span>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-4 mt-5 bg-surface-tint rounded-[10px] p-4">
        <div>
          <label for="import-default-role" class="block text-[12px] font-semibold text-muted uppercase tracking-wide mb-1.5">
            Rôle si la cellule est vide
          </label>
          <select id="import-default-role" v-model="defaults.role"
                  class="w-full h-10 px-3 border border-input rounded-[10px] text-[14px] text-ink bg-white">
            <option v-for="role in roleOptions" :key="role" :value="role">{{ roleChip(role).label }}</option>
          </select>
        </div>
        <div>
          <label for="import-default-promotion" class="block text-[12px] font-semibold text-muted uppercase tracking-wide mb-1.5">
            Promotion des apprenants si la cellule est vide
          </label>
          <select id="import-default-promotion" v-model="defaults.promotionId"
                  class="w-full h-10 px-3 border border-input rounded-[10px] text-[14px] text-ink bg-white">
            <option :value="null">Aucune</option>
            <option v-for="promotion in promotions" :key="promotion.id" :value="promotion.id">{{ promotion.name }}</option>
          </select>
        </div>
      </div>

      <p v-if="missing.length" class="text-[13px] text-danger mt-4">
        Choisissez une colonne pour : {{ missing.join(', ') }}.
      </p>

      <div class="flex justify-end gap-3 mt-6">
        <button type="button" class="h-10 px-5 rounded-[10px] border border-line text-ink-soft text-sm font-semibold hover:bg-surface-tint"
                @click="restart">
          Changer de fichier
        </button>
        <button type="button" :disabled="missing.length > 0 || busy"
                class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60"
                @click="check">
          {{ busy ? 'Vérification...' : `Vérifier ${csv.records.length} ligne${csv.records.length > 1 ? 's' : ''}` }}
        </button>
      </div>
    </section>

    <!-- 3. Vérification et 4. Résultat : même tableau, statuts différents -->
    <section v-else class="bg-surface rounded-2xl shadow-[var(--shadow-card)] p-6">
      <div v-if="step === 'preview'" class="flex flex-wrap items-center gap-3 mb-4">
        <span class="inline-flex items-center gap-1.5 text-[14px] font-semibold text-success">
          <Icon name="check_circle" :size="18"/> {{ readyRows.length }} prête{{ readyRows.length > 1 ? 's' : '' }}
        </span>
        <span v-if="errorRows.length" class="inline-flex items-center gap-1.5 text-[14px] font-semibold text-danger">
          <Icon name="warning" :size="18"/> {{ errorRows.length }} en erreur, ignorée{{ errorRows.length > 1 ? 's' : '' }} à l'import
        </span>
        <label v-if="errorRows.length" class="ml-auto inline-flex items-center gap-2 text-[13px] text-ink-soft">
          <input v-model="onlyErrors" type="checkbox" class="accent-primary"/>
          Erreurs seulement
        </label>
      </div>

      <div v-else class="mb-4">
        <p class="text-[16px] font-semibold text-ink flex items-center gap-2">
          <Icon name="check_circle" :size="22" class="text-success"/>
          {{ createdRows.length }} compte{{ createdRows.length > 1 ? 's' : '' }} créé{{ createdRows.length > 1 ? 's' : '' }}.
          Les invitations sont envoyées.
        </p>
        <p v-if="errorRows.length" class="text-[14px] text-danger mt-1">
          {{ errorRows.length }} ligne{{ errorRows.length > 1 ? 's' : '' }} n'{{ errorRows.length > 1 ? 'ont' : 'a' }} pas pu être
          importée{{ errorRows.length > 1 ? 's' : '' }} : voir ci-dessous.
        </p>
      </div>

      <div class="overflow-x-auto border border-line rounded-[10px]">
        <table class="w-full text-[14px]">
          <thead class="bg-surface-tint text-left text-[12px] uppercase tracking-wide text-muted">
            <tr>
              <th class="px-3 py-2 font-semibold w-16">Ligne</th>
              <th class="px-3 py-2 font-semibold">Nom</th>
              <th class="px-3 py-2 font-semibold">E-mail</th>
              <th class="px-3 py-2 font-semibold">Rôle</th>
              <th class="px-3 py-2 font-semibold">Statut</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="row in visibleRows" :key="row.line" :class="row.status === 'ERROR' ? 'bg-danger/4' : ''">
              <td class="px-3 py-2 text-muted tabular-nums">{{ row.line }}</td>
              <td class="px-3 py-2 text-ink">
                <RouterLink v-if="row.userId" :to="`/admin/utilisateurs/${row.userId}`" class="text-primary hover:underline">
                  {{ row.name || '(sans nom)' }}
                </RouterLink>
                <template v-else>{{ row.name || '(sans nom)' }}</template>
              </td>
              <td class="px-3 py-2 text-ink-soft">{{ row.email || '(vide)' }}</td>
              <td class="px-3 py-2 text-ink-soft">{{ row.role ? roleChip(row.role).label : '' }}</td>
              <td class="px-3 py-2">
                <span v-if="row.status !== 'ERROR'" class="text-success font-semibold">{{ statusLabel(row.status) }}</span>
                <ul v-else class="text-danger text-[13px] flex flex-col gap-0.5">
                  <li v-for="message in row.errors" :key="message">{{ message }}</li>
                </ul>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6">
        <template v-if="step === 'preview'">
          <button type="button" class="h-10 px-5 rounded-[10px] border border-line text-ink-soft text-sm font-semibold hover:bg-surface-tint"
                  @click="step = 'mapping'">
            Modifier les colonnes
          </button>
          <button type="button" :disabled="readyRows.length === 0 || busy"
                  class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60"
                  @click="importReady">
            {{ busy ? 'Import...' : `Importer ${readyRows.length} utilisateur${readyRows.length > 1 ? 's' : ''}` }}
          </button>
        </template>
        <template v-else>
          <button type="button" class="h-10 px-5 rounded-[10px] border border-line text-ink-soft text-sm font-semibold hover:bg-surface-tint"
                  @click="restart">
            Importer un autre fichier
          </button>
          <RouterLink to="/admin/utilisateurs"
                      class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:opacity-90 inline-flex items-center justify-center">
            Voir les utilisateurs
          </RouterLink>
        </template>
      </div>
    </section>
  </div>
</template>
