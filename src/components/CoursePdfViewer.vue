<script setup>
// Support PDF d'un cours, côté lecture : affichage dans la page ou téléchargement.
//
// Le fichier arrive par l'API avec le jeton, sous forme de Blob : un simple lien vers le
// serveur renverrait un 401. Il n'est chargé qu'à la demande, pour ne pas alourdir la page.
import {onBeforeUnmount, ref} from 'vue'
import {courseService} from '@/services/courseService'
import {saveBlobAs} from '@/utils/download'
import {formatFileSize} from '@/utils/upload'
import Icon from './Icon.vue'

const props = defineProps({
  courseId: {type: Number, required: true},
  filename: {type: String, required: true},
  sizeBytes: {type: Number, default: null}
})

const blob = ref(null)
const previewUrl = ref('')
const open = ref(false)
const loading = ref(false)
const error = ref('')

async function loadBlob() {
  if (!blob.value) {
    blob.value = await courseService.downloadPdf(props.courseId)
  }
  return blob.value
}

async function run(action) {
  error.value = ''
  loading.value = true
  try {
    await action()
  } catch (err) {
    error.value = err.message || 'Le PDF n\'a pas pu être chargé.'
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
    const pdf = await loadBlob()
    // Le type est forcé : sans lui, certains navigateurs téléchargent au lieu d'afficher.
    previewUrl.value ||= URL.createObjectURL(new Blob([pdf], {type: 'application/pdf'}))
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
  <section class="border border-line rounded-[12px] mb-8 overflow-hidden print:hidden" aria-label="Support PDF du cours">
    <div class="flex flex-wrap items-center gap-3 px-4 py-3 bg-surface-tint">
      <Icon name="picture_as_pdf" :size="24" class="text-danger shrink-0"/>
      <span class="flex-1 min-w-0">
        <span class="block text-[14px] font-semibold text-ink truncate">Support du cours</span>
        <span class="block text-[12px] text-muted truncate">{{ filename }} · {{ formatFileSize(sizeBytes) }}</span>
      </span>
      <button type="button" :disabled="loading" :aria-expanded="open"
              class="h-9 px-3 rounded-[10px] bg-white border border-input text-primary text-[13px] font-semibold hover:bg-background disabled:opacity-60"
              @click="toggle">
        {{ open ? 'Masquer' : loading ? 'Chargement...' : 'Afficher' }}
      </button>
      <button type="button" :disabled="loading"
              class="h-9 px-3 rounded-[10px] bg-white border border-input text-primary text-[13px] font-semibold inline-flex items-center gap-1 hover:bg-background disabled:opacity-60"
              @click="download">
        <Icon name="download" :size="16"/>
        Télécharger
      </button>
    </div>
    <p v-if="error" class="px-4 py-2 text-[13px] text-danger" role="alert">{{ error }}</p>
    <iframe v-if="open && previewUrl" :src="previewUrl" :title="`Support PDF : ${filename}`"
            class="w-full h-[75vh] border-0 bg-white"></iframe>
  </section>
</template>
