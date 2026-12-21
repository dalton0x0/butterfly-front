import {describe, expect, it} from 'vitest'
import {coursePdfError, MAX_COURSE_PDF_BYTES} from './coursePdf'

describe('coursePdfError', () => {
    it('accepte un PDF, quelle que soit la casse de l\'extension', () => {
        expect(coursePdfError({name: 'Support.PDF', size: 1000})).toBe('')
        expect(coursePdfError(null)).toBe('')
    })

    it('refuse un autre format ou un fichier trop lourd', () => {
        expect(coursePdfError({name: 'notes.docx', size: 1000})).toBe('Le support doit être un fichier PDF.')
        expect(coursePdfError({name: 'gros.pdf', size: MAX_COURSE_PDF_BYTES + 1})).toBe('Le PDF dépasse 10 Mo.')
    })
})
