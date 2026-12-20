<script setup>
// Layout principal : barre du haut, barre latérale de navigation, contenu et pied de page.
// Le contenu se décale de la largeur de la barre latérale, réduite ou non, sur grand écran.
import AppNavbar from '@/components/AppNavbar.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import AppFooter from '@/components/AppFooter.vue'
import EmailVerificationBanner from '@/components/EmailVerificationBanner.vue'
import {useSidebar} from '@/composables/useSidebar'

const {collapsed} = useSidebar()
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <AppNavbar/>
    <AppSidebar/>
    <div class="pt-16 flex-1 flex flex-col transition-[padding] duration-200"
         :class="collapsed ? 'md:pl-[72px]' : 'md:pl-60'">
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
