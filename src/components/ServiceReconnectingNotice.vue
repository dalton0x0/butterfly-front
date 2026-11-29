<script setup>
// Message affiché pendant qu'une requête attend le retour du backend, le plus souvent
// pendant un déploiement. Il disparaît seul dès que la requête aboutit ou abandonne.
// Placé dans App.vue pour couvrir les deux layouts.
import {isReconnecting} from '@/services/serviceAvailability'
import Icon from './Icon.vue'
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isReconnecting"
      class="fixed bottom-6 right-6 left-6 sm:left-auto sm:max-w-[420px] z-50 flex items-center gap-3 rounded-[12px] px-4 py-3 shadow-[var(--shadow-card)] bg-primary-dark text-white"
      role="status"
      aria-live="polite"
    >
      <Icon name="refresh" :size="20" class="shrink-0 motion-safe:animate-spin"/>
      <p class="flex-1 text-[14px] leading-snug">
        Mise à jour en cours, reconnexion au serveur...
      </p>
    </div>
  </Teleport>
</template>
