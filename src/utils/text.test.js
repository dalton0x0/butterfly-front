import {describe, expect, it} from 'vitest'
import {normalize, slugify} from './text'

describe('normalize', () => {
    it('ignore la casse, les accents et les espaces autour', () => {
        expect(normalize('  Réglages ')).toBe('reglages')
        expect(normalize(undefined)).toBe('')
    })
})

describe('slugify', () => {
    it('produit un nom de fichier sûr', () => {
        expect(slugify('Les bases de Java : héritage !')).toBe('les-bases-de-java-heritage')
        expect(slugify('   ')).toBe('sans-titre')
        expect(slugify('a'.repeat(60))).toHaveLength(40)
    })
})
