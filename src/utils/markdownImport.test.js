import {describe, expect, it} from 'vitest'
import {
    courseErrors,
    courseFromMarkdown,
    isMarkdownFile,
    MAX_COURSE_CONTENT,
    sortByFileName,
    splitFrontMatter,
    titleFromFileName
} from './markdownImport'

describe('titleFromFileName', () => {
    it('retire le numéro, l\'extension et les tirets', () => {
        expect(titleFromFileName('02-les_boucles.md')).toBe('Les boucles')
        expect(titleFromFileName('Introduction.markdown')).toBe('Introduction')
        expect(titleFromFileName('10.md')).toBe('')
    })
})

describe('isMarkdownFile', () => {
    it('accepte .md, .markdown et .txt', () => {
        expect(isMarkdownFile('cours.MD')).toBe(true)
        expect(isMarkdownFile('notes.txt')).toBe(true)
        expect(isMarkdownFile('image.png')).toBe(false)
    })
})

describe('splitFrontMatter', () => {
    it('lit un en-tête YAML simple', () => {
        const {meta, body} = splitFrontMatter('---\ntitle: "Les boucles"\ndescription: for et while\n---\nTexte')
        expect(meta).toEqual({title: 'Les boucles', description: 'for et while'})
        expect(body).toBe('Texte')
    })

    it('laisse le texte intact sans en-tête', () => {
        expect(splitFrontMatter('# Titre\nTexte')).toEqual({meta: {}, body: '# Titre\nTexte'})
    })
})

describe('courseFromMarkdown', () => {
    it('prend le premier titre comme nom et le retire du contenu', () => {
        const course = courseFromMarkdown('01-intro.md', '\uFEFF# Introduction à Java\n\nPremier paragraphe.\n\n## Suite\n')
        expect(course).toMatchObject({name: 'Introduction à Java', content: 'Premier paragraphe.\n\n## Suite', errors: []})
    })

    it('préfère le titre de l\'en-tête et garde alors le titre « # » dans le texte', () => {
        const course = courseFromMarkdown('a.md', '---\ntitle: Les boucles\n---\n# Partie 1\nTexte')
        expect(course.name).toBe('Les boucles')
        expect(course.content).toBe('# Partie 1\nTexte')
    })

    it('se replie sur le nom du fichier', () => {
        expect(courseFromMarkdown('03-les-tableaux.md', 'Du texte sans titre.').name).toBe('Les tableaux')
    })

    it('signale un fichier sans texte sous le titre', () => {
        expect(courseFromMarkdown('a.md', '# Seul titre\n').errors).toEqual(['Le fichier ne contient pas de texte sous le titre.'])
    })
})

describe('courseErrors', () => {
    it('vérifie les limites du serveur', () => {
        expect(courseErrors({name: 'A', description: '', content: 'x'})).toHaveLength(1)
        // toLocaleString place une espace insécable fine dans « 50 000 » : \s la reconnaît.
        const [error] = courseErrors({name: 'Cours', description: '', content: 'x'.repeat(MAX_COURSE_CONTENT + 1)})
        expect(error).toMatch(/^Le contenu dépasse 50\s000 caractères\.$/)
    })
})

describe('sortByFileName', () => {
    it('compare les numéros comme des nombres', () => {
        const sorted = sortByFileName([{fileName: '10-fin.md'}, {fileName: '2-milieu.md'}, {fileName: '1-debut.md'}])
        expect(sorted.map((item) => item.fileName)).toEqual(['1-debut.md', '2-milieu.md', '10-fin.md'])
    })
})
