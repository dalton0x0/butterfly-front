import {describe, expect, it} from 'vitest'
import {decodeCsv, detectDelimiter, parseCsv} from './csv'

describe('detectDelimiter', () => {
    it('reconnaît le point-virgule, la virgule et la tabulation', () => {
        expect(detectDelimiter('prenom;nom;email')).toBe(';')
        expect(detectDelimiter('prenom,nom,email')).toBe(',')
        expect(detectDelimiter('prenom\tnom\temail')).toBe('\t')
    })

    it('ignore les séparateurs entre guillemets', () => {
        expect(detectDelimiter('"Martin; Alice",nom,email')).toBe(',')
    })
})

describe('parseCsv', () => {
    it('sépare les en-têtes des lignes et garde les numéros de ligne du fichier', () => {
        const {headers, records} = parseCsv('\uFEFFprenom;nom\r\nAlice;Martin\r\n\r\n;\r\nBob;Durand\r\n')
        expect(headers).toEqual(['prenom', 'nom'])
        expect(records).toEqual([
            {line: 2, cells: ['Alice', 'Martin']},
            {line: 5, cells: ['Bob', 'Durand']}
        ])
    })

    it('gère les guillemets, les guillemets doublés et les retours à la ligne dans une cellule', () => {
        const {records} = parseCsv('nom,note\n"Durand, Bob","Il a dit ""bonjour""\nle matin"\nAlice,ok')
        expect(records[0]).toEqual({line: 2, cells: ['Durand, Bob', 'Il a dit "bonjour"\nle matin']})
        expect(records[1].line).toBe(4)
    })

    it('renvoie un fichier vide sans planter', () => {
        expect(parseCsv('')).toMatchObject({headers: [], records: []})
    })
})

describe('decodeCsv', () => {
    it('lit l\'UTF-8 et se replie sur Windows-1252', () => {
        expect(decodeCsv(new TextEncoder().encode('Élodie').buffer)).toBe('Élodie')
        // « É » en Windows-1252 : un seul octet, invalide en UTF-8.
        expect(decodeCsv(new Uint8Array([0xC9, 0x6C, 0x6F]).buffer)).toBe('Élo')
    })
})
