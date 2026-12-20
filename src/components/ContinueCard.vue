<script setup>
// Carte « Continuer » du tableau de bord apprenant : un clic mène au prochain contenu.
// Sans contenu à faire, elle explique pourquoi (correction, verrou, parcours terminé).
import {computed} from 'vue'
import {nextStepCard} from '@/utils/nextStep'
import Icon from './Icon.vue'

const props = defineProps({
  // nextStep du tableau de bord.
  step: {type: Object, default: null}
})

const card = computed(() => nextStepCard(props.step))
</script>

<template>
  <RouterLink
    v-if="card"
    :to="card.to"
    class="group bg-surface rounded-2xl shadow-[var(--shadow-card)] p-5 flex items-center gap-4 hover:shadow-md transition-shadow"
  >
    <div class="w-12 h-12 rounded-xl bg-surface-tint text-primary flex items-center justify-center shrink-0">
      <Icon :name="card.icon" :size="26"/>
    </div>
    <div class="flex-1 min-w-0">
      <p class="text-[12px] font-semibold uppercase tracking-wide text-muted">{{ card.label }}</p>
      <h2 class="text-[19px] font-semibold text-navy truncate">{{ card.title }}</h2>
      <p class="text-[13px] text-ink-soft truncate">{{ card.context }}</p>
      <!-- Le jaune sert à l'icône seule : en texte, il serait trop peu lisible sur fond blanc. -->
      <p v-if="card.note" class="text-[13px] text-ink-soft mt-1 flex items-center gap-1">
        <Icon name="hourglass_top" :size="15" class="text-warning"/> {{ card.note }}
      </p>
    </div>
    <span class="shrink-0 h-10 px-4 rounded-[10px] bg-primary text-white text-sm font-semibold hidden sm:inline-flex items-center gap-1 group-hover:bg-primary-dark transition-colors">
      {{ card.action }}
      <Icon name="chevron_right" :size="18"/>
    </span>
  </RouterLink>
</template>
