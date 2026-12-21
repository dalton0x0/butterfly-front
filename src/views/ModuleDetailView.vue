<script setup>
// Détail d'un module : en-tête + onglets Cours / Exercices / Quiz.
// GET /api/modules/{id} renvoie en un seul appel les cours, exercices et le quiz,
// chacun avec un booléen "completed". Un exercice porte aussi son statut (rendu, à
// retravailler...) pour afficher le même état que « Mes exercices ». La progression de
// l'en-tête est dérivée de ces éléments réels.
import {computed, onMounted, ref} from 'vue'
import {useAsyncTask} from '@/composables/useAsyncTask'
import {useLockReasons} from '@/composables/useLockReasons'
import {useLearningContext} from '@/composables/useLearningContext'
import {EXERCISE_LOCK_TEXT, QUIZ_LOCK_TEXT} from '@/utils/lockReasons'
import {useRoute} from 'vue-router'
import {moduleService} from '@/services/moduleService'
import Icon from '@/components/Icon.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import StatusChip from '@/components/StatusChip.vue'
import {exerciseStatusChip} from '@/utils/exerciseStatus'
import Breadcrumb from '@/components/Breadcrumb.vue'
import {buildModuleSequence, CONTENT_TYPES, contentKindLabel, contentRoute} from '@/utils/moduleSequence'

const route = useRoute()
const {loading, error, run} = useAsyncTask('Impossible de charger le module.', {loadingFromStart: true})
const module = ref(null)
const tab = ref('all')

const courses = computed(() => module.value?.courses || [])
const exercises = computed(() => module.value?.exercises || [])
const quiz = computed(() => module.value?.quiz || null)
// Module d'un bloc informatif : lecture seule, sans progression.
const informational = computed(() => Boolean(module.value?.informational))

// Liste unifiée pour l'onglet "Tous" : même ordre que la navigation précédent / suivant.
const combined = computed(() => buildModuleSequence(module.value))

const tabs = computed(() => [
  {key: 'all', label: `Tous (${combined.value.length})`},
  {key: 'courses', label: `Cours (${courses.value.length})`},
  // Un module informatif ne contient que des cours.
  ...(informational.value ? [] : [
    {key: 'exercises', label: `Exercices (${exercises.value.length})`},
    {key: 'quiz', label: `Quiz (${quiz.value ? 1 : 0})`}
  ])
])

// Progression dérivée des éléments réellement terminés.
const derived = computed(() => {
  const total = courses.value.length + exercises.value.length + (quiz.value ? 1 : 0)
  const done =
    courses.value.filter((c) => c.completed).length +
    exercises.value.filter((e) => e.completed).length +
    (quiz.value?.completed ? 1 : 0)
  return {total, done, percent: total ? Math.round((done / total) * 100) : 0}
})

const headerChip = computed(() => {
  if (informational.value) {
    return {label: 'Informatif', variant: 'primary', icon: 'info'}
  }
  if (module.value?.completed) {
    return {label: 'Terminé', variant: 'success', icon: 'check_circle'}
  }
  if (module.value?.locked) {
    return {label: 'Verrouillé', variant: 'neutral', icon: 'lock'}
  }
  return {label: 'En cours', variant: 'primary', icon: 'schedule'}
})

const breadcrumb = computed(() => {
  const items = [{label: 'Mes blocs', to: '/blocs'}]
  if (module.value?.blockId) {
    items.push({label: module.value.blockName || 'Bloc', to: `/blocs/${module.value.blockId}`})
  }
  items.push({label: module.value?.name || 'Module'})
  return items
})

// Pastille d'un élément de l'onglet Tous : le statut détaillé pour un exercice, terminé
// ou non pour un cours et le quiz.
function itemChip(item) {
  if (item._type === CONTENT_TYPES.EXERCISE) {
    return exerciseStatusChip(item.status)
  }
  if (item._type === CONTENT_TYPES.QUIZ) {
    return item.completed ? {label: 'Réussi', variant: 'success'} : {label: 'Non tenté', variant: 'neutral'}
  }
  return item.completed ? {label: 'Terminé', variant: 'success'} : {label: 'À commencer', variant: 'neutral'}
}

const lockReasons = useLockReasons()
const learningContext = useLearningContext()

// Texte du verrou d'un contenu. Dans un module verrouillé, tout l'est pour la même
// raison, affichée dans l'en-tête. Sinon, seuls l'exercice et le quiz ont un verrou propre.
function itemLockText(item) {
  if (module.value?.locked) {
    return 'Module verrouillé'
  }
  return item._type === CONTENT_TYPES.QUIZ ? QUIZ_LOCK_TEXT : EXERCISE_LOCK_TEXT
}

