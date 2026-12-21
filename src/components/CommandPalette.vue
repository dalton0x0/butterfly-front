<script setup>
// Palette de commandes : recherche globale et accès rapide aux pages, avec Ctrl+K ou ⌘K.
//
// Sans saisie, elle propose les pages du menu du rôle. Pendant la frappe, elle filtre ces
// pages sur place et, à partir de deux caractères, ajoute les résultats du serveur, qui
// applique le périmètre de l'utilisateur. Un résultat verrouillé reste visible mais n'est
// pas cliquable, comme dans la liste d'un module.
//
// La fenêtre est centrée par-dessus la page : elle a la même place quel que soit l'écran.
//
// Clavier : Ctrl+K ou ⌘K pour ouvrir et fermer, flèches pour se déplacer, Entrée pour
// ouvrir, Échap pour fermer.
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useAuthStore} from '@/stores/auth'
import {useAsyncTask} from '@/composables/useAsyncTask'
import {useDebouncedRef} from '@/composables/useDebouncedRef'
import {useNavData} from '@/composables/useNavData'
import {MIN_SEARCH_LENGTH, searchService} from '@/services/searchService'
import {toSearchGroups} from '@/utils/searchResults'
import {buildNavigation} from '@/utils/navigation'
import {filterPages, isPaletteShortcut, paletteSections, shortcutLabel} from '@/utils/commandPalette'
import Icon from './Icon.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
// Promotions déjà chargées par la barre latérale : la palette les lit sans requête.
const navData = useNavData()

const open = ref(false)
const input = ref(null)
const trigger = ref(null)
const shortcut = shortcutLabel()
// Terme dont la réponse affichée est issue. Tant qu'il diffère de la saisie, une
// recherche est en attente : délai de frappe écoulé ou requête en cours.
const searchedTerm = ref('')
const term = ref('')
const debouncedTerm = useDebouncedRef(term, 250)
const response = ref(null)
const activeIndex = ref(-1)

const {loading, error, run} = useAsyncTask('La recherche a échoué.')

const trimmed = computed(() => term.value.trim())
const tooShort = computed(() => trimmed.value.length < MIN_SEARCH_LENGTH)
const pending = computed(() => !tooShort.value && searchedTerm.value !== trimmed.value)

const pages = computed(() => paletteSections(buildNavigation({
  isAdmin: auth.isAdmin,
  isManager: auth.isManager,
  isTeacher: auth.isTeacher,
  canReview: auth.canReview
}, {promotions: navData.promotions.value})))

const groups = computed(() => {
  const matchingPages = filterPages(pages.value, trimmed.value)
  const pageGroup = matchingPages.length > 0
    ? [{key: 'pages', label: trimmed.value ? 'Pages' : 'Aller à', icon: 'arrow_forward', hits: matchingPages}]
    : []
  return [...pageGroup, ...(tooShort.value ? [] : toSearchGroups(response.value, auth.role))]
})

// Un seul message à la fois, et seulement quand la liste est vide : les pages trouvées
// s'affichent dès la première lettre, sans attendre le serveur.
const message = computed(() => {
  if (groups.value.length > 0) {
    return error.value && !pending.value ? error.value : ''
  }
  if (tooShort.value) {
    return `Saisissez au moins ${MIN_SEARCH_LENGTH} caractères.`
  }
  if (error.value && !pending.value) {
    return error.value
  }
  return pending.value || loading.value ? 'Recherche...' : `Aucun résultat pour « ${trimmed.value} ».`
})

// Résultats atteignables au clavier, dans l'ordre d'affichage.
const navigable = computed(() =>
  groups.value.flatMap((group) => group.hits).filter((hit) => !hit.locked && hit.to))

const activeKey = computed(() => {
  const hit = navigable.value[activeIndex.value]
  return hit ? hitKey(hit) : null
})

function hitKey(hit) {
  return `${hit.type}-${hit.id}`
}

// Le premier résultat est sélectionné : Entrée l'ouvre sans passer par les flèches.
watch(navigable, () => {
  activeIndex.value = navigable.value.length > 0 ? 0 : -1
})

