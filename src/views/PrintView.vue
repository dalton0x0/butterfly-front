<script setup>
// Version imprimable d'un module ou d'un bloc : ses cours, dans l'ordre, en un seul document.
//
// - Module (apprenants et équipe) : une page de titre, puis chaque cours.
// - Bloc (équipe pédagogique) : une page de titre et le sommaire, puis chaque module avec
//   sa propre page de titre et ses cours. C'est le support à distribuer ; l'export ZIP,
//   lui, sert à réimporter le bloc.
//
// L'impression du navigateur propose « Enregistrer au format PDF ». La page s'imprime
// d'elle-même une fois les textes et les images chargés : sans attendre les images,
// elles manqueraient dans le PDF. Les droits sont ceux de la lecture des cours.
import {computed, nextTick, onMounted, ref} from 'vue'
import {useRoute} from 'vue-router'
import {useAsyncTask} from '@/composables/useAsyncTask'
import {blockService} from '@/services/blockService'
import {moduleService} from '@/services/moduleService'
import {courseService} from '@/services/courseService'
import Breadcrumb from '@/components/Breadcrumb.vue'
import MarkdownContent from '@/components/MarkdownContent.vue'
import Icon from '@/components/Icon.vue'

const route = useRoute()
const {loading, error, run} = useAsyncTask("Le contenu n'a pas pu être préparé pour l'impression.")

// 'module' ou 'block', fixé par la route.
const scope = computed(() => route.meta.printScope)
const documentData = ref(null)
const contentRoot = ref(null)

const courseCount = computed(() =>
  documentData.value?.sections.reduce((total, section) => total + section.courses.length, 0) ?? 0)

// Page de retour : celle d'où l'on vient. Seul un chemin interne est accepté, pour qu'un
// lien piégé ne renvoie pas vers un autre site.
const backTo = computed(() => {
  const from = route.query.from
  if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')) {
    return from
  }
  return scope.value === 'block' ? `/formateur/contenus/blocs/${route.params.id}` : `/modules/${route.params.id}`
})

const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0)

// Les cours d'un module, complets et dans l'ordre. Un module verrouillé est refusé tout de
// suite : ses cours le seraient un par un.
async function loadModule(id) {
  const module = await moduleService.getModule(id)
  if (module.locked) {
    throw new Error("Ce module est verrouillé : terminez d'abord ses prérequis.")
  }
  const courses = await Promise.all([...(module.courses ?? [])].sort(byPosition)
    .map((course) => courseService.getCourse(course.id)))
  return {module, courses}
}

async function loadDocument() {
  const id = Number(route.params.id)
  if (scope.value === 'block') {
    const block = await blockService.getBlock(id)
    const modules = await Promise.all([...(block.modules ?? [])].sort(byPosition).map((m) => loadModule(m.id)))
    return {
      title: block.name,
      context: 'Bloc',
      description: block.description,
      sections: modules.map(({module, courses}) => ({id: module.id, title: module.name, description: module.description, courses}))
    }
  }
  const {module, courses} = await loadModule(id)
  return {
    title: module.name,
    context: module.blockName,
    description: module.description,
    // Un module seul n'a pas besoin d'une page de titre de section.
    sections: [{id: module.id, title: null, description: null, courses}]
  }
}

// Une image pas encore chargée n'apparaît pas dans le PDF : on attend chacune d'elles.
function waitForImages(root) {
  const pending = [...(root?.querySelectorAll('img') ?? [])].filter((img) => !img.complete)
  return Promise.all(pending.map((img) => new Promise((resolve) => {
    img.addEventListener('load', resolve, {once: true})
    img.addEventListener('error', resolve, {once: true})
  })))
}

function print() {
  const previousTitle = document.title
  // Le titre de la page devient le nom du fichier proposé.
  document.title = documentData.value.title
  window.addEventListener('afterprint', () => {
    document.title = previousTitle
  }, {once: true})
  window.print()
}

onMounted(async () => {
  documentData.value = await run(loadDocument) ?? null
  if (courseCount.value > 0) {
    await nextTick()
    await waitForImages(contentRoot.value)
    print()
  }
})
</script>

