/*
  Lecture de fichiers Markdown pour créer des cours en lot.

  Le titre du cours vient, dans l'ordre : d'un en-tête YAML (title:), du premier titre
  « # » du fichier, sinon du nom du fichier. Le titre retiré du contenu n'est pas répété :
  la page du cours l'affiche déjà au-dessus du texte.
*/

// Limites du serveur (CourseRequest) : vérifiées ici pour signaler un fichier avant l'envoi.
export const MAX_COURSE_NAME = 255
export const MAX_COURSE_DESCRIPTION = 500
export const MAX_COURSE_CONTENT = 50000
export const MAX_MARKDOWN_FILES = 50

const MARKDOWN_EXTENSIONS = /\.(md|markdown|txt)$/i

/**
 * @param {string} fileName
 * @returns {boolean} vrai pour un fichier .md, .markdown ou .txt
 */
export function isMarkdownFile(fileName) {
    return MARKDOWN_EXTENSIONS.test(fileName)
}

/**
 * Titre lisible tiré d'un nom de fichier : « 02-les_boucles.md » donne « Les boucles ».
 * Le numéro en tête sert à l'ordre, pas au titre.
 *
 * @param {string} fileName
 */
export function titleFromFileName(fileName) {
    const words = fileName
        .replace(MARKDOWN_EXTENSIONS, '')
        .replace(/^\d+[\s._-]*/, '')
        .replace(/[_-]+/g, ' ')
        .trim()
    return words ? words.charAt(0).toUpperCase() + words.slice(1) : ''
}

/**
 * Sépare un en-tête YAML simple (clé: valeur) du reste du texte.
 *
 * @param {string} text
 * @returns {{meta: Record<string, string>, body: string}}
 */
export function splitFrontMatter(text) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
    if (!match) {
        return {meta: {}, body: text}
    }
    const meta = {}
    for (const line of match[1].split(/\r?\n/)) {
        const pair = /^([A-Za-z_]+)\s*:\s*(.*)$/.exec(line)
        if (pair) {
            // Les guillemets autour d'une valeur YAML ne font pas partie du texte.
            meta[pair[1].toLowerCase()] = pair[2].trim().replace(/^(["'])(.*)\1$/, '$2')
        }
    }
    return {meta, body: text.slice(match[0].length)}
}

/**
 * Prépare un cours à partir d'un fichier.
 *
 * @param {string} fileName
 * @param {string} text contenu du fichier
 * @returns {{fileName: string, name: string, description: string, content: string, errors: string[]}}
 */
export function courseFromMarkdown(fileName, text) {
    const {meta, body} = splitFrontMatter(text.replace(/^\uFEFF/, ''))
    let content = body
    let name = meta.title ?? ''

    // Premier titre « # » placé avant tout autre texte : il devient le nom du cours.
    const heading = /^\s*#[ \t]+(.+?)[ \t#]*(?:\r?\n|$)/.exec(content)
    if (heading) {
        name ||= heading[1].trim()
        if (name === heading[1].trim()) {
            content = content.slice(heading[0].length)
        }
    }
    name ||= titleFromFileName(fileName)
    content = content.trim()

    return {
        fileName,
        name,
        description: meta.description ?? '',
        content,
        errors: courseErrors({name, description: meta.description ?? '', content})
    }
}

/**
 * Mêmes règles que le serveur, rédigées pour un fichier.
 * @param {{name: string, description: string, content: string}} course
 */
export function courseErrors({name, description, content}) {
    const errors = []
    const trimmed = name.trim()
    if (trimmed.length < 2 || trimmed.length > MAX_COURSE_NAME) {
        errors.push(`Le titre doit contenir entre 2 et ${MAX_COURSE_NAME} caractères.`)
    }
    if (description.length > MAX_COURSE_DESCRIPTION) {
        errors.push(`La description dépasse ${MAX_COURSE_DESCRIPTION} caractères.`)
    }
    if (!content.trim()) {
        errors.push('Le fichier ne contient pas de texte sous le titre.')
    } else if (content.length > MAX_COURSE_CONTENT) {
        errors.push(`Le contenu dépasse ${MAX_COURSE_CONTENT.toLocaleString('fr-FR')} caractères.`)
    }
    return errors
}

/**
 * Ordre d'import : celui des noms de fichiers, avec les nombres comparés comme des nombres
 * (« 2-… » avant « 10-… »).
 *
 * @template {{fileName: string}} T
 * @param {T[]} items
 * @returns {T[]}
 */
export function sortByFileName(items) {
    return [...items].sort((a, b) => a.fileName.localeCompare(b.fileName, 'fr', {numeric: true, sensitivity: 'base'}))
}
