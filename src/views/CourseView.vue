<script setup>
// Lecture d'un cours : en-tête, vidéo optionnelle, contenu, puis barre d'actions.
// GET /api/courses/{id} renvoie name, description, videoUrl, content, completed.
// POST /api/progress/courses/{courseId}/complete marque le cours terminé (USER).
import {computed, onMounted, ref} from 'vue'
import {useAsyncTask} from '@/composables/useAsyncTask'
import {ROLES} from '@/utils/roles'
import {useRoute} from 'vue-router'
import {useAuthStore} from '@/stores/auth'
import {courseService} from '@/services/courseService'
import Breadcrumb from '@/components/Breadcrumb.vue'
import Icon from '@/components/Icon.vue'
import MarkdownContent from '@/components/MarkdownContent.vue'
import ContentNavigation from '@/components/ContentNavigation.vue'
import PageOutline from '@/components/PageOutline.vue'
import DocumentCard from '@/components/DocumentCard.vue'
import {useSidebar} from '@/composables/useSidebar'
import {useModuleNavigation} from '@/composables/useModuleNavigation'
import {useLearningContext} from '@/composables/useLearningContext'
import {CONTENT_TYPES} from '@/utils/moduleSequence'
import {resolveVideoSource} from '@/utils/media'

const route = useRoute()
const auth = useAuthStore()

const {loading, error, run} = useAsyncTask('Impossible de charger le cours.', {loadingFromStart: true})
const course = ref(null)
const completed = ref(false)
const completing = ref(false)
const completeError = ref('')
const navigation = useModuleNavigation(CONTENT_TYPES.COURSE)
const learningContext = useLearningContext()
const {readingMode, toggleReadingMode} = useSidebar()
// Élément du contenu rendu, lu par le sommaire « Sur cette page ».
const contentRoot = ref(null)

// Seul un USER possède une progression de cours. Un cours informatif se lit sans être suivi.
const canComplete = computed(() => auth.role === ROLES.USER && !course.value?.informational)

// Source de la vidéo : lecteur embarqué (YouTube/Vimeo) ou balise video (fichier/URL directe).
const videoSource = computed(() => resolveVideoSource(course.value?.videoUrl))

const breadcrumb = computed(() => {
  const items = [{label: 'Mes blocs', to: '/blocs'}]
  if (course.value?.moduleId) {
    items.push({label: course.value.moduleName || 'Module', to: `/modules/${course.value.moduleId}`})
  }
  items.push({label: course.value?.name || 'Cours'})
  return items
})

// Export PDF : l'impression du navigateur propose « Enregistrer au format PDF ». La feuille
// d'impression ne garde que le cours. Le titre de la page devient le nom du fichier proposé.
function printCourse() {
  const previousTitle = document.title
  document.title = course.value.name
  window.addEventListener('afterprint', () => {
    document.title = previousTitle
  }, {once: true})
  window.print()
}

async function markCompleted() {
  completeError.value = ''
  completing.value = true
  try {
    await courseService.markCompleted(course.value.id)
    completed.value = true
    // Terminer ce cours peut déverrouiller l'élément suivant.
    navigation.load(course.value.moduleId, course.value.id)
    learningContext.progressChanged()
  } catch (err) {
    completeError.value = err.message || 'Impossible de marquer le cours comme terminé.'
  } finally {
    completing.value = false
  }
}

function load() {
  return run(async () => {
    course.value = await courseService.getCourse(Number(route.params.id))
    completed.value = Boolean(course.value.completed)
    learningContext.showContent(CONTENT_TYPES.COURSE, course.value.id, course.value.moduleId)
    // Non attendu : la navigation s'affiche dès qu'elle est prête sans retarder le cours.
    navigation.load(course.value.moduleId, course.value.id)
  })
}

onMounted(load)
</script>

