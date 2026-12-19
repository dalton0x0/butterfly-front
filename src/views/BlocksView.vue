<script setup>
// Catalogue des blocs : cartes avec cover et progression.
// Les blocs viennent de GET /api/blocks, la progression de chaque bloc vient
// de GET /api/users/me/blocks (fusionnée par blockId). Le statut affiché est
// dérivé du pourcentage de progression. Un bloc verrouillé affiche ce qui reste à terminer.
import {computed, onMounted, ref} from 'vue'
import {useAsyncTask} from '@/composables/useAsyncTask'
import {useLockReasons} from '@/composables/useLockReasons'
import {blockService} from '@/services/blockService'
import {progressService} from '@/services/progressService'
import Icon from '@/components/Icon.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import StatusChip from '@/components/StatusChip.vue'
import BlockCover from '@/components/BlockCover.vue'
import {mediaUrl} from '@/utils/media'
import Breadcrumb from '@/components/Breadcrumb.vue'

const {loading, error, run} = useAsyncTask('Impossible de charger les blocs.', {loadingFromStart: true})
const blocks = ref([])
const lockReasons = useLockReasons()

// Statut dérivé de la progression : terminé, en cours, ou à commencer.
function blockStatus(block) {
  const percent = block.summary?.overallPercent
  if (percent == null) {
    return 'unknown'
  }
  if (percent >= 100) {
    return 'done'
  }
  return percent > 0 ? 'in_progress' : 'todo'
}

function progressOf(block) {
  return Math.round(block.summary?.overallPercent ?? 0)
}

function statusChip(block) {
  if (block.informational) {
    return {label: 'Informatif', variant: 'primary', icon: 'info'}
  }
  if (block.locked) {
    return {label: 'Verrouillé', variant: 'neutral', icon: 'lock'}
  }
  const status = blockStatus(block)
  if (status === 'done') {
    return {label: 'Terminé', variant: 'success', icon: 'check_circle'}
  }
  if (status === 'in_progress') {
    return {label: 'En cours', variant: 'primary', icon: 'schedule'}
  }
  return null
}

function actionLabel(block) {
  if (block.informational) {
    return 'Lire'
  }
  if (block.locked) {
    return 'Verrouillé'
  }
  const status = blockStatus(block)
  if (status === 'done') {
    return 'Revoir'
  }
  if (status === 'in_progress') {
    return 'Continuer'
  }
  if (status === 'todo') {
    return 'Commencer'
  }
  return 'Voir'
}

const filter = ref('all')
const filters = [
  {key: 'all', label: 'Tous'},
  {key: 'in_progress', label: 'En cours'},
  {key: 'done', label: 'Terminés'}
]
const filtered = computed(() => {
  if (filter.value === 'all') {
    return blocks.value
  }
  return blocks.value.filter((block) => blockStatus(block) === filter.value)
})

function load() {
  return run(async () => {
    // La progression peut être vide (ex : formateur non inscrit) : on tolère l'absence.
    const [page, summaries] = await Promise.all([
      blockService.getBlocks({size: 100}),
      progressService.getMyBlocks().catch(() => [])
    ])
    const summaryByBlockId = new Map((summaries || []).map((summary) => [summary.blockId, summary]))
    blocks.value = page.items.map((block) => ({
      ...block,
      summary: summaryByBlockId.get(block.id) || null
    }))
    if (blocks.value.some((block) => block.locked)) {
      await lockReasons.load()
    }
  })
}

onMounted(load)
</script>

<template>
  <Breadcrumb :items="[{ label: 'Accueil', to: '/' }, { label: 'Mes blocs' }]"/>

  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
    <h1 class="text-[30px] font-semibold text-navy">Mes blocs de compétences</h1>
    <div class="inline-flex bg-surface rounded-full p-1 shadow-[var(--shadow-card)]">
      <button
        v-for="f in filters"
        :key="f.key"
        class="px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
        :class="filter === f.key ? 'bg-primary text-white' : 'text-ink-soft hover:text-ink'"
        @click="filter = f.key"
      >
        {{ f.label }}
      </button>
    </div>
  </div>

  <!-- Chargement -->
  <div v-if="loading" class="text-[15px] text-muted py-10 text-center">Chargement des blocs...</div>

  <!-- Erreur -->
  <div v-else-if="error" class="text-[15px] text-danger bg-danger/8 rounded-[10px] px-4 py-3">{{ error }}</div>

  <!-- Vide -->
  <div v-else-if="filtered.length === 0" class="text-[15px] text-muted py-10 text-center">Aucun bloc à afficher.</div>

  <!-- Liste -->
  <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
    <RouterLink
      v-for="block in filtered"
      :key="block.id"
      :to="`/blocs/${block.id}`"
      class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden flex flex-col transition-all hover:shadow-md"
    >
      <div class="relative">
        <img v-if="block.cover" :src="mediaUrl(block.cover)" loading="lazy" :alt="block.name"
             class="w-full h-[200px] object-cover" :class="{ 'opacity-60': block.locked }"/>
        <BlockCover v-else :class="{ 'opacity-60': block.locked }"/>
        <div v-if="block.locked"
             class="absolute inset-0 flex items-center justify-center bg-navy/25">
          <div class="flex items-center gap-1.5 px-3 h-9 rounded-full bg-surface/95 text-ink-soft shadow-sm">
            <Icon name="lock" :size="18"/>
            <span class="text-[13px] font-semibold">Verrouillé</span>
          </div>
        </div>
      </div>
      <div class="p-5 flex flex-col gap-3 flex-1">
        <h3 class="text-[17px] font-semibold text-navy">{{ block.name }}</h3>
        <p class="text-[13px] text-ink-soft line-clamp-2 flex-1">{{ block.description }}</p>
        <p v-if="block.locked" class="text-[13px] text-ink-soft bg-surface-tint rounded-[10px] px-3 py-2 flex gap-1.5">
          <Icon name="lock" :size="16" class="shrink-0 mt-px"/>
          <span>{{ lockReasons.blockText(block.id) }}</span>
        </p>

        <div v-if="block.summary" class="flex items-center gap-3 text-[13px] text-ink-soft">
          <span class="flex items-center gap-1"><Icon name="menu_book" :size="16"/> {{ block.summary.totalCourses }} cours</span>
          <span class="text-line">•</span>
          <span class="flex items-center gap-1"><Icon name="terminal" :size="16"/> {{ block.summary.totalExercises }} exercices</span>
        </div>

        <ProgressBar v-if="block.summary" :value="progressOf(block)" show-label/>

        <div class="flex items-center justify-between pt-1">
          <div v-if="statusChip(block)">
            <StatusChip v-bind="statusChip(block)"/>
          </div>
          <span class="h-9 px-4 rounded-[10px] text-white text-sm font-semibold flex items-center gap-1.5"
                :class="block.locked ? 'bg-muted' : 'bg-primary'">
            <Icon v-if="block.locked" name="lock" :size="15"/>
            {{ actionLabel(block) }}
          </span>
        </div>
      </div>
    </RouterLink>
  </div>
</template>
