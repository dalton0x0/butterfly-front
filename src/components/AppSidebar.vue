<script setup>
// Barre latérale de navigation, par rôle.
//
// Grand écran : colonne fixe à gauche, réductible aux icônes (choix mémorisé).
// Petit écran : tiroir ouvert par le bouton menu de la barre du haut.
// Un groupe (Utilisateurs) se déplie. Il s'ouvre tout seul quand la page affichée est
// l'un de ses liens. Réduite, la barre ouvre la première page du groupe au clic.
import {computed, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {useAuthStore} from '@/stores/auth'
import {useSidebar} from '@/composables/useSidebar'
import {useNavData} from '@/composables/useNavData'
import {buildNavigation, isLinkActive} from '@/utils/navigation'
import {LEARNING_ROUTE_NAMES} from '@/utils/blockNavigation'
import {ROLES} from '@/utils/roles'
import Icon from './Icon.vue'
import BlockNav from './BlockNav.vue'

const auth = useAuthStore()
const route = useRoute()
const {collapsed, mobileOpen, toggleCollapsed, closeMobile} = useSidebar()
const navData = useNavData()

const items = computed(() => buildNavigation({
  isAdmin: auth.isAdmin,
  isManager: auth.isManager,
  isTeacher: auth.isTeacher,
  canReview: auth.canReview
}, {counts: navData.counts.value, promotions: navData.promotions.value}))

// match : sous-pages qui rendent l'entrée active, par exemple l'édition d'un bloc pour
// le groupe Contenus.
function isActive(item) {
  const matched = (item.match ?? []).some((prefix) => route.path.startsWith(prefix))
  if (item.children) {
    return matched || item.children.some((child) => isActive(child))
  }
  return matched || isLinkActive(item.to, route)
}

// Groupes ouverts, par libellé. Celui de la page affichée s'ouvre à chaque navigation.
const openGroups = ref(new Set())

function openActiveGroups() {
  items.value
    .filter((item) => item.children && isActive(item))
    .forEach((item) => openGroups.value.add(item.label))
}

watch(() => route.fullPath, () => {
  openActiveGroups()
  closeMobile()
  navData.refresh(auth)
}, {immediate: true})

// Les promotions arrivent après le premier affichage : le lien de la page en cours peut
// n'exister qu'à ce moment-là.
watch(items, openActiveGroups)

// Un autre compte dans le même onglet : ses propres compteurs, sans attendre la minute.
watch(() => auth.user?.id, () => navData.refresh(auth, {force: true}))

function toggleGroup(label) {
  const next = new Set(openGroups.value)
  if (next.has(label)) {
    next.delete(label)
  } else {
    next.add(label)
  }
  openGroups.value = next
}

// Barre réduite sur grand écran seulement : le tiroir mobile montre toujours les libellés.
const showLabels = computed(() => !collapsed.value || mobileOpen.value)

// Apprenant dans un bloc : la barre montre la navigation du bloc. Réduite, elle garde les
// icônes de la navigation principale, la navigation du bloc n'ayant pas de version réduite.
const showBlockNav = computed(() =>
  auth.role === ROLES.USER && showLabels.value && LEARNING_ROUTE_NAMES.includes(route.name)
)

// Dans un bloc, le bouton « Menu » rouvre la navigation principale (exercices, quiz,
// badges...) sans repasser par le tableau de bord. Changer de page referme ce menu.
const mainMenuOpen = ref(false)
watch(() => route.fullPath, () => {
  mainMenuOpen.value = false
})
const blockNavVisible = computed(() => showBlockNav.value && !mainMenuOpen.value)

const linkClass = (active) => active
  ? 'bg-surface-tint text-primary font-semibold'
  : 'text-ink-soft hover:bg-surface-hover hover:text-ink'
</script>

<template>
  <!-- Voile du tiroir mobile : ferme au clic -->
  <div v-if="mobileOpen" class="md:hidden print:hidden fixed inset-0 top-16 z-30 bg-ink/30" @click="closeMobile"></div>

  <aside
    class="print:hidden fixed top-16 bottom-0 left-0 z-40 md:sticky md:z-auto md:self-start md:h-[calc(100dvh-4rem)] shrink-0 bg-surface border-r border-line flex flex-col transition-[width,transform] duration-200"
    :class="[
      mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0',
      collapsed ? 'md:w-[72px]' : 'md:w-68'
    ]"
  >
    <nav v-if="blockNavVisible" class="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigation du bloc">
      <button
        type="button"
        class="w-full flex items-center gap-2 px-2 h-9 mb-2 rounded-[10px] text-[14px] font-semibold text-ink-soft border border-line hover:bg-surface-hover hover:text-ink transition-colors"
        :aria-expanded="false"
        @click="mainMenuOpen = true"
      >
        <Icon name="menu" :size="18"/>
        <span class="flex-1 text-left">Menu</span>
        <Icon name="chevron_right" :size="18"/>
      </button>
      <BlockNav/>
    </nav>
    <nav v-else class="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1" aria-label="Navigation principale">
      <!-- Menu ouvert depuis un bloc : le retour au bloc vient en premier -->
      <button
        v-if="showBlockNav"
        type="button"
        class="w-full flex items-center gap-2 px-2 h-9 mb-2 rounded-[10px] text-[14px] font-semibold text-primary border border-line hover:bg-surface-tint transition-colors"
        :aria-expanded="true"
        @click="mainMenuOpen = false"
      >
        <Icon name="chevron_left" :size="18"/>
        <span class="flex-1 text-left">Revenir au bloc</span>
      </button>
      <template v-for="item in items" :key="item.label">
        <!-- Groupe qui se déplie -->
        <template v-if="item.children">
          <button
            v-if="showLabels"
            type="button"
            class="w-full flex items-center gap-3 px-3 h-10 rounded-[10px] text-[14px] transition-colors"
            :class="linkClass(isActive(item) && !openGroups.has(item.label))"
            :aria-expanded="openGroups.has(item.label)"
            @click="toggleGroup(item.label)"
          >
            <Icon :name="item.icon" :size="20" class="shrink-0"/>
            <span class="flex-1 text-left">{{ item.label }}</span>
            <Icon name="keyboard_arrow_down" :size="18" class="transition-transform"
                  :class="{ 'rotate-180': openGroups.has(item.label) }"/>
          </button>
          <RouterLink
            v-else
            :to="item.children[0].to"
            :title="item.label"
            class="flex items-center justify-center h-10 rounded-[10px] transition-colors"
            :class="linkClass(isActive(item))"
          >
            <Icon :name="item.icon" :size="20"/>
            <span class="sr-only">{{ item.label }}</span>
          </RouterLink>

          <div v-if="showLabels && openGroups.has(item.label)" class="ml-[22px] pl-3 border-l border-line flex flex-col gap-0.5 mb-1">
            <RouterLink
              v-for="child in item.children"
              :key="child.to"
              :to="child.to"
              class="px-3 h-9 flex items-center gap-2 rounded-[10px] text-[14px] transition-colors"
              :class="linkClass(isActive(child))"
              :aria-current="isActive(child) ? 'page' : undefined"
            >
              <span class="flex-1 truncate">{{ child.label }}</span>
              <span v-if="child.count != null" class="text-[12px] text-muted tabular-nums">{{ child.count }}</span>
            </RouterLink>
          </div>
        </template>

        <!-- Lien simple -->
        <RouterLink
          v-else
          :to="item.to"
          :title="showLabels ? undefined : item.label"
          class="flex items-center gap-3 h-10 rounded-[10px] text-[14px] transition-colors"
          :class="[linkClass(isActive(item)), showLabels ? 'px-3' : 'justify-center']"
          :aria-current="isActive(item) ? 'page' : undefined"
        >
          <Icon :name="item.icon" :size="20" class="shrink-0"/>
          <template v-if="showLabels">
            <span class="flex-1">{{ item.label }}</span>
            <!-- Pastille seulement s'il y a quelque chose à faire : un zéro n'apprend rien. -->
            <span v-if="item.count > 0"
                  class="min-w-5 h-5 px-1.5 rounded-full bg-primary text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
              {{ item.count }}
            </span>
          </template>
          <span v-else class="sr-only">{{ item.label }}</span>
        </RouterLink>
      </template>
    </nav>

    <!-- Réduire ou déplier (grand écran) -->
    <button
      type="button"
      class="hidden md:flex items-center gap-3 h-11 px-6 border-t border-line text-[13px] text-muted hover:text-ink transition-colors"
      :class="{ 'justify-center px-0': collapsed }"
      :aria-label="collapsed ? 'Déplier la barre latérale' : 'Réduire la barre latérale'"
      @click="toggleCollapsed"
    >
      <Icon :name="collapsed ? 'left_panel_open' : 'left_panel_close'" :size="20"/>
      <span v-if="!collapsed">Réduire</span>
    </button>
  </aside>
</template>
