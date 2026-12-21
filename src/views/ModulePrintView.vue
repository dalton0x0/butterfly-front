<script setup>
// Version imprimable d'un module : ses cours, dans l'ordre, réunis en un seul document.
//
// L'impression du navigateur propose « Enregistrer au format PDF », comme pour un cours
// seul. La page s'imprime d'elle-même une fois les textes et les images chargés : sans
// attendre les images, elles manqueraient dans le PDF.
//
// Les droits sont ceux de la lecture des cours : un apprenant n'imprime pas un module
// verrouillé, le serveur refuse alors ses cours.
import {computed, nextTick, onMounted, ref} from 'vue'
import {useRoute} from 'vue-router'
import {useAsyncTask} from '@/composables/useAsyncTask'
import {moduleService} from '@/services/moduleService'
import {courseService} from '@/services/courseService'
import Breadcrumb from '@/components/Breadcrumb.vue'
import MarkdownContent from '@/components/MarkdownContent.vue'
import Icon from '@/components/Icon.vue'

const route = useRoute()
const {loading, error, run} = useAsyncTask('Le module n\'a pas pu être préparé pour l\'impression.')

const module = ref(null)
const courses = ref([])
const contentRoot = ref(null)

// Page de retour : celle d'où l'on vient (l'édition du module pour un formateur). Seul un
// chemin interne est accepté, pour qu'un lien piégé ne renvoie pas vers un autre site.
const backTo = computed(() => {
  const from = route.query.from
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')
    ? from
    : `/modules/${route.params.id}`
})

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
  document.title = module.value.name
  window.addEventListener('afterprint', () => {
    document.title = previousTitle
  }, {once: true})
  window.print()
}

onMounted(async () => {
  const loaded = await run(async () => {
    module.value = await moduleService.getModule(Number(route.params.id))
    if (module.value.locked) {
      throw new Error('Ce module est verrouillé : terminez d\'abord ses prérequis.')
    }
    const ordered = [...(module.value.courses ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    courses.value = await Promise.all(ordered.map((course) => courseService.getCourse(course.id)))
    return true
  })
  if (loaded && courses.value.length > 0) {
    await nextTick()
    await waitForImages(contentRoot.value)
    print()
  }
})
</script>

<template>
  <div class="max-w-[900px] mx-auto">
    <Breadcrumb class="print:hidden" :items="[{ label: 'Module', to: backTo }, { label: 'Version imprimable' }]"/>

    <div v-if="loading" class="text-[15px] text-muted py-10 text-center">Préparation du module...</div>
    <div v-else-if="error" class="text-[15px] text-danger bg-danger/8 rounded-[10px] px-4 py-3">{{ error }}</div>

    <template v-else-if="module">
      <div class="flex flex-wrap items-center justify-between gap-3 bg-surface-tint rounded-[12px] px-4 py-3 mb-6 print:hidden">
        <p class="text-[14px] text-ink-soft">
          Version imprimable : {{ courses.length }} cours. Choisissez « Enregistrer au format PDF » pour garder un fichier.
        </p>
        <div class="flex gap-2">
          <RouterLink :to="backTo"
                      class="h-9 px-3 rounded-[10px] bg-white border border-input text-ink-soft text-[13px] font-semibold inline-flex items-center hover:bg-background">
            Retour
          </RouterLink>
          <button type="button" :disabled="courses.length === 0"
                  class="h-9 px-3 rounded-[10px] bg-primary text-white text-[13px] font-semibold inline-flex items-center gap-1 hover:opacity-90 disabled:opacity-60"
                  @click="print">
            <Icon name="print" :size="16"/>
            Imprimer
          </button>
        </div>
      </div>

      <p v-if="courses.length === 0" class="text-[15px] text-muted py-6 text-center">Ce module ne contient aucun cours.</p>

      <article v-else ref="contentRoot" class="bg-surface rounded-2xl shadow-[var(--shadow-card)] px-8 py-10 print:shadow-none print:rounded-none print:p-0">
        <!-- Page de titre : le module, puis la liste de ses cours -->
        <header class="mb-10">
          <p v-if="module.blockName" class="text-[13px] text-muted mb-2">{{ module.blockName }}</p>
          <h1 class="text-[32px] font-semibold text-navy mb-3">{{ module.name }}</h1>
          <p v-if="module.description" class="text-ink-soft mb-6">{{ module.description }}</p>
          <p class="text-[13px] font-semibold uppercase tracking-wide text-muted mb-2">Sommaire</p>
          <ol class="list-decimal pl-5 text-ink-soft flex flex-col gap-1">
            <li v-for="course in courses" :key="course.id">{{ course.name }}</li>
          </ol>
        </header>

        <!-- Chaque cours commence sur une nouvelle page -->
        <section v-for="course in courses" :key="course.id" class="module-print-course pt-8 border-t border-line print:border-0">
          <h1 class="text-[26px] font-semibold text-navy mb-2">{{ course.name }}</h1>
          <p v-if="course.description" class="text-ink-soft mb-4">{{ course.description }}</p>
          <p v-if="course.videoUrl" class="text-[13px] text-ink-soft mb-2">Vidéo du cours : {{ course.videoUrl }}</p>
          <p v-if="course.pdfFilename" class="text-[13px] text-ink-soft mb-2">Support PDF à télécharger dans le cours : {{ course.pdfFilename }}</p>
          <MarkdownContent :source="course.content"/>
        </section>
      </article>
    </template>
  </div>
</template>

<style scoped>
.module-print-course + .module-print-course {
  margin-top: 2.5rem;
}

@media print {
  /* Le sommaire tient sur la première page ; chaque cours ouvre la sienne. */
  .module-print-course {
    break-before: page;
  }
}
</style>
