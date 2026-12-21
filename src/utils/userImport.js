/*
  Correspondance entre les colonnes d'un CSV et les champs d'un utilisateur.

  Les colonnes sont devinées à partir des en-têtes usuels, puis l'utilisateur corrige.
  Les valeurs de rôle et de promotion sont traduites ici : le serveur reçoit un rôle
  connu et un identifiant de promotion. Une valeur inconnue devient une erreur de la ligne.
*/
import {ROLES} from '@/utils/roles'
import {normalize} from '@/utils/text'

export const MAX_IMPORT_ROWS = 500

export const IMPORT_FIELDS = [
    {key: 'firstName', label: 'Prénom', required: true, aliases: ['prenom', 'first name', 'firstname', 'given name']},
    {
        key: 'lastName', label: 'Nom', required: true,
        aliases: ['nom', 'nom de famille', 'last name', 'lastname', 'surname', 'family name']
    },
    {
        key: 'email', label: 'E-mail', required: true,
        aliases: ['email', 'e-mail', 'mail', 'courriel', 'adresse e-mail', 'adresse email', 'adresse mail']
    },
    {key: 'role', label: 'Rôle', required: false, aliases: ['role', 'profil', 'type de compte']},
    {key: 'promotion', label: 'Promotion', required: false, aliases: ['promotion', 'promo', 'classe', 'groupe']}
]

// Valeurs reconnues dans la colonne Rôle, sans accents ni majuscules.
const ROLE_VALUES = {
    [ROLES.USER]: ['user', 'apprenant', 'apprenante', 'etudiant', 'etudiante', 'eleve', 'stagiaire', 'learner', 'student'],
    [ROLES.TEACHER]: ['teacher', 'formateur', 'formatrice', 'enseignant', 'enseignante', 'professeur', 'prof', 'trainer'],
    [ROLES.MANAGER]: ['manager', 'gestionnaire'],
    // Reconnu pour que le serveur explique pourquoi un administrateur ne s'importe pas.
    [ROLES.ADMIN]: ['admin', 'administrateur', 'administratrice']
}

// Un alias court (« nom ») ne se cherche qu'à l'identique : « prenom » le contient.
const MIN_PARTIAL_ALIAS = 4

/**
 * Devine la colonne de chaque champ. Une colonne ne sert qu'à un champ.
 *
 * @param {string[]} headers
 * @returns {Record<string, number|null>} index de colonne par champ, null si aucune
 */
export function guessMapping(headers) {
    const normalized = headers.map(normalize)
    const used = new Set()
    const mapping = {}

    const pick = (predicate) => normalized.findIndex((header, index) => !used.has(index) && predicate(header))
    for (const field of IMPORT_FIELDS) {
        let index = pick((header) => field.aliases.includes(header))
        if (index === -1) {
            index = pick((header) => field.aliases.some((alias) => alias.length >= MIN_PARTIAL_ALIAS && header.includes(alias)))
        }
        mapping[field.key] = index === -1 ? null : index
        if (index !== -1) {
            used.add(index)
        }
    }
    return mapping
}

/**
 * @param {Record<string, number|null>} mapping
 * @returns {string[]} libellés des champs obligatoires sans colonne
 */
export function missingFields(mapping) {
    return IMPORT_FIELDS.filter((field) => field.required && mapping[field.key] == null).map((field) => field.label)
}

/**
 * @param {string} value
 * @returns {string|null|undefined} le rôle, null si la cellule est vide, undefined si inconnu
 */
export function parseRole(value) {
    const key = normalize(value)
    if (!key) {
        return null
    }
    return Object.keys(ROLE_VALUES).find((role) => role.toLowerCase() === key || ROLE_VALUES[role].includes(key))
}

/**
 * @param {string} value
 * @param {Array<{id: number, name: string}>} promotions
 * @returns {number|null|undefined} l'identifiant, null si la cellule est vide, undefined si inconnue
 */
export function matchPromotion(value, promotions) {
    const key = normalize(value)
    if (!key) {
        return null
    }
    return promotions.find((promotion) => normalize(promotion.name) === key)?.id
}

/**
 * Construit les lignes à envoyer et les erreurs repérées sur place.
 *
 * @param {Array<{line: number, cells: string[]}>} records
 * @param {Record<string, number|null>} mapping
 * @param {{role: string, promotionId: number|null}} defaults valeurs des cellules vides
 * @param {Array<{id: number, name: string}>} promotions
 * @returns {Array<{line: number, firstName: string, lastName: string, email: string,
 *   payload: object|null, errors: string[]}>} payload null quand la ligne a une erreur
 */
export function buildImportRows(records, mapping, defaults, promotions) {
    const cell = (record, key) => (mapping[key] == null ? '' : record.cells[mapping[key]] ?? '').trim()
    // Doublons repérés sur tout le fichier : une ligne en erreur n'est pas envoyée au
    // serveur, qui ne verrait donc pas son adresse reprise plus bas.
    const firstLineByEmail = new Map()

    return records.map((record) => {
        const errors = []
        const email = cell(record, 'email')
        const emailKey = normalize(email)
        if (emailKey) {
            if (firstLineByEmail.has(emailKey)) {
                errors.push(`Adresse déjà présente à la ligne ${firstLineByEmail.get(emailKey)} du fichier.`)
            } else {
                firstLineByEmail.set(emailKey, record.line)
            }
        }
        const roleCell = cell(record, 'role')
        const parsedRole = parseRole(roleCell)
        if (parsedRole === undefined) {
            errors.push(`Rôle « ${roleCell} » inconnu.`)
        }
        // Un rôle inconnu n'est pas remplacé par le rôle par défaut : la ligne est en erreur.
        const role = parsedRole === undefined ? null : parsedRole ?? defaults.role

        const promotionCell = cell(record, 'promotion')
        let promotionId = matchPromotion(promotionCell, promotions)
        if (promotionId === undefined) {
            errors.push(`Promotion « ${promotionCell} » introuvable.`)
        }
        // La promotion par défaut ne vaut que pour les apprenants : un formateur n'en a pas.
        if (promotionId === null && role === ROLES.USER) {
            promotionId = defaults.promotionId ?? null
        }

        const row = {
            line: record.line,
            firstName: cell(record, 'firstName'),
            lastName: cell(record, 'lastName'),
            email
        }
        return {
            ...row,
            role,
            errors,
            payload: errors.length ? null : {...row, role, promotionId: promotionId ?? null}
        }
    })
}

/**
 * Réunit les erreurs repérées sur place et le rapport du serveur, dans l'ordre du fichier.
 *
 * @param {ReturnType<typeof buildImportRows>} rows
 * @param {{rows: Array<{line: number, status: string, errors: string[], userId?: number}>}|null} report
 * @returns {Array<{line: number, name: string, email: string, role: string, status: string, errors: string[]}>}
 */
export function mergeReport(rows, report) {
    const byLine = new Map((report?.rows ?? []).map((result) => [result.line, result]))
    return rows.map((row) => {
        const result = byLine.get(row.line)
        const status = row.errors.length ? 'ERROR' : result?.status ?? 'ERROR'
        return {
            line: row.line,
            name: `${row.firstName} ${row.lastName}`.trim(),
            email: row.email,
            role: row.role,
            status,
            userId: result?.userId,
            errors: row.errors.length ? row.errors : result?.errors ?? []
        }
    })
}

/**
 * Modèle de fichier à télécharger. Le BOM fait lire l'UTF-8 à Excel.
 */
export function templateCsv() {
    return '\uFEFFprenom;nom;email;role;promotion\r\nAlice;Martin;alice.martin@exemple.fr;apprenant;\r\n'
}
