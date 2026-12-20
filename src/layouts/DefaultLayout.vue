<script setup>
// Layout principal : barre du haut, barre latérale de navigation, contenu et pied de page.
// Le contenu se décale de la largeur de la barre latérale, réduite ou non, sur grand écran.
// En mode lecture, la barre latérale disparaît et le contenu prend toute la largeur.
import {watch} from 'vue'
import {useRoute} from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import AppFooter from '@/components/AppFooter.vue'
import EmailVerificationBanner from '@/components/EmailVerificationBanner.vue'
import {useSidebar} from '@/composables/useSidebar'

const route = useRoute()
const {collapsed, readingMode} = useSidebar()

// Le mode lecture suit l'apprenant de cours en cours, et cesse sur toute autre page.
watch(() => route.name, (name) => {
  if (name !== 'course') {
    readingMode.value = false
  }
})
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <AppNavbar/>
    <AppSidebar v-if="!readingMode"/>
    <div class="pt-16 flex-1 flex flex-col transition-[padding] duration-200"
         :class="readingMode ? '' : collapsed ? 'md:pl-[72px]' : 'md:pl-60'">
      <EmailVerificationBanner/>
      <main class="flex-grow pt-6 pb-10 px-4 md:px-6">
        <div class="max-w-[1200px] mx-auto w-full">
          <slot/>
        </div>
      </main>
      <AppFooter/>
    </div>
  </div>
</template>
