// État de la barre latérale, partagé entre la barre du haut et la barre latérale.
//
// - collapsed : barre réduite aux icônes sur grand écran, mémorisée dans le navigateur ;
// - mobileOpen : tiroir ouvert sur petit écran, jamais mémorisé ;
// - readingMode : mode lecture d'un cours, qui masque les barres latérales. Jamais
//   mémorisé : il se quitte en quittant la lecture.
// L'état vit au niveau du module : chaque composant qui appelle useSidebar() voit le même.
import {ref, watch} from 'vue'

const STORAGE_KEY = 'butterfly.sidebar.collapsed'

function readCollapsed() {
    try {
        return localStorage.getItem(STORAGE_KEY) === 'true'
    } catch {
        // Stockage indisponible (navigation privée stricte) : barre dépliée par défaut.
        return false
    }
}

const collapsed = ref(readCollapsed())
const mobileOpen = ref(false)
const readingMode = ref(false)

watch(collapsed, (value) => {
    try {
        localStorage.setItem(STORAGE_KEY, String(value))
    } catch {
        // Préférence non mémorisée : sans conséquence.
    }
})

export function useSidebar() {
    return {
        collapsed,
        mobileOpen,
        readingMode,
        toggleReadingMode: () => {
            readingMode.value = !readingMode.value
        },
        toggleCollapsed: () => {
            collapsed.value = !collapsed.value
        },
        toggleMobile: () => {
            mobileOpen.value = !mobileOpen.value
        },
        closeMobile: () => {
            mobileOpen.value = false
        }
    }
}
