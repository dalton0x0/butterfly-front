<script setup>
// Support PDF d'un cours, dans l'éditeur du formateur.
//
// En modification, le fichier part dès qu'il est choisi. En création, le cours n'existe pas
// encore : le fichier est gardé de côté et le parent appelle uploadPending() après
// l'enregistrement, comme pour les pièces jointes d'un exercice.
import {ref, watch} from 'vue'
import {courseService} from '@/services/courseService'
import {coursePdfError} from '@/utils/coursePdf'
import {formatFileSize} from '@/utils/upload'
import Icon from './Icon.vue'

const props = defineProps({
  // null en création.
  courseId: {type: Number, default: null},
  filename: {type: String, default: null},
  sizeBytes: {type: Number, default: null}
})

const current = ref(null)
const pending = ref(null)
const busy = ref(false)
const error = ref('')
const input = ref(null)

watch(() => [props.filename, props.sizeBytes], ([filename, size]) => {
  current.value = filename ? {filename, size} : null
}, {immediate: true})

function show(course) {
  current.value = course.pdfFilename ? {filename: course.pdfFilename, size: course.pdfSizeBytes} : null
}

async function choose(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  error.value = coursePdfError(file)
  if (!file || error.value) {
    return
  }
  if (!props.courseId) {
    pending.value = file
    current.value = {filename: file.name, size: file.size}
    return
  }
  busy.value = true
  try {
    show(await courseService.uploadPdf(props.courseId, file))
  } catch (err) {
    error.value = err.message || "L'envoi du PDF a échoué."
  } finally {
    busy.value = false
  }
}

async function remove() {
  error.value = ''
  if (pending.value || !props.courseId) {
    pending.value = null
    current.value = null
    return
  }
  busy.value = true
  try {
    show(await courseService.removePdf(props.courseId))
  } catch (err) {
    error.value = err.message || 'Le retrait du PDF a échoué.'
  } finally {
    busy.value = false
  }
}

defineExpose({
  /**
   * Envoie le fichier gardé en création, une fois le cours enregistré.
   * Lève l'erreur du serveur : le parent décide quoi afficher.
   */
  async uploadPending(courseId) {
    if (!pending.value) {
      return
    }
    await courseService.uploadPdf(courseId, pending.value)
    pending.value = null
  }
})
</script>

<template>
  <div>
    <p class="block text-[13px] font-medium text-ink-soft mb-1.5">Support PDF <span class="text-muted">(facultatif)</span></p>

    <div v-if="current" class="flex items-center gap-3 border border-line rounded-[10px] px-3 py-2.5">
      <Icon name="picture_as_pdf" :size="22" class="text-danger shrink-0"/>
      <span class="flex-1 min-w-0">
        <span class="block text-[14px] text-ink truncate">{{ current.filename }}</span>
        <span class="block text-[12px] text-muted">
          {{ formatFileSize(current.size) }}{{ pending ? ' · envoyé à l\'enregistrement du cours' : '' }}
        </span>
      </span>
      <button type="button" :disabled="busy"
              class="h-9 px-3 rounded-[10px] border border-input text-primary text-[13px] font-semibold hover:bg-surface-tint disabled:opacity-60"
              @click="input.click()">
        Remplacer
      </button>
      <button type="button" :disabled="busy"
              class="h-9 px-3 rounded-[10px] border border-danger text-danger text-[13px] font-semibold hover:bg-danger/8 disabled:opacity-60"
              @click="remove">
        Retirer
      </button>
    </div>

    <button v-else type="button" :disabled="busy"
            class="h-10 px-4 rounded-[10px] border border-input text-primary text-sm font-semibold flex items-center gap-2 hover:bg-surface-tint transition-colors disabled:opacity-60"
            @click="input.click()">
      <Icon name="upload" :size="16"/>
      {{ busy ? 'Envoi...' : 'Joindre un PDF' }}
    </button>

    <input ref="input" type="file" accept=".pdf,application/pdf" class="sr-only" tabindex="-1" aria-hidden="true" @change="choose"/>
    <p class="text-[12px] text-muted mt-1">Un support existant (diaporama, polycopié) que l'apprenant pourra lire ou
      télécharger, en plus du contenu. 10 Mo maximum.</p>
    <p v-if="error" class="text-[12px] text-danger mt-1" role="alert">{{ error }}</p>
  </div>
</template>
