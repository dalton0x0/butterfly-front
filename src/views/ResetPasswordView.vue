<script setup>
// Définition d'un mot de passe à partir d'un lien reçu par e-mail.
// La même page sert à la réinitialisation et à l'activation d'un compte créé par un
// administrateur : seuls les textes et l'appel au serveur changent.
import {computed, reactive, ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {authService} from '@/services/authService'
import {useAuthStore} from '@/stores/auth'
import {mapBackendError, validateMatch, validatePassword} from '@/utils/validators'
import Icon from '@/components/Icon.vue'
import LogoIcon from '@/components/LogoIcon.vue'
import PasswordStrengthMeter from '@/components/PasswordStrengthMeter.vue'

const props = defineProps({
  // 'reset' : mot de passe oublié. 'activation' : premier mot de passe d'un compte invité.
  mode: {type: String, default: 'reset'}
})

const isActivation = computed(() => props.mode === 'activation')

const texts = computed(() => (isActivation.value
  ? {
      title: 'Activer votre compte',
      passwordLabel: 'Mot de passe',
      subtitle: 'Choisissez votre mot de passe pour activer votre compte.',
      submit: 'Activer mon compte',
      successTitle: 'Compte activé',
      successText: 'Votre mot de passe a bien été enregistré. Vous pouvez maintenant vous connecter.',
      missingToken: "Ce lien ne contient pas de jeton d'activation. Vérifiez que vous avez ouvert "
        + "l'adresse complète, ou demandez un nouveau lien."
    }
  : {
      title: 'Nouveau mot de passe',
      passwordLabel: 'Nouveau mot de passe',
      subtitle: 'Choisissez un mot de passe solide.',
      submit: 'Enregistrer le mot de passe',
      successTitle: 'Mot de passe modifié',
      successText: 'Votre mot de passe a bien été enregistré. Par sécurité, toutes vos sessions ont été '
        + 'déconnectées, y compris sur vos autres appareils.',
      missingToken: "Ce lien ne contient pas de jeton de réinitialisation. Vérifiez que vous avez ouvert "
        + "l'adresse complète, ou demandez un nouveau lien."
    }))

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

// Le jeton est lu dans l'URL, puisque c'est ainsi que le lien de l'e-mail le transmet,
// mais il repart dans le corps de la requête : une URL se retrouve dans les journaux
// serveur, l'historique du navigateur et l'en-tête Referer.
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

const loading = ref(false)
const succeeded = ref(false)
const showPassword = ref(false)

const form = reactive({newPassword: '', confirmPassword: ''})
const errors = reactive({newPassword: '', confirmPassword: '', global: ''})

function clearError(field) {
  errors[field] = ''
  errors.global = ''
}

function validate() {
  errors.newPassword = validatePassword(form.newPassword)
  errors.confirmPassword = validateMatch(form.newPassword, form.confirmPassword)
  return !errors.newPassword && !errors.confirmPassword
}

async function handleSubmit() {
  errors.global = ''
  if (!validate()) {
    return
  }

  loading.value = true
  try {
    const payload = {
      token: token.value,
      newPassword: form.newPassword,
      confirmPassword: form.confirmPassword
    }

    if (isActivation.value) {
      await authService.activateAccount(payload)
      succeeded.value = true
      return
    }

    await authService.resetPassword(payload)
    succeeded.value = true

    // Le serveur vient de révoquer toutes les sessions. Si la personne était connectée
    // sur cet appareil, on abandonne les jetons locaux tout de suite plutôt que
    // d'attendre le 401 de la prochaine requête, qui afficherait une erreur obscure.
    if (auth.isAuthenticated) {
      auth.clearTokens()
    }
  } catch (err) {
    const {fieldErrors, globalError} = mapBackendError(err, {
      knownFields: ['newPassword', 'confirmPassword']
    })
    Object.assign(errors, fieldErrors)
    // Un jeton refusé remonte en 401, que mapBackendError traduit par défaut en message
    // d'identifiants invalides. Ici il n'y a pas d'identifiants : on remplace par un
    // message qui explique la situation et propose une porte de sortie.
    errors.global = err?.status === 401
        ? "Ce lien n'est plus valide. Il a peut-être expiré ou déjà été utilisé."
        : globalError
  } finally {
    loading.value = false
  }
}

/**
 * Renvoie vers la connexion en repartant d'un état propre.
 * <p>
 * Un simple lien ne suffirait pas : le profil resterait en mémoire, la garde de route
 * considérerait la personne comme connectée et la renverrait au tableau de bord, où
 * chaque appel échouerait faute de jetons.
 */
async function goToLogin() {
  await auth.logout()
  router.push({name: 'login'})
}
</script>

<template>
  <div class="bg-surface w-full max-w-[440px] rounded-2xl p-10 shadow-[var(--shadow-card)] flex flex-col items-center">
    <div class="w-15 h-15 rounded-full bg-surface-tint flex items-center justify-center mb-4 text-primary">
      <LogoIcon/>
    </div>

    <template v-if="succeeded">
      <h2 class="text-[22px] font-semibold text-navy mb-1">{{ texts.successTitle }}</h2>
      <p class="text-[13px] text-ink-soft text-center mb-6 leading-relaxed">{{ texts.successText }}</p>
      <button type="button"
              @click="goToLogin"
              class="w-full h-10 rounded-[10px] bg-primary text-white text-sm font-semibold flex items-center justify-center hover:opacity-90 transition-opacity">
        Se connecter
      </button>
    </template>

    <template v-else-if="!token">
      <h2 class="text-[22px] font-semibold text-navy mb-1">Lien incomplet</h2>
      <p class="text-[13px] text-ink-soft text-center mb-6 leading-relaxed">{{ texts.missingToken }}</p>
      <RouterLink to="/mot-de-passe-oublie"
                  class="w-full h-10 rounded-[10px] bg-primary text-white text-sm font-semibold flex items-center justify-center hover:opacity-90 transition-opacity">
        Demander un nouveau lien
      </RouterLink>
    </template>

    <template v-else>
      <h2 class="text-[22px] font-semibold text-navy mb-1">{{ texts.title }}</h2>
      <p class="text-[13px] text-muted mb-6 text-center">{{ texts.subtitle }}</p>

      <form class="w-full flex flex-col gap-5" @submit.prevent="handleSubmit" novalidate>
        <div v-if="errors.global" class="flex flex-col gap-2">
          <p class="text-[13px] text-danger bg-danger/8 rounded-[10px] px-3 py-2">{{ errors.global }}</p>
          <RouterLink to="/mot-de-passe-oublie" class="text-[13px] text-primary font-semibold hover:underline">
            Demander un nouveau lien
          </RouterLink>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="reset-new-password" class="text-[13px] text-ink-soft font-medium">{{ texts.passwordLabel }}</label>
          <div class="relative">
            <input
              id="reset-new-password"
              v-model="form.newPassword"
              @input="clearError('newPassword')"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="••••••••"
              class="w-full h-10 pl-10 pr-10 border rounded-[10px] text-sm text-ink outline-none transition-colors focus:border-primary"
              :class="errors.newPassword ? 'border-danger' : 'border-input'"
            />
            <Icon name="lock" :size="18" class="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/>
            <button type="button"
                    class="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-6 h-6 text-muted hover:text-ink"
                    :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
                    @click="showPassword = !showPassword">
              <Icon :name="showPassword ? 'visibility_off' : 'visibility'" :size="18"/>
            </button>
          </div>
          <PasswordStrengthMeter :password="form.newPassword"/>
          <p v-if="errors.newPassword" class="text-[12px] text-danger">{{ errors.newPassword }}</p>
          <p v-else class="text-[12px] text-muted">10 caractères minimum, une majuscule, une minuscule, un chiffre,
            un caractère spécial</p>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="reset-confirm-password" class="text-[13px] text-ink-soft font-medium">Confirmer le mot de
            passe</label>
          <div class="relative">
            <input
              id="reset-confirm-password"
              v-model="form.confirmPassword"
              @input="clearError('confirmPassword')"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="••••••••"
              class="w-full h-10 pl-10 pr-3 border rounded-[10px] text-sm text-ink outline-none transition-colors focus:border-primary"
              :class="errors.confirmPassword ? 'border-danger' : 'border-input'"
            />
            <Icon name="lock" :size="18" class="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/>
          </div>
          <p v-if="errors.confirmPassword" class="text-[12px] text-danger">{{ errors.confirmPassword }}</p>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full h-10 rounded-[10px] bg-primary text-white text-sm font-semibold flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {{ loading ? 'Enregistrement...' : texts.submit }}
        </button>

        <RouterLink to="/connexion" class="text-[13px] text-primary font-semibold hover:underline text-center">
          Retour à la connexion
        </RouterLink>
      </form>
    </template>
  </div>
</template>
