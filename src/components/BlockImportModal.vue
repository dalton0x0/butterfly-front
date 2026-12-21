<script setup>
// Import d'un bloc depuis une archive ZIP.
//
// La fenêtre explique d'abord ce que contient une archive et propose un modèle : un
// formateur qui n'a jamais exporté de bloc sait ainsi quoi préparer. L'erreur éventuelle
// s'affiche ici, à côté du fichier choisi : rien n'est créé tant que l'archive est invalide.
import {ref} from 'vue'
import {blockService} from '@/services/blockService'
import {saveBlobAs} from '@/utils/download'
import Modal from './Modal.vue'
import Icon from './Icon.vue'

const emit = defineEmits(['close', 'imported'])

const importing = ref(false)
const downloading = ref(false)
const dragging = ref(false)
const error = ref('')

async function downloadTemplate() {
  error.value = ''
  downloading.value = true
  try {
    saveBlobAs(await blockService.downloadImportTemplate(), 'modele-import-bloc.zip')
  } catch (err) {
    error.value = err.message || "Le modèle n'a pas pu être téléchargé."
  } finally {
    downloading.value = false
  }
}

async function importFile(file) {
  if (!file) {
    return
  }
  error.value = ''
  if (!/\.zip$/i.test(file.name)) {
    error.value = "Choisissez une archive .zip : un export de bloc ou le modèle rempli."
    return
  }
  importing.value = true
  try {
    emit('imported', await blockService.importBlock(file))
  } catch (err) {
    error.value = err.message || "L'import a échoué."
  } finally {
    importing.value = false
  }
}

function onDrop(event) {
  dragging.value = false
  importFile(event.dataTransfer?.files?.[0])
}
</script>

<template>
  <Modal size="lg" @close="!importing && emit('close')">
    <div class="px-6 pt-6 pb-6">
      <h3 class="text-[20px] font-semibold text-navy mb-1">Importer un bloc</h3>
      <p class="text-[14px] text-ink-soft mb-4">
        L'import crée un nouveau bloc à partir d'une archive ZIP : un export de bloc, ou le modèle
        rempli. Rien n'est créé si l'archive contient une erreur.
      </p>

      <div class="flex items-start gap-3 bg-surface-tint rounded-[10px] px-4 py-3 mb-5">
        <Icon name="info" :size="20" class="text-primary shrink-0 mt-0.5"/>
        <div class="text-[13px] text-ink-soft flex-1">
          <p class="mb-1">
            Une archive contient <code>butterfly-block.json</code> (modules, ordre, prérequis, quiz) et un
            fichier Markdown par cours ou exercice.
          </p>
          <p>Le modèle est un petit bloc d'exemple, avec un LISEZ-MOI qui explique chaque champ.</p>
        </div>
        <button type="button" :disabled="downloading"
                class="h-9 px-3 rounded-[10px] bg-white border border-input text-primary text-[13px] font-semibold inline-flex items-center gap-1 hover:bg-background shrink-0 disabled:opacity-60"
                @click="downloadTemplate">
          <Icon name="download" :size="16"/>
          {{ downloading ? 'Téléchargement...' : 'Télécharger le modèle' }}
        </button>
      </div>

      <label
        class="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed rounded-2xl px-6 py-8 cursor-pointer transition-colors text-center"
        :class="[dragging ? 'border-primary bg-surface-tint' : 'border-line hover:border-primary', { 'opacity-60 pointer-events-none': importing }]"
        @dragover.prevent="dragging = true"
        @dragleave="dragging = false"
        @drop.prevent="onDrop"
      >
        <Icon name="upload_file" :size="30" class="text-primary"/>
        <span class="text-[14px] font-semibold text-ink">
          {{ importing ? 'Import en cours...' : 'Déposez une archive .zip ou cliquez pour la choisir' }}
        </span>
        <span class="text-[12px] text-muted">10 Mo au plus</span>
        <input type="file" accept=".zip,application/zip" class="sr-only" :disabled="importing"
               @change="importFile($event.target.files[0]); $event.target.value = ''"/>
      </label>

      <p v-if="error" class="text-[13px] text-danger bg-danger/8 rounded-[10px] px-4 py-2.5 mt-4" role="alert">{{ error }}</p>

      <div class="flex justify-end mt-6">
        <button type="button" :disabled="importing"
                class="h-10 px-5 rounded-[10px] border border-line text-ink-soft text-sm font-semibold hover:bg-surface-tint disabled:opacity-60"
                @click="emit('close')">
          Annuler
        </button>
      </div>
    </div>
  </Modal>
</template>
