/*
  Lecture d'un fichier CSV dans le navigateur.

  Un tableur français exporte souvent avec des points-virgules et en Windows-1252 : le
  séparateur et l'encodage sont donc détectés plutôt que supposés.
*/

const DELIMITERS = [';', ',', '\t']

/**
 * Décode le contenu d'un fichier : UTF-8 si possible, sinon Windows-1252 (export Excel).
 *
 * @param {ArrayBuffer} buffer
 * @returns {string}
 */
export function decodeCsv(buffer) {
    try {
        // fatal : une séquence invalide lève une erreur au lieu de produire « � ».
        return new TextDecoder('utf-8', {fatal: true}).decode(buffer)
    } catch {
        return new TextDecoder('windows-1252').decode(buffer)
    }
}

/**
 * Séparateur le plus fréquent dans la première ligne, hors guillemets.
 * @param {string} text
 */
export function detectDelimiter(text) {
    const counts = Object.fromEntries(DELIMITERS.map((delimiter) => [delimiter, 0]))
    let inQuotes = false
    for (const char of text) {
        if (char === '"') {
            inQuotes = !inQuotes
        } else if (!inQuotes && (char === '\n' || char === '\r')) {
            break
        } else if (!inQuotes && char in counts) {
            counts[char]++
        }
    }
    const [best, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
    return count > 0 ? best : ','
}

/**
 * Découpe un texte CSV. Gère les guillemets, les guillemets doublés ("") et les retours à
 * la ligne dans une cellule. Les lignes entièrement vides sont ignorées.
 *
 * @param {string} text
 * @returns {{headers: string[], records: Array<{line: number, cells: string[]}>, delimiter: string}}
 * line : numéro de la ligne du fichier où commence l'enregistrement, comme dans un tableur
 */
export function parseCsv(text) {
    const source = text.replace(/^\uFEFF/, '')
    const delimiter = detectDelimiter(source)
    const rows = []
    let cells = []
    let cell = ''
    let inQuotes = false
    let line = 1
    let rowLine = 1

    const endCell = () => {
        cells.push(cell.trim())
        cell = ''
    }
    const endRow = () => {
        endCell()
        if (cells.some((value) => value !== '')) {
            rows.push({line: rowLine, cells})
        }
        cells = []
    }

    for (let i = 0; i < source.length; i++) {
        const char = source[i]
        if (inQuotes) {
            if (char === '"' && source[i + 1] === '"') {
                cell += '"'
                i++
            } else if (char === '"') {
                inQuotes = false
            } else {
                if (char === '\n') {
                    line++
                }
                cell += char
            }
        } else if (char === '"') {
            inQuotes = true
        } else if (char === delimiter) {
            endCell()
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && source[i + 1] === '\n') {
                i++
            }
            endRow()
            line++
            rowLine = line
        } else {
            cell += char
        }
    }
    if (cell !== '' || cells.length > 0) {
        endRow()
    }

    const [header, ...records] = rows
    return {headers: header?.cells ?? [], records, delimiter}
}
