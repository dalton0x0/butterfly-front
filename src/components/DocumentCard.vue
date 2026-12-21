<script setup>
// Carte d'un document à lire : support PDF d'un cours, fichier joint à un exercice.
//
// Le nom du fichier sert de titre ; le libellé (« Support du cours ») et la taille suivent
// en plus discret. Un PDF ou une image s'affichent dans la page, les autres formats se
// téléchargent seulement.
//
// Le fichier arrive par l'API avec le jeton, sous forme de Blob : un simple lien vers le
// serveur renverrait un 401. Il n'est chargé qu'au premier clic, puis gardé pour les
// suivants.
import {computed, onBeforeUnmount, ref} from 'vue'
import {saveBlobAs} from '@/utils/download'
import {fileIcon, previewKind} from '@/utils/fileFormats'
import {formatFileSize} from '@/utils/upload'
import Icon from './Icon.vue'

const props = defineProps({
  filename: {type: String, required: true},
  sizeBytes: {type: Number, default: null},
  // Rôle du document, affiché sous son nom : « Support du cours », « Fichier joint ».
  label: {type: String, default: ''},
  // Charge le fichier : () => Promise<Blob>.
  fetchBlob: {type: Function, required: true}
})

const kind = computed(() => previewKind(props.filename))
const meta = computed(() => [props.label, formatFileSize(props.sizeBytes)].filter(Boolean).join(' · '))

const blob = ref(null)
const previewUrl = ref('')
const open = ref(false)
const loading = ref(false)
const error = ref('')

async function loadBlob() {
  blob.value ??= await props.fetchBlob()
  return blob.value
}

async function run(action) {
  error.value = ''
  loading.value = true
  try {
    await action()
  } catch (err) {
    error.value = err.message || "Le fichier n'a pas pu être chargé."
  } finally {
    loading.value = false
  }
}

function toggle() {
  if (open.value) {
    open.value = false
    return
  }
  run(async () => {
    const file = await loadBlob()
    // Pour un PDF, le type est forcé : sans lui, certains navigateurs téléchargent au lieu
    // d'afficher.
    previewUrl.value ||= URL.createObjectURL(kind.value === 'pdf' ? new Blob([file], {type: 'application/pdf'}) : file)
    open.value = true
  })
}

function download() {
  run(async () => saveBlobAs(await loadBlob(), props.filename))
}

onBeforeUnmount(() => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
  }
})
</script>

<template>
  <section class="border border-line rounded-[12px] overflow-hidden print:hidden" :aria-label="`${label || 'Document'} : ${filename}`">
    <div class="flex flex-wrap items-center gap-3 px-4 py-3 bg-surface-tint">
      <Icon :name="fileIcon(filename)" :size="26" class="shrink-0" :class="kind === 'pdf' ? 'text-danger' : 'text-primary'"/>
      <span class="flex-1 min-w-[180px]">
        <span class="block text-[15px] font-semibold text-ink break-words">{{ filename }}</span>
        <span v-if="meta" class="block text-[12px] text-muted">{{ meta }}</span>
      </span>
      <div class="flex items-center gap-2">
        <button v-if="kind" type="button" :disabled="loading" :aria-expanded="open"
                class="h-9 px-3 rounded-[10px] bg-white border border-input text-primary text-[13px] font-semibold inline-flex items-center gap-1 hover:bg-background disabled:opacity-60"
                @click="toggle">
          <Icon :name="open ? 'visibility_off' : 'visibility'" :size="16"/>
          {{ open ? 'Masquer' : loading ? 'Chargement...' : 'Afficher' }}
        </button>
        <button type="button" :disabled="loading"
                class="h-9 px-3 rounded-[10px] bg-white border border-input text-primary text-[13px] font-semibold inline-flex items-center gap-1 hover:bg-background disabled:opacity-60"
                @click="download">
          <Icon name="download" :size="16"/>
          Télécharger
        </button>
      </div>
    </div>
    <p v-if="error" class="px-4 py-2 text-[13px] text-danger" role="alert">{{ error }}</p>
    <template v-if="open && previewUrl">
      <iframe v-if="kind === 'pdf'" :src="previewUrl" :title="filename" class="w-full h-[75vh] border-0 bg-white"></iframe>
      <div v-else class="bg-white p-4 flex justify-center">
        <img :src="previewUrl" :alt="filename" class="max-w-full max-h-[75vh] object-contain"/>
      </div>
    </template>
  </section>
</template>
