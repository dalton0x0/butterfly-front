<script setup>
// Footer identique sur toutes les pages (sauf authentification).
import LogoIcon from './LogoIcon.vue'
import config from "@/utils/config.js";
</script>

<template>
  <footer class="bg-primary-dark w-full mt-auto py-8 px-6 print:hidden">
    <div class="max-w-300 mx-auto grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-x-12 gap-y-8">
      <div class="flex flex-col gap-3">
        <div class="flex items-center gap-2 text-white text-[17px] font-semibold">
          <LogoIcon/>
          {{ config.appName }}
        </div>
        <p class="text-[13px] text-accent-soft">
          <template v-for="(line, index) in config.taglineLines" :key="index">
            {{ line }}<br v-if="index < config.taglineLines.length - 1">
          </template>
        </p>
        <p class="text-[13px] text-accent-soft">© 2026 {{ config.appName }}. Tous droits réservés.</p>
      </div>
      <div class="flex flex-col gap-2">
        <span class="text-white text-sm font-semibold mb-1">Ressources</span>
        <a href="#" class="text-[13px] text-accent-soft hover:text-white transition-colors">Documentation</a>
        <a href="#" class="text-[13px] text-accent-soft hover:text-white transition-colors">Support</a>
        <a href="#" class="text-[13px] text-accent-soft hover:text-white transition-colors">Statut</a>
      </div>
      <div class="flex flex-col gap-2">
        <span class="text-white text-sm font-semibold mb-1">Légal</span>
        <a href="#" class="text-[13px] text-accent-soft hover:text-white transition-colors">Confidentialité</a>
        <a href="#" class="text-[13px] text-accent-soft hover:text-white transition-colors">Conditions d'utilisation</a>
        <a href="#" class="text-[13px] text-accent-soft hover:text-white transition-colors">Contact</a>
      </div>
    </div>
  </footer>
</template>