watch(debouncedTerm, async (value) => {
  if (value.trim().length < MIN_SEARCH_LENGTH) {
    response.value = null
    return
  }
  const searched = value.trim()
  const result = await run(() => searchService.search(searched))
  if (result) {
    response.value = result
    searchedTerm.value = searched
  } else if (error.value) {
    searchedTerm.value = searched
  }
})

// Un changement de page ferme la palette : le résultat choisi est ouvert.
watch(() => route.fullPath, close)

function show() {
  open.value = true
  nextTick(() => input.value?.focus())
}

function toggle() {
  if (open.value) {
    close()
  } else {
    show()
  }
}

function close() {
  const wasOpen = open.value
  open.value = false
  term.value = ''
  searchedTerm.value = ''
  response.value = null
  // Le focus revient au bouton qui a ouvert la palette pour le clavier.
  if (wasOpen) {
    nextTick(() => trigger.value?.focus())
  }
}

function move(step) {
  const count = navigable.value.length
  if (count === 0) {
    return
  }
  activeIndex.value = (activeIndex.value + step + count) % count
  nextTick(() => document.getElementById(`palette-${activeKey.value}`)?.scrollIntoView({block: 'nearest'}))
}

// Ouvrir la page déjà affichée ne change pas l'adresse : la palette ne se fermerait pas
// d'elle-même, on la ferme donc à la main.
function isCurrent(hit) {
  return router.resolve(hit.to).fullPath === route.fullPath
}

function closeIfCurrent(hit) {
  if (hit.to && !hit.locked && isCurrent(hit)) {
    close()
  }
}

function openActive() {
  const hit = navigable.value[activeIndex.value] ?? navigable.value[0]
  if (!hit) {
    return
  }
  if (isCurrent(hit)) {
    close()
  } else {
    router.push(hit.to)
  }
}

function onGlobalKeydown(event) {
  if (isPaletteShortcut(event)) {
    // Sans cela, le navigateur ouvrirait sa propre recherche.
    event.preventDefault()
    toggle()
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown))
</script>

