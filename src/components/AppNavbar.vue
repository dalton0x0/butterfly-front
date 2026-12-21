<script setup>
// Barre du haut, identique sur toutes les pages (sauf authentification) : logo, recherche
// et menu du compte. La navigation est dans la barre latérale (AppSidebar).
import {computed, ref} from 'vue'
import {useRouter} from 'vue-router'
import {useAuthStore} from '@/stores/auth'
import Icon from './Icon.vue'
import LogoIcon from './LogoIcon.vue'
import Avatar from './Avatar.vue'
import CommandPalette from './CommandPalette.vue'
import config from '@/utils/config.js'
import {useSidebar} from '@/composables/useSidebar'

const auth = useAuthStore()
const router = useRouter()

const homeLink = computed(() => {
  if (auth.hasGlobalScope) {
    return '/admin'
  }
  if (auth.isTeacher) {
    return '/formateur'
  }
  return '/'
})

const userMenuOpen = ref(false)
const {mobileOpen, toggleMobile, readingMode} = useSidebar()

async function logout() {
  userMenuOpen.value = false
  await auth.logout()
  router.push('/connexion')
}
</script>

<template>
  <header class="fixed top-0 left-0 w-full z-50 bg-primary-dark shadow-sm h-16 print:hidden">
    <!-- relative : repère de la recherche, centrée dans la barre -->
    <div class="relative flex items-center justify-between px-4 md:px-6 w-full h-full">
      <div class="flex items-center gap-2">
        <!-- Tiroir de navigation (petit écran) -->
        <!-- Pas de menu en mode lecture : la barre latérale est masquée. -->
        <button v-if="!readingMode" class="md:hidden text-white p-2 -ml-2" :aria-label="mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'"
                :aria-expanded="mobileOpen" @click="toggleMobile">
          <Icon :name="mobileOpen ? 'close' : 'menu'"/>
        </button>
        <RouterLink :to="homeLink" class="flex items-center gap-2 text-white font-bold text-[17px] tracking-tight">
          <LogoIcon/>
          {{ config.appName }}
        </RouterLink>
      </div>

      <!-- Actions à droite -->
      <div class="flex items-center gap-2">
        <!-- Recherche globale et accès rapide aux pages (Ctrl+K). Centrée dans la barre à
             partir des tablettes, à côté du compte sur mobile. Un seul composant dans les
             deux cas : deux instances réagiraient deux fois au raccourci. -->
        <div class="sm:absolute sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2">
          <CommandPalette/>
        </div>

        <!-- Menu utilisateur -->
        <div class="relative">
          <button
            class="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full hover:bg-white/10 transition-colors text-white ml-1"
            aria-label="Menu utilisateur"
            @click="userMenuOpen = !userMenuOpen"
          >
            <span class="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center ring-1 ring-white/30">
              <Avatar :src="auth.user?.avatar" :name="auth.fullName" :size="32"/>
            </span>
            <Icon name="keyboard_arrow_down" :size="18" class="hidden sm:block transition-transform"
                  :class="{ 'rotate-180': userMenuOpen }"/>
          </button>

          <!-- Dropdown -->
          <transition name="dropdown">
            <div
              v-if="userMenuOpen"
              class="absolute right-0 mt-2 w-60 bg-surface rounded-2xl shadow-lg border border-line overflow-hidden z-50"
            >
              <!-- En-tete -->
              <div class="px-4 py-3 border-b border-line-soft flex items-center gap-3">
                <Avatar :src="auth.user?.avatar" :name="auth.fullName" :size="40"/>
                <div class="min-w-0">
                  <p class="text-[15px] font-semibold text-ink truncate">{{ auth.fullName }}</p>
                  <p class="text-[13px] text-muted truncate">{{ auth.user?.email }}</p>
                </div>
              </div>
              <!-- Liens -->
              <RouterLink
                to="/profil"
                class="flex items-center gap-3 px-4 py-2.5 text-[14px] text-ink hover:bg-surface-tint transition-colors"
                @click="userMenuOpen = false"
              >
                <Icon name="person" :size="20" class="text-muted"/>
                Mon profil
              </RouterLink>
              <div class="border-t border-line-soft">
                <button
                  class="w-full flex items-center gap-3 px-4 py-2.5 text-[14px] text-[#ba1a1a] hover:bg-[#ba1a1a]/8 transition-colors"
                  @click="logout"
                >
                  <Icon name="logout" :size="20"/>
                  Déconnexion
                </button>
              </div>
            </div>
          </transition>
        </div>
      </div>
    </div>
  </header>

  <!-- Couche transparente : ferme les menus au clic extérieur -->
  <div
    v-if="userMenuOpen"
    class="fixed inset-0 z-40"
    @click="userMenuOpen = false"
  ></div>
</template>

<style scoped>
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