function load() {
  return run(async () => {
    module.value = await moduleService.getModule(Number(route.params.id))
    learningContext.showModule(module.value)
    if (module.value.locked) {
      await lockReasons.load()
    }
  })
}

onMounted(load)
</script>

<template>
  <div v-if="loading" class="text-[15px] text-muted py-10 text-center">Chargement du module...</div>
  <div v-else-if="error" class="text-[15px] text-danger bg-danger/8 rounded-[10px] px-4 py-3">{{ error }}</div>

  <template v-else-if="module">
    <Breadcrumb :items="breadcrumb"/>

    <!-- En-tête module -->
    <div class="bg-surface rounded-2xl shadow-[var(--shadow-card)] p-6 mb-6">
      <div class="flex items-start justify-between gap-4 mb-3">
        <div>
          <h1 class="text-[30px] font-semibold text-navy">{{ module.name }}</h1>
          <p class="text-ink-soft mt-1">{{ module.description }}</p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <!-- Tous les cours du module en un seul PDF, une fois le module ouvert -->
          <RouterLink
            v-if="!module.locked && module.courseCount > 0"
            :to="{ name: 'module-print', params: { id: module.id } }"
            class="h-9 px-3 rounded-[10px] text-[13px] font-semibold text-primary inline-flex items-center gap-1.5 hover:bg-surface-tint transition-colors"
            title="Imprimer tous les cours du module ou les enregistrer en un seul PDF"
          >
            <Icon name="print" :size="18"/>
            Imprimer le module
          </RouterLink>
          <StatusChip v-bind="headerChip"/>
        </div>
      </div>
      <div class="flex flex-wrap gap-2 mb-4">
        <StatusChip :label="`${module.courseCount} cours`" variant="primary"/>
        <template v-if="!informational">
          <StatusChip :label="`${module.exerciseCount} exercices`" variant="primary"/>
          <StatusChip v-if="module.hasQuiz" label="1 quiz" variant="primary"/>
        </template>
      </div>
      <!-- Un contenu informatif se lit sans être suivi : pas de progression. -->
      <ProgressBar v-if="!informational" :value="derived.percent" show-label/>
      <p v-if="module.locked"
         class="mt-4 text-[14px] text-ink bg-surface-tint rounded-[10px] px-4 py-3 flex items-start gap-2">
        <Icon name="lock" :size="18" class="shrink-0 mt-px text-ink-soft"/>
        <span>{{ lockReasons.moduleText(module.id, module.blockId) }}</span>
      </p>
    </div>

    <!-- Onglets -->
    <div class="flex gap-6 border-b border-line mb-5">
      <button
        v-for="t in tabs"
        :key="t.key"
        class="pb-3 text-sm font-semibold transition-colors -mb-px"
        :class="tab === t.key ? 'text-primary border-b-2 border-primary' : 'text-ink-soft hover:text-ink'"
        @click="tab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- Tous -->
    <div v-if="tab === 'all'" class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden">
      <p v-if="combined.length === 0" class="px-5 py-6 text-[15px] text-muted">Ce module ne contient encore aucun contenu.</p>
      <component
        :is="item.locked ? 'div' : 'RouterLink'"
        v-for="(item, i) in combined"
        :key="`${item._type}-${item.id}`"
        :to="item.locked ? undefined : contentRoute(item)"
        class="flex items-center gap-3 px-5 py-4 transition-colors"
        :class="[
          i > 0 ? 'border-t border-line-soft' : '',
          item.locked ? 'opacity-60 cursor-not-allowed' : 'hover:bg-surface-hover'
        ]"
      >
        <div class="w-9 h-9 rounded-full bg-surface-tint flex items-center justify-center text-primary shrink-0">
          <Icon
            :name="item.locked ? 'lock' : (item._type === 'course' ? 'menu_book' : item._type === 'exercise' ? 'terminal' : 'quiz')"
            :size="18"/>
        </div>
        <div class="flex-1 min-w-0">
          <span class="text-[15px] block truncate" :class="item.completed ? 'text-muted' : 'text-ink'">{{ item.name }}</span>
          <span class="text-[12px] text-muted">
            {{ item.locked ? `${contentKindLabel(item)} · ${itemLockText(item)}` : contentKindLabel(item) }}
          </span>
        </div>
        <StatusChip
          v-if="item.locked"
          label="Verrouillé"
          variant="neutral"
        />
        <StatusChip
          v-else-if="!informational"
          v-bind="itemChip(item)"
        />
        <Icon v-if="!item.locked" name="chevron_right" :size="20" class="text-muted"/>
      </component>
    </div>

    <!-- Cours -->
    <div v-else-if="tab === 'courses'" class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden">
      <p v-if="courses.length === 0" class="px-5 py-6 text-[15px] text-muted">Aucun cours dans ce module.</p>
      <RouterLink
        v-for="(c, i) in courses"
        :key="c.id"
        :to="`/cours/${c.id}`"
        class="flex items-center gap-3 px-5 py-4 hover:bg-surface-hover transition-colors"
        :class="{ 'border-t border-line-soft': i > 0 }"
      >
        <div class="w-9 h-9 rounded-full bg-surface-tint flex items-center justify-center text-primary shrink-0">
          <Icon name="menu_book" :size="18"/>
        </div>
        <span class="flex-1 text-[15px]" :class="c.completed ? 'text-muted' : 'text-ink'">{{ c.name }}</span>
        <span v-if="!informational" class="flex items-center gap-1 text-[13px]" :class="c.completed ? 'text-[#16a34a]' : 'text-muted'">
          <Icon :name="c.completed ? 'check_circle' : 'radio_button_unchecked'" :size="18"/>
          {{ c.completed ? 'Terminé' : 'À commencer' }}
        </span>
        <Icon name="chevron_right" :size="20" class="text-muted"/>
      </RouterLink>
    </div>

    <!-- Exercices -->
    <div v-else-if="tab === 'exercises'" class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden">
      <p v-if="exercises.length === 0" class="px-5 py-6 text-[15px] text-muted">Aucun exercice dans ce module.</p>
      <component
        :is="e.locked ? 'div' : 'RouterLink'"
        v-for="(e, i) in exercises"
        :key="e.id"
        :to="e.locked ? undefined : `/exercices/${e.id}`"
        class="flex items-center gap-3 px-5 py-4 transition-colors"
        :class="[
          i > 0 ? 'border-t border-line-soft' : '',
          e.locked ? 'opacity-60 cursor-not-allowed' : 'hover:bg-surface-hover'
        ]"
      >
        <div class="w-9 h-9 rounded-full bg-surface-tint flex items-center justify-center text-primary shrink-0">
          <Icon :name="e.locked ? 'lock' : 'terminal'" :size="18"/>
        </div>
        <div class="flex-1 min-w-0">
          <span class="text-[15px] text-ink block truncate">{{ e.name }}</span>
          <span v-if="e.locked" class="text-[12px] text-muted">{{ itemLockText({_type: CONTENT_TYPES.EXERCISE}) }}</span>
        </div>
        <StatusChip
          v-if="e.locked"
          label="Verrouillé"
          variant="neutral"
        />
        <StatusChip
          v-else
          v-bind="exerciseStatusChip(e.status)"
        />
        <Icon v-if="!e.locked" name="chevron_right" :size="20" class="text-muted"/>
      </component>
    </div>

    <!-- Quiz -->
    <div v-else class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden">
      <p v-if="!quiz" class="px-5 py-6 text-[15px] text-muted">Aucun quiz dans ce module.</p>
      <div v-else-if="quiz.locked"
           class="flex items-center gap-3 px-5 py-4 opacity-60 cursor-not-allowed">
        <div class="w-9 h-9 rounded-full bg-surface-tint flex items-center justify-center text-primary shrink-0">
          <Icon name="lock" :size="18"/>
        </div>
        <div class="flex-1">
          <span class="text-[15px] text-ink block">{{ quiz.name }}</span>
          <span class="text-[13px] text-muted">{{ itemLockText({_type: CONTENT_TYPES.QUIZ}) }}</span>
        </div>
        <StatusChip label="Verrouillé" variant="neutral"/>
      </div>
      <RouterLink v-else :to="`/quiz/${quiz.id}`"
                  class="flex items-center gap-3 px-5 py-4 hover:bg-surface-hover transition-colors">
        <div class="w-9 h-9 rounded-full bg-surface-tint flex items-center justify-center text-primary shrink-0">
          <Icon name="quiz" :size="18"/>
        </div>
        <div class="flex-1">
          <span class="text-[15px] text-ink block">{{ quiz.name }}</span>
        </div>
        <!-- Même pastille que l'onglet Tous : l'état ne doit pas dépendre de l'onglet. -->
        <StatusChip :label="quiz.completed ? 'Réussi' : 'Non tenté'" :variant="quiz.completed ? 'success' : 'neutral'"/>
        <span class="h-9 px-4 rounded-[10px] border border-input text-primary text-sm font-semibold flex items-center">
          {{ quiz.completed ? 'Rejouer' : 'Commencer' }}
        </span>
      </RouterLink>
    </div>
  </template>
</template>
