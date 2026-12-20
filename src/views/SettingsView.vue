<script setup>
// Réglages de la plateforme, pour l'administrateur et le gestionnaire.
// Ils étaient sur le tableau de bord, toujours visibles alors qu'on les change rarement :
// ils ont maintenant leur page, ouverte depuis la barre latérale.
import PlatformSettingsCard from '@/components/PlatformSettingsCard.vue'
import Breadcrumb from '@/components/Breadcrumb.vue'
</script>

<template>
  <Breadcrumb :items="[{ label: 'Tableau de bord', to: '/admin' }, { label: 'Réglages' }]"/>
  <h1 class="text-[30px] font-semibold text-navy mb-6">Réglages</h1>
  <div class="max-w-[720px]">
    <PlatformSettingsCard/>
  </div>
</template>
