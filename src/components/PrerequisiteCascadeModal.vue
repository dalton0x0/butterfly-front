<script setup>
// Confirmation d'une assignation qui touche aussi d'autres blocs à cause des prérequis.
// Le backend refuserait l'opération seule : l'écran propose de l'appliquer avec ces blocs.
import {computed} from 'vue'
import Modal from './Modal.vue'

const props = defineProps({
  /** @type {import('@/composables/usePrerequisiteCascade').AssignmentPlan} */
  plan: {type: Object, required: true},
  // Opération sur plusieurs comptes : indique combien d'apprenants sont concernés.
  showAffectedUsers: {type: Boolean, default: false}
})

const emit = defineEmits(['confirm', 'close'])

const adding = computed(() => props.plan.prerequisitesToAdd.length > 0)
const removing = computed(() => props.plan.dependentsToRemove.length > 0)

const title = computed(() => {
  if (adding.value && removing.value) {
    return 'Ajuster les prérequis ?'
  }
  return adding.value ? 'Ajouter aussi les prérequis ?' : 'Retirer aussi les blocs dépendants ?'
})

const confirmLabel = computed(() => {
  if (adding.value && removing.value) {
    return 'Appliquer'
  }
  return adding.value ? 'Ajouter aussi' : 'Retirer aussi'
})
</script>

<template>
  <Modal @close="emit('close')">
    <div class="p-6">
      <h2 class="text-[18px] font-semibold text-ink mb-3 pr-6">{{ title }}</h2>

      <div v-if="adding" class="mb-4">
        <p class="text-[14px] text-ink-soft mb-2">
          Sans ces blocs, le bloc ajouté resterait verrouillé. Ils seront ajoutés aussi :
        </p>
        <ul class="flex flex-wrap gap-1.5">
          <li v-for="b in plan.prerequisitesToAdd" :key="b.id"
              class="text-[13px] font-medium text-primary bg-accent/15 rounded-full px-2.5 py-1">
            {{ b.name }}
          </li>
        </ul>
      </div>

      <div v-if="removing" class="mb-4">
        <p class="text-[14px] text-ink-soft mb-2">
          Ces blocs dépendent d'un bloc retiré et non terminé : ils deviendraient inaccessibles.
          Ils seront retirés aussi :
        </p>
        <ul class="flex flex-wrap gap-1.5">
          <li v-for="b in plan.dependentsToRemove" :key="b.id"
              class="text-[13px] font-medium text-danger bg-danger/8 rounded-full px-2.5 py-1">
            {{ b.name }}
          </li>
        </ul>
      </div>

      <p v-if="showAffectedUsers" class="text-[13px] text-muted mb-4">
        {{ plan.affectedUsers }} apprenant{{ plan.affectedUsers > 1 ? 's' : '' }}
        concerné{{ plan.affectedUsers > 1 ? 's' : '' }}. Les autres comptes ne changent pas.
      </p>

      <div class="flex justify-end gap-2">
        <button type="button" class="h-10 px-4 rounded-[10px] text-sm font-semibold text-ink-soft hover:bg-surface-tint"
                @click="emit('close')">
          Annuler
        </button>
        <button type="button" class="h-10 px-4 rounded-[10px] bg-primary text-white text-sm font-semibold hover:opacity-90"
                @click="emit('confirm')">
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </Modal>
</template>
