<script setup>
// Crée plusieurs cours d'un module à partir de fichiers Markdown.
//
// Chaque fichier devient un cours. Le titre est lu dans le fichier et reste modifiable.
// Les cours sont créés un par un, dans l'ordre des noms de fichiers : chaque création
// prend la position suivante du module, l'ordre est donc celui de la liste. Un échec
// n'arrête pas les autres fichiers, il reste affiché avec son motif.
import {computed, ref} from 'vue'
import {courseService} from '@/services/courseService'
import {
  courseErrors,
  courseFromMarkdown,
  isMarkdownFile,
  MAX_MARKDOWN_FILES,
  sortByFileName
} from '@/utils/markdownImport'
import Modal from './Modal.vue'
import Icon from './Icon.vue'

const props = defineProps({
  moduleId: {type: Number, required: true}
})

const emit = defineEmits(['close', 'imported'])

const items = ref([])
const ignored = ref([])
const dragging = ref(false)
const running = ref(false)

const toCreate = computed(() => items.value.filter((item) => item.status !== 'created' && item.errors.length === 0))
const createdCount = computed(() => items.value.filter((item) => item.status === 'created').length)
const finished = computed(() => items.value.length > 0 && toCreate.value.length === 0 && createdCount.value > 0)

async function addFiles(fileList) {
  const files = [...(fileList ?? [])]
  ignored.value = files.filter((file) => !isMarkdownFile(file.name)).map((file) => file.name)

  const read = await Promise.all(files.filter((file) => isMarkdownFile(file.name)).map(async (file) => ({
    ...courseFromMarkdown(file.name, await file.text()),
    status: 'pending',
    message: ''
  })))
  // Un fichier ajouté deux fois remplace le premier : pas de cours en double.
  const byName = new Map(items.value.map((item) => [item.fileName, item]))
  read.forEach((item) => byName.set(item.fileName, item))
  items.value = sortByFileName([...byName.values()]).slice(0, MAX_MARKDOWN_FILES)
}

function onDrop(event) {
  dragging.value = false
  addFiles(event.dataTransfer?.files)
}

function rename(item, value) {
  item.name = value
  item.errors = courseErrors(item)
}

function remove(item) {
  items.value = items.value.filter((candidate) => candidate !== item)
}

async function createAll() {
  running.value = true
  // Un à un et dans l'ordre : chaque cours prend la position suivante du module.
  for (const item of toCreate.value) {
    item.status = 'creating'
    try {
      await courseService.createCourse({
        name: item.name.trim(),
        description: item.description || undefined,
        content: item.content,
        moduleId: props.moduleId
      })
      item.status = 'created'
      item.message = ''
    } catch (err) {
      item.status = 'failed'
      item.message = err.message || 'La création a échoué.'
    }
  }
  running.value = false
  if (createdCount.value > 0) {
    emit('imported', createdCount.value)
  }
}

function sizeLabel(content) {
  return `${content.length.toLocaleString('fr-FR')} caractères`
}
</script>

<template>
  <Modal size="lg" @close="!running && emit('close')">
    <div class="px-6 pt-6 pb-6">
      <h3 class="text-[20px] font-semibold text-navy mb-1">Importer des fichiers Markdown</h3>
      <p class="text-[14px] text-ink-soft mb-5">
        Chaque fichier devient un cours, dans l'ordre des noms de fichiers. Le titre vient du premier
        titre «&nbsp;#&nbsp;» du fichier, sinon de son nom.
      </p>

      <label
        v-if="!running && !finished"
        class="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed rounded-2xl px-6 py-6 cursor-pointer transition-colors text-center"
        :class="dragging ? 'border-primary bg-surface-tint' : 'border-line hover:border-primary'"
        @dragover.prevent="dragging = true"
        @dragleave="dragging = false"
        @drop.prevent="onDrop"
      >
        <Icon name="upload_file" :size="30" class="text-primary"/>
        <span class="text-[14px] font-semibold text-ink">Déposez des fichiers .md ou cliquez pour les choisir</span>
        <span class="text-[12px] text-muted">{{ MAX_MARKDOWN_FILES }} fichiers au plus, 50 000 caractères par cours</span>
        <input type="file" multiple accept=".md,.markdown,.txt,text/markdown,text/plain" class="sr-only"
               @change="addFiles($event.target.files); $event.target.value = ''"/>
      </label>

      <p v-if="ignored.length" class="text-[13px] text-muted mt-3">
        Ignorés, ce ne sont pas des fichiers Markdown : {{ ignored.join(', ') }}.
      </p>

      <ol v-if="items.length" class="mt-4 flex flex-col gap-2 max-h-[45vh] overflow-y-auto pr-1">
        <li v-for="(item, index) in items" :key="item.fileName"
            class="border rounded-[10px] px-3 py-2.5 flex items-start gap-3"
            :class="item.errors.length || item.status === 'failed' ? 'border-danger/40 bg-danger/4' : 'border-line'">
          <span class="w-6 h-6 rounded-full bg-surface-tint text-primary text-[12px] font-semibold flex items-center justify-center shrink-0 mt-1.5">
            {{ index + 1 }}
          </span>
          <div class="flex-1 min-w-0">
            <label :for="`md-import-${index}`" class="sr-only">Titre du cours {{ index + 1 }}</label>
            <input :id="`md-import-${index}`" :value="item.name" :disabled="running || item.status === 'created'"
                   class="w-full h-9 px-2.5 border border-input rounded-[8px] text-[14px] text-ink focus:outline-none focus:border-primary disabled:bg-surface-tint disabled:border-transparent"
                   @input="rename(item, $event.target.value)"/>
            <p class="text-[12px] text-muted mt-1 truncate">{{ item.fileName }} · {{ sizeLabel(item.content) }}</p>
            <p v-for="message in item.errors" :key="message" class="text-[12px] text-danger mt-0.5">{{ message }}</p>
            <p v-if="item.status === 'failed'" class="text-[12px] text-danger mt-0.5">{{ item.message }}</p>
          </div>
          <span class="shrink-0 mt-1.5 text-[13px] font-semibold">
            <span v-if="item.status === 'created'" class="text-success inline-flex items-center gap-1">
              <Icon name="check_circle" :size="18"/> Créé
            </span>
            <span v-else-if="item.status === 'creating'" class="text-muted">Création...</span>
            <button v-else-if="!running" type="button" class="text-muted hover:text-danger p-1 rounded-full"
                    :aria-label="`Retirer ${item.fileName}`" @click="remove(item)">
              <Icon name="close" :size="18"/>
            </button>
          </span>
        </li>
      </ol>

      <p v-if="finished" class="mt-4 text-[14px] font-semibold text-ink flex items-center gap-2">
        <Icon name="check_circle" :size="20" class="text-success"/>
        {{ createdCount }} cours créé{{ createdCount > 1 ? 's' : '' }} dans le module.
      </p>

      <div class="flex justify-end gap-3 mt-6">
        <button type="button" :disabled="running"
                class="h-10 px-5 rounded-[10px] border border-line text-ink-soft text-sm font-semibold hover:bg-surface-tint disabled:opacity-60"
                @click="emit('close')">
          {{ finished || createdCount > 0 ? 'Fermer' : 'Annuler' }}
        </button>
        <button v-if="!finished" type="button" :disabled="toCreate.length === 0 || running"
                class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60"
                @click="createAll">
          {{ running ? 'Création...' : `Créer ${toCreate.length} cours` }}
        </button>
      </div>
    </div>
  </Modal>
</template>
