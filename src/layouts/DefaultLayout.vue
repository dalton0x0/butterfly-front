<script setup>
// Layout principal : barre du haut, barre latérale de navigation, contenu et pied de page.
// Sur grand écran, la barre latérale et le contenu sont côte à côte. La barre reste collée
// sous la barre du haut (sticky) puis remonte avec la page : le pied de page, en dessous,
// prend toute la largeur comme la barre du haut.
// En mode lecture, la barre latérale disparaît et le contenu prend toute la largeur.
import {watch} from 'vue'
import {useRoute} from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import AppFooter from '@/components/AppFooter.vue'
import EmailVerificationBanner from '@/components/EmailVerificationBanner.vue'
import {useSidebar} from '@/composables/useSidebar'

const route = useRoute()
const {readingMode} = useSidebar()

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
    <div class="pt-16 print:pt-0 flex-1 flex">
      <AppSidebar v-if="!readingMode"/>
      <div class="flex-1 min-w-0 flex flex-col">
        <EmailVerificationBanner/>
        <main class="flex-grow pt-6 pb-10 px-4 md:px-6 print:p-0">
          <div class="max-w-[1200px] mx-auto w-full">
            <slot/>
          </div>
        </main>
      </div>
    </div>
    <AppFooter/>
  </div>
</template>