<template>
  <div v-if="loading" class="text-[15px] text-muted py-10 text-center">Chargement du cours...</div>
  <div v-else-if="error" class="text-[15px] text-danger bg-danger/8 rounded-[10px] px-4 py-3">{{ error }}</div>

  <!-- Sur grand écran, le sommaire occupe une colonne à droite, sauf en mode lecture. -->
  <div v-else-if="course" class="mx-auto print:!block print:!max-w-none"
       :class="readingMode ? 'max-w-[1000px]' : 'max-w-[1240px] xl:grid xl:grid-cols-[minmax(0,1fr)_220px] xl:gap-8'">
    <div class="min-w-0">
      <Breadcrumb :items="breadcrumb" class="print:hidden"/>

      <article class="bg-surface rounded-2xl shadow-[var(--shadow-card)] overflow-hidden print:shadow-none print:rounded-none">
        <!-- En-tête -->
        <header class="px-8 pt-10 pb-6 border-b border-line print:px-0 print:pt-0">
          <!-- Contexte du cours, imprimé seul : à l'écran, le fil d'Ariane le donne déjà. -->
          <p v-if="course.moduleName" class="hidden print:block text-[12px] text-muted mb-2">{{ course.moduleName }}</p>
          <div class="flex items-start justify-between gap-4">
            <h1 class="text-[30px] font-semibold text-navy mb-3">{{ course.name }}</h1>
            <div class="flex items-center gap-1 shrink-0 print:hidden">
            <button
              type="button"
              class="h-9 px-3 rounded-[10px] text-[13px] font-semibold text-primary inline-flex items-center gap-1.5 hover:bg-surface-tint transition-colors"
              title="Enregistrer le cours au format PDF, ou l'imprimer"
              @click="printCourse"
            >
              <!-- Le support PDF joint au cours porte son nom de fichier en titre : il ne se
                   confond pas avec cet export du cours lui-même. -->
              <Icon name="picture_as_pdf" :size="18"/>
              Exporter en PDF
            </button>
            <button
              type="button"
              class="h-9 px-3 rounded-[10px] text-[13px] font-semibold text-primary inline-flex items-center gap-1.5 hover:bg-surface-tint transition-colors shrink-0"
              :aria-pressed="readingMode"
              @click="toggleReadingMode"
            >
              <Icon :name="readingMode ? 'close' : 'chrome_reader_mode'" :size="18"/>
              {{ readingMode ? 'Quitter le mode lecture' : 'Mode lecture' }}
            </button>
            </div>
          </div>
          <p v-if="course.description" class="text-ink-soft">{{ course.description }}</p>
        </header>

        <!-- Corps -->
        <div class="px-8 py-8 text-ink-soft leading-relaxed print:px-0">
          <!-- Vidéo en tête du cours (lien embarqué ou fichier téléversé) -->
          <!-- Une vidéo ne s'imprime pas : le PDF garde son adresse. -->
          <p v-if="course.videoUrl" class="hidden print:block text-[13px] mb-6">Vidéo du cours : {{ course.videoUrl }}</p>
          <div v-if="videoSource" class="aspect-video w-full rounded-xl overflow-hidden mb-8 bg-black print:hidden">
            <!-- La bordure est retirée par la classe utilitaire border-0 et non par l'attribut
                 frameborder, supprimé en HTML5 : la présentation relève de la feuille de style. -->
            <iframe
              v-if="videoSource.type === 'iframe'"
              :src="videoSource.src"
              class="w-full h-full border-0"
              title="Vidéo du cours"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
            ></iframe>
            <video v-else :src="videoSource.src" controls class="w-full h-full"></video>
          </div>

          <DocumentCard v-if="course.pdfFilename" class="mb-8" label="Support du cours"
                        :filename="course.pdfFilename" :size-bytes="course.pdfSizeBytes"
                        :fetch-blob="() => courseService.downloadPdf(course.id)"/>

          <!-- Contenu rédigé en Markdown, rendu formaté pour l'apprenant -->
          <div ref="contentRoot">
            <MarkdownContent :source="course.content"/>
          </div>
        </div>

        <!-- Barre d'actions -->
        <div class="bg-surface-tint px-6 py-4 flex items-center justify-between gap-4 flex-wrap print:hidden">
          <RouterLink
            v-if="course.moduleId"
            :to="`/modules/${course.moduleId}`"
            class="h-10 px-4 rounded-[10px] bg-white border border-input text-primary text-sm font-semibold flex items-center gap-2 hover:bg-background transition-colors"
          >
            <Icon name="arrow_back" :size="18"/>
            Retour au module
          </RouterLink>
          <span v-else></span>

          <div class="flex items-center gap-3">
            <span v-if="completeError" class="text-[13px] text-danger">{{ completeError }}</span>
            <span
              v-if="completed"
              class="h-10 px-4 rounded-[10px] bg-success/10 text-success text-sm font-semibold flex items-center gap-2"
            >
              <Icon name="check_circle" :size="18"/> Terminé
            </span>
            <button
              v-else-if="canComplete"
              :disabled="completing"
              class="h-10 px-5 rounded-[10px] bg-primary text-white text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
              @click="markCompleted"
            >
              <Icon name="check" :size="18"/>
              {{ completing ? 'Validation...' : 'Marquer comme terminé' }}
            </button>
          </div>
        </div>
      </article>

      <ContentNavigation
        class="print:hidden"
        :previous="navigation.previous.value"
        :next="navigation.next.value"
        :module-id="course.moduleId"
      />
    </div>

    <aside v-if="!readingMode" class="hidden xl:block print:hidden">
      <div class="sticky top-24 pt-10">
        <PageOutline :root="contentRoot" :content-key="course.id"/>
      </div>
    </aside>
  </div>
</template>
