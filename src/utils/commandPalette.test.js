import {describe, expect, it} from 'vitest'
import {filterPages, isPaletteShortcut, MAX_FILTERED_PAGES, paletteSections, shortcutLabel} from './commandPalette'
import {normalize} from './text'

const NAV = [
    {label: 'Tableau de bord', to: '/admin', icon: 'dashboard'},
    {label: 'Utilisateurs', icon: 'group', children: [
        {label: 'Apprenants', to: '/admin/utilisateurs?role=USER'},
        {label: 'Formateurs', to: '/admin/utilisateurs?role=TEACHER'}
    ]},
    {label: 'Promotions', icon: 'school', children: [
        {label: 'CDA 2026', to: '/admin/utilisateurs?promotion=2', dynamic: true},
        {label: 'Toutes les promotions', to: '/admin/promotions'}
    ]},
    {label: 'Réglages', to: '/admin/reglages', icon: 'settings'}
]

describe('normalize', () => {
    it('ignore la casse et les accents', () => {
        expect(normalize('  Réglages ')).toBe('reglages')
        expect(normalize(undefined)).toBe('')
    })
})

describe('paletteSections', () => {
    it('aplatit les groupes en gardant leur nom en contexte', () => {
        const pages = paletteSections(NAV)
        expect(pages.map((p) => p.title)).toEqual(
            ['Tableau de bord', 'Apprenants', 'Formateurs', 'CDA 2026', 'Toutes les promotions', 'Réglages', 'Mon profil'])
        expect(pages[1]).toMatchObject({context: 'Utilisateurs', icon: 'group', to: '/admin/utilisateurs?role=USER', type: 'PAGE'})
    })
})

describe('filterPages', () => {
    const pages = paletteSections(NAV)

    it('propose le menu sans saisie, sans les promotions une à une', () => {
        const titles = filterPages(pages, ' ').map((p) => p.title)
        expect(titles).toContain('Toutes les promotions')
        expect(titles).not.toContain('CDA 2026')
    })

    it('trouve une promotion à la recherche', () => {
        expect(filterPages(pages, 'cda').map((p) => p.title)).toEqual(['CDA 2026'])
    })

    it('trouve sans accent et par le contexte', () => {
        expect(filterPages(pages, 'reglage').map((p) => p.title)).toEqual(['Réglages'])
        expect(filterPages(pages, 'util form').map((p) => p.title)).toEqual(['Formateurs'])
    })

    it('limite la liste filtrée', () => {
        const many = Array.from({length: 10}, (_, i) => ({title: `Page ${i}`, context: '', to: `/${i}`}))
        expect(filterPages(many, 'page')).toHaveLength(MAX_FILTERED_PAGES)
    })
})

describe('raccourci', () => {
    it('affiche ⌘K sur Mac et Ctrl K ailleurs', () => {
        expect(shortcutLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X)')).toBe('⌘K')
        expect(shortcutLabel('Mozilla/5.0 (Windows NT 10.0)')).toBe('Ctrl K')
    })

    it('reconnaît Ctrl+K et ⌘K seulement', () => {
        expect(isPaletteShortcut({ctrlKey: true, key: 'k'})).toBe(true)
        expect(isPaletteShortcut({metaKey: true, key: 'K'})).toBe(true)
        expect(isPaletteShortcut({key: 'k'})).toBe(false)
        expect(isPaletteShortcut({ctrlKey: true, altKey: true, key: 'k'})).toBe(false)
    })
})
