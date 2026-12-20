<script setup>
// Navigation d'un bloc, dans la barre latérale de l'apprenant.
//
// Le bloc et sa progression en tête, puis ses modules. Le module ouvert est déplié et
// liste ses contenus dans l'ordre de lecture, chacun avec son état. L'élément affiché est
// mis en avant. Un module se déplie au clic : son contenu est chargé à ce moment-là.
//
// Le contenu d'un module se recharge à chaque page et quand la progression change :
// terminer un cours peut déverrouiller l'exercice suivant.
//
// Un module verrouillé n'est pas chargé, le serveur le refuserait : son dépli affiche
// le motif du verrou, comme sur la page du bloc.
import {computed, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {blockService} from '@/services/blockService'
import {moduleService} from '@/services/moduleService'
import {progressService} from '@/services/progressService'
import {useLearningContext} from '@/composables/useLearningContext'
import {useLockReasons} from '@/composables/useLockReasons'
import {buildModuleSequence, contentRoute} from '@/utils/moduleSequence'
import {countDone, itemState, moduleState} from '@/utils/blockNavigation'
import Icon from './Icon.vue'

const route = useRoute()
const context = useLearningContext()

const block = ref(null)
const percent = ref(null)
// Détail des modules déjà chargés, par identifiant : {sequence, blockId}.
const details = ref({})
const expanded = ref(new Set())
// Modules dont le chargement a échoué : on propose de réessayer.
const failed = ref(new Set())
const lockReasons = useLockReasons()
let lockReasonsLoaded = false

const blockId = computed(() => context.blockId.value ?? details.value[context.moduleId.value]?.blockId ?? null)

const modules = computed(() =>
  [...(block.value?.modules ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
)

const TONE_CLASS = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  primary: 'text-primary',
  neutral: 'text-muted',
  muted: 'text-muted'
}

function setFailed(id, value) {
  const next = new Set(failed.value)
  if (value) {
    next.add(id)
  } else {
    next.delete(id)
  }
  failed.value = next
}

async function loadModule(id) {
  setFailed(id, false)
  try {
    const module = await moduleService.getModule(id)
    details.value = {...details.value, [id]: {sequence: buildModuleSequence(module), blockId: module.blockId}}
  } catch {
    setFailed(id, true)
  }
}

// Les motifs ne sont demandés qu'au premier module verrouillé déplié.
function showLockReason() {
  if (!lockReasonsLoaded) {
    lockReasonsLoaded = true
    lockReasons.load()
  }
}

async function loadBlock(id) {
  try {
    const [loaded, summary] = await Promise.all([
      blockService.getBlock(id),
      progressService.getBlockSummary(id).catch(() => null)
    ])
    block.value = loaded
    percent.value = summary ? Math.round(summary.overallPercent ?? 0) : null
  } catch {
    block.value = null
  }
}

// Module ouvert : il est déplié et rechargé, à chaque page comme à chaque progression.
watch([() => context.moduleId.value, () => route.fullPath, () => context.version.value], ([moduleId]) => {
  if (moduleId) {
    expanded.value = new Set(expanded.value).add(moduleId)
    loadModule(moduleId)
  }
}, {immediate: true})

watch(blockId, (id) => {
  if (id && id !== block.value?.id) {
    block.value = null
    loadBlock(id)
  }
}, {immediate: true})

// La progression du bloc suit celle des contenus.
watch(() => context.version.value, () => {
  if (blockId.value) {
    loadBlock(blockId.value)
  }
})

function toggle(module) {
  const next = new Set(expanded.value)
  if (next.has(module.id)) {
    next.delete(module.id)
  } else {
    next.add(module.id)
    if (moduleState(module) === 'locked') {
      showLockReason()
    } else if (!details.value[module.id]) {
      loadModule(module.id)
    }
  }
  expanded.value = next
}

function isCurrent(item) {
  const current = context.current.value
  return Boolean(current) && current.type === item._type && current.id === item.id
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <RouterLink to="/blocs" class="flex items-center gap-1 px-2 h-8 text-[13px] text-muted hover:text-ink transition-colors">
      <Icon name="chevron_left" :size="18"/>
      Mes blocs
    </RouterLink>

    <template v-if="block">
      <RouterLink :to="`/blocs/${block.id}`"
                  class="px-2 pt-1 text-[15px] font-semibold text-navy hover:text-primary transition-colors">
        {{ block.name }}
      </RouterLink>
      <div v-if="percent !== null" class="px-2 pb-2">
        <div class="h-1.5 rounded-full bg-surface-tint overflow-hidden" role="progressbar"
             :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" :aria-label="`Progression du bloc : ${percent} %`">
          <div class="h-full bg-primary rounded-full" :style="{ width: `${percent}%` }"></div>
        </div>
        <p class="text-[12px] text-muted mt-1">{{ percent }} % terminé</p>
      </div>

      <div v-for="module in modules" :key="module.id">
        <button
          type="button"
          class="w-full flex items-center gap-2 px-2 h-9 rounded-[10px] text-[14px] text-left transition-colors hover:bg-surface-hover"
          :class="module.id === context.moduleId.value ? 'text-ink font-semibold' : 'text-ink-soft'"
          :aria-expanded="expanded.has(module.id)"
          @click="toggle(module)"
        >
          <Icon :name="expanded.has(module.id) ? 'keyboard_arrow_down' : 'chevron_right'" :size="18" class="shrink-0 text-muted"/>
          <span class="flex-1 truncate">{{ module.position }}. {{ module.name }}</span>
          <Icon v-if="moduleState(module) === 'locked'" name="lock" :size="16" class="text-muted shrink-0"/>
          <Icon v-else-if="moduleState(module) === 'done'" name="check_circle" :size="16" class="text-success shrink-0"/>
          <span v-else-if="details[module.id]" class="text-[12px] text-muted tabular-nums shrink-0">
            {{ countDone(details[module.id].sequence).done }}/{{ countDone(details[module.id].sequence).total }}
          </span>
        </button>

        <ul v-if="expanded.has(module.id)" class="ml-[17px] pl-2 border-l border-line flex flex-col gap-0.5 mb-1">
          <li v-if="moduleState(module) === 'locked'" class="px-2 py-1.5 text-[13px] text-muted leading-snug">
            {{ lockReasons.moduleText(module.id, block.id) }}
          </li>
          <li v-else-if="failed.has(module.id)" class="px-2 py-1.5 text-[13px] text-muted leading-snug">
            Impossible de charger ce module.
            <button type="button" class="text-primary font-semibold hover:underline" @click="loadModule(module.id)">
              Réessayer
            </button>
          </li>
          <li v-else-if="!details[module.id]" class="px-2 h-8 flex items-center text-[13px] text-muted">Chargement...</li>
          <li v-else-if="details[module.id].sequence.length === 0" class="px-2 h-8 flex items-center text-[13px] text-muted">
            Aucun contenu.
          </li>
          <li v-for="item in moduleState(module) === 'locked' ? [] : details[module.id]?.sequence ?? []" :key="`${item._type}-${item.id}`">
            <span v-if="item.locked" class="flex items-center gap-2 px-2 h-8 text-[13px] text-muted cursor-not-allowed"
                  :title="itemState(item).label">
              <Icon name="lock" :size="16" class="shrink-0"/>
              <span class="truncate">{{ item.name }}</span>
            </span>
            <RouterLink
              v-else
              :to="contentRoute(item)"
              class="flex items-center gap-2 px-2 h-8 rounded-[8px] text-[13px] transition-colors"
              :class="isCurrent(item) ? 'bg-surface-tint text-primary font-semibold' : 'text-ink-soft hover:bg-surface-hover hover:text-ink'"
              :aria-current="isCurrent(item) ? 'page' : undefined"
              :title="itemState(item).label"
            >
              <Icon :name="itemState(item).icon" :size="16" class="shrink-0" :class="TONE_CLASS[itemState(item).tone]"/>
              <span class="truncate">{{ item.name }}</span>
              <span class="sr-only">({{ itemState(item).label }})</span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </template>
    <p v-else class="px-2 text-[13px] text-muted">Chargement du bloc...</p>
  </div>
</template>
