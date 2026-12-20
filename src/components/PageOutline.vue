<script setup>
// « Sur cette page » : les titres d'un contenu rendu, à droite de la lecture.
//
// Les titres sont lus dans le HTML déjà affiché : aucun identifiant n'est ajouté au
// Markdown, le clic fait défiler jusqu'à l'élément lui-même. Le titre en cours de lecture
// est suivi par un IntersectionObserver, sans calcul au défilement.
import {nextTick, onBeforeUnmount, ref, watch} from 'vue'
import {buildOutline} from '@/utils/blockNavigation'

const props = defineProps({
  // Élément qui contient le rendu (une ref de template).
  root: {type: Object, default: null},
  // Change quand le contenu change : le sommaire est alors reconstruit.
  contentKey: {type: [String, Number], default: null}
})

const entries = ref([])
const activeIndex = ref(null)
let elements = []
let observer = null
// Après un clic, le défilement doux traverse d'autres titres. On ignore l'observateur
// le temps du défilement pour garder le titre choisi en surbrillance.
let ignoreUntil = 0

function stopObserving() {
  observer?.disconnect()
  observer = null
}

async function build() {
  stopObserving()
  await nextTick()
  elements = props.root ? [...props.root.querySelectorAll('h1, h2, h3')] : []
  entries.value = buildOutline(elements.map((el) => ({level: Number(el.tagName[1]), text: el.textContent ?? ''})))
  activeIndex.value = entries.value[0]?.index ?? null
  if (entries.value.length < 2 || typeof IntersectionObserver === 'undefined') {
    return
  }
  // Bande haute de la fenêtre, sous la barre du haut : le dernier titre qui y passe est
  // celui que l'on lit.
  observer = new IntersectionObserver((records) => {
    const visible = records.filter((record) => record.isIntersecting)
    if (visible.length > 0 && Date.now() >= ignoreUntil) {
      activeIndex.value = elements.indexOf(visible.at(-1).target)
    }
  }, {rootMargin: '-80px 0px -70% 0px'})
  entries.value.forEach((entry) => observer.observe(elements[entry.index]))
}

watch(() => [props.root, props.contentKey], build, {immediate: true})
onBeforeUnmount(stopObserving)

function goTo(entry) {
  activeIndex.value = entry.index
  ignoreUntil = Date.now() + 1000
  elements[entry.index]?.scrollIntoView({behavior: 'smooth', block: 'start'})
}
</script>

<template>
  <!-- Un seul titre ne fait pas un sommaire. -->
  <nav v-if="entries.length >= 2" aria-label="Sur cette page">
    <p class="text-[12px] font-semibold uppercase tracking-wide text-muted mb-2">Sur cette page</p>
    <ul class="flex flex-col border-l border-line">
      <li v-for="entry in entries" :key="entry.index">
        <button
          type="button"
          class="w-full text-left py-1 -ml-px border-l-2 text-[13px] leading-snug transition-colors"
          :class="[
            entry.depth ? 'pl-6' : 'pl-3',
            entry.index === activeIndex ? 'border-primary text-primary font-semibold' : 'border-transparent text-ink-soft hover:text-ink'
          ]"
          :aria-current="entry.index === activeIndex ? 'location' : undefined"
          @click="goTo(entry)"
        >
          {{ entry.text }}
        </button>
      </li>
    </ul>
  </nav>
</template>