<template>
  <div class="max-w-[900px] mx-auto">
    <Breadcrumb class="print:hidden"
                :items="[{ label: scope === 'block' ? 'Bloc' : 'Module', to: backTo }, { label: 'Export PDF' }]"/>

    <div v-if="loading" class="text-[15px] text-muted py-10 text-center">Préparation du document...</div>
    <div v-else-if="error" class="text-[15px] text-danger bg-danger/8 rounded-[10px] px-4 py-3">{{ error }}</div>

    <template v-else-if="documentData">
      <div class="flex flex-wrap items-center justify-between gap-3 bg-surface-tint rounded-[12px] px-4 py-3 mb-6 print:hidden">
        <p class="text-[14px] text-ink-soft">
          Export PDF : {{ courseCount }} cours. Dans la fenêtre qui s'ouvre, choisissez « Enregistrer au format PDF »
          comme destination.
        </p>
        <div class="flex gap-2">
          <RouterLink :to="backTo"
                      class="h-9 px-3 rounded-[10px] bg-white border border-input text-ink-soft text-[13px] font-semibold inline-flex items-center hover:bg-background">
            Retour
          </RouterLink>
          <button type="button" :disabled="courseCount === 0"
                  class="h-9 px-3 rounded-[10px] bg-primary text-white text-[13px] font-semibold inline-flex items-center gap-1 hover:opacity-90 disabled:opacity-60"
                  @click="print">
            <Icon name="picture_as_pdf" :size="16"/>
            Exporter en PDF
          </button>
        </div>
      </div>

      <p v-if="courseCount === 0" class="text-[15px] text-muted py-6 text-center">Aucun cours à imprimer.</p>

      <article v-else ref="contentRoot" class="bg-surface rounded-2xl shadow-[var(--shadow-card)] px-8 py-10 print:shadow-none print:rounded-none print:p-0">
        <!-- Page de titre et sommaire -->
        <header class="mb-10">
          <p v-if="documentData.context" class="text-[13px] text-muted mb-2">{{ documentData.context }}</p>
          <h1 class="text-[32px] font-semibold text-navy mb-3">{{ documentData.title }}</h1>
          <p v-if="documentData.description" class="text-ink-soft mb-6">{{ documentData.description }}</p>
          <p class="text-[13px] font-semibold uppercase tracking-wide text-muted mb-2">Sommaire</p>
          <ol class="list-decimal pl-5 text-ink-soft flex flex-col gap-1">
            <template v-for="section in documentData.sections" :key="section.id">
              <!-- Bloc : un module, puis ses cours en dessous -->
              <li v-if="section.title">
                <span class="font-semibold text-ink">{{ section.title }}</span>
                <ul class="list-disc pl-5 mt-1 mb-2 flex flex-col gap-0.5">
                  <li v-for="course in section.courses" :key="course.id">{{ course.name }}</li>
                </ul>
              </li>
              <!-- Module seul : directement ses cours -->
              <template v-else>
                <li v-for="course in section.courses" :key="course.id">{{ course.name }}</li>
              </template>
            </template>
          </ol>
        </header>

        <template v-for="section in documentData.sections" :key="section.id">
          <!-- En-tête d'un module, dans l'impression d'un bloc : son premier cours suit dessous -->
          <section v-if="section.title" class="print-page print-module pt-8 border-t border-line print:border-0">
            <p class="text-[13px] text-muted mb-2">Module</p>
            <h1 class="text-[28px] font-semibold text-navy mb-2">{{ section.title }}</h1>
            <p v-if="section.description" class="text-ink-soft mb-4">{{ section.description }}</p>
            <p v-if="section.courses.length === 0" class="text-[14px] text-muted">Ce module ne contient aucun cours.</p>
          </section>

          <!-- Chaque cours commence sur une nouvelle page -->
          <section v-for="course in section.courses" :key="course.id" class="print-page print-course pt-8 border-t border-line print:border-0">
            <h1 class="text-[26px] font-semibold text-navy mb-2">{{ course.name }}</h1>
            <p v-if="course.description" class="text-ink-soft mb-4">{{ course.description }}</p>
            <p v-if="course.videoUrl" class="text-[13px] text-ink-soft mb-2">Vidéo du cours : {{ course.videoUrl }}</p>
            <p v-if="course.pdfFilename" class="text-[13px] text-ink-soft mb-2">Support PDF à télécharger dans le cours : {{ course.pdfFilename }}</p>
            <MarkdownContent :source="course.content"/>
          </section>
        </template>
      </article>
    </template>
  </div>
</template>

<style scoped>
.print-page + .print-page {
  margin-top: 2.5rem;
}

/* Le premier cours d'un module suit son en-tête, sans filet ni grand écart. */
.print-module + .print-course {
  margin-top: 1.5rem;
  border-top: 0;
}

@media print {
  /* Le sommaire tient sur la première page ; chaque module et chaque cours ouvrent la leur. */
  .print-page {
    break-before: page;
  }

  /* Sauf le premier cours d'un module : il suit l'en-tête sur la même page, sans laisser
     une page presque vide pour le seul titre du module. */
  .print-module + .print-course {
    break-before: auto;
  }
}
</style>
