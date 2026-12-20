<script setup>
// Indicateur d'un tableau de bord : une icône, un nombre, un libellé.
// Partagé par les tableaux de bord de chaque rôle pour qu'ils se ressemblent.
// Avec « to », la carte devient un lien vers la liste qui détaille le nombre.
import Icon from './Icon.vue'

defineProps({
  label: {type: String, required: true},
  value: {type: [Number, String], required: true},
  icon: {type: String, required: true},
  to: {type: String, default: null}
})
</script>

<template>
  <component
    :is="to ? 'RouterLink' : 'div'"
    :to="to ?? undefined"
    class="bg-surface rounded-2xl shadow-[var(--shadow-card)] p-5 flex items-center gap-4"
    :class="{ 'hover:shadow-md hover:-translate-y-0.5 transition-all': to }"
  >
    <div class="w-11 h-11 rounded-full bg-accent/15 text-primary flex items-center justify-center shrink-0">
      <Icon :name="icon" :size="22"/>
    </div>
    <div class="min-w-0">
      <p class="text-[26px] font-semibold text-navy leading-none tabular-nums">{{ value }}</p>
      <p class="text-[13px] text-ink-soft mt-1 truncate">{{ label }}</p>
    </div>
    <Icon v-if="to" name="chevron_right" :size="20" class="text-muted ml-auto shrink-0"/>
  </component>
</template>