<template>
  <!-- Bouton d'ouverture : un champ sur grand écran pour que le raccourci se découvre,
       une icône sur mobile. -->
  <button
    ref="trigger"
    type="button"
    class="inline-flex items-center justify-center gap-2 h-10 w-10 sm:w-auto sm:h-9 sm:pl-3 sm:pr-2 rounded-full sm:rounded-[10px] text-white sm:text-white/80 sm:bg-white/10 hover:bg-white/15 sm:hover:text-white transition-colors"
    aria-label="Rechercher"
    aria-haspopup="dialog"
    :aria-expanded="open"
    :aria-keyshortcuts="shortcut === '⌘K' ? 'Meta+K' : 'Control+K'"
    @click="toggle"
  >
    <Icon name="search" :size="20"/>
    <span class="hidden sm:inline text-[13px] w-40 md:w-64 lg:w-80 text-left">Rechercher...</span>
    <kbd class="hidden sm:inline text-[11px] font-sans font-semibold px-1.5 py-0.5 rounded bg-white/15">{{ shortcut }}</kbd>
  </button>

  <Teleport to="body">
    <Transition name="palette">
      <div v-if="open" class="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh] bg-navy/20 backdrop-blur-[2px]"
           @click.self="close">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rechercher et naviguer"
          class="w-full max-w-[600px] bg-surface rounded-2xl shadow-lg border border-line overflow-hidden"
        >
          <div class="flex items-center gap-2 h-14 px-4 border-b border-line">
            <Icon name="search" :size="20" class="text-muted shrink-0"/>
            <label for="palette-input" class="sr-only">Rechercher une page ou un contenu</label>
            <input
              id="palette-input"
              ref="input"
              v-model="term"
              type="text"
              role="combobox"
              autocomplete="off"
              aria-controls="palette-results"
              aria-expanded="true"
              :aria-activedescendant="activeKey ? `palette-${activeKey}` : undefined"
              placeholder="Rechercher une page ou un contenu..."
              class="flex-1 min-w-0 bg-transparent outline-none text-[15px] text-ink placeholder:text-muted"
              @keydown.down.prevent="move(1)"
              @keydown.up.prevent="move(-1)"
              @keydown.enter.prevent="openActive"
              @keydown.esc.prevent="close"
              @keydown.tab.prevent
            />
            <kbd class="hidden sm:inline text-[11px] font-semibold text-muted px-1.5 py-0.5 rounded border border-line">Échap</kbd>
            <!-- Sur mobile, pas de touche Échap : un bouton ferme la palette. -->
            <button type="button" class="sm:hidden w-8 h-8 -mr-2 rounded-full inline-flex items-center justify-center text-muted hover:bg-surface-hover"
                    aria-label="Fermer la recherche" @click="close">
              <Icon name="close" :size="20"/>
            </button>
          </div>

          <div
            id="palette-results"
            role="listbox"
            aria-label="Résultats"
            :aria-busy="pending"
            class="max-h-[60vh] overflow-auto py-2"
          >
            <p v-if="message" class="px-4 py-3 text-[13px]" :class="error && !pending ? 'text-danger' : 'text-muted'">
              {{ message }}
            </p>

            <!-- Pendant une nouvelle recherche, les résultats précédents restent affichés
                 et s'estompent : la liste ne se vide pas à chaque frappe. -->
            <div class="transition-opacity" :class="{ 'opacity-60': pending }">
              <section v-for="group in groups" :key="group.key" class="py-1">
                <h3 class="px-4 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {{ group.label }}
                </h3>
                <component
                  :is="hit.locked || !hit.to ? 'div' : 'RouterLink'"
                  v-for="hit in group.hits"
                  :id="`palette-${hitKey(hit)}`"
                  :key="hitKey(hit)"
                  :to="hit.locked ? undefined : hit.to"
                  role="option"
                  :aria-selected="activeKey === hitKey(hit)"
                  :aria-disabled="hit.locked ? 'true' : undefined"
                  class="flex items-center gap-3 mx-2 px-3 py-2 rounded-[10px] transition-colors"
                  :class="[
                    hit.locked ? 'opacity-60 cursor-not-allowed' : 'hover:bg-surface-hover',
                    activeKey === hitKey(hit) ? 'bg-surface-tint' : ''
                  ]"
                  @click="closeIfCurrent(hit)"
                >
                  <Icon :name="hit.locked ? 'lock' : hit.icon ?? group.icon" :size="18"
                        :class="hit.locked ? 'text-muted' : 'text-primary'" class="shrink-0"/>
                  <span class="min-w-0 flex-1">
                    <span class="block text-[14px] text-ink truncate">{{ hit.title }}</span>
                    <span v-if="hit.context || hit.locked" class="block text-[12px] text-muted truncate">
                      {{ hit.locked ? 'Verrouillé' : '' }}{{ hit.locked && hit.context ? ' · ' : '' }}{{ hit.context }}
                    </span>
                  </span>
                  <Icon v-if="activeKey === hitKey(hit)" name="keyboard_return" :size="16" class="text-muted shrink-0"/>
                </component>
              </section>
            </div>
          </div>

          <!-- Aide clavier, masquée sur mobile où il n'y en a pas -->
          <div class="hidden sm:flex items-center gap-4 px-4 h-10 border-t border-line text-[12px] text-muted">
            <span><kbd class="font-sans font-semibold">↑ ↓</kbd> se déplacer</span>
            <span><kbd class="font-sans font-semibold">Entrée</kbd> ouvrir</span>
            <span><kbd class="font-sans font-semibold">{{ shortcut }}</kbd> ouvrir ou fermer</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Fondu de la fenêtre : seules l'opacité et la transformation sont animées. */
.palette-enter-active,
.palette-leave-active {
  transition: opacity 0.15s ease;
}

.palette-enter-active [role='dialog'],
.palette-leave-active [role='dialog'] {
  transition: transform 0.15s ease;
}

.palette-enter-from,
.palette-leave-to {
  opacity: 0;
}

.palette-enter-from [role='dialog'],
.palette-leave-to [role='dialog'] {
  transform: translateY(-8px) scale(0.98);
}
</style>
