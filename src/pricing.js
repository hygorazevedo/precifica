const expectedHeaders = [
  'Nome do Produto',
  'Ativo',
  'Custo',
  'Shopee(10%)',
  'Shopee(30%)',
  'Shopee(50%)',
  'TikTok(10%)',
  'TikTok(30%)',
  'TikTok(50%)',
  'Custo Fixo',
  'Frete',
  'Margem',
  'Embalagem',
]

const formulaColumns = ['D', 'E', 'F', 'G', 'H', 'I']

export const pricingRuleCount = formulaColumns.length

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR')
}

function parseNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return null
  }

  const isPercentage = value.includes('%')
  const normalized = value
    .replace(/R\$/gi, '')
    .replace(/%/g, '')
    .replace(/\s/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
  const number = Number(normalized)

  if (!Number.isFinite(number)) {
    return null
  }

  return isPercentage ? number / 100 : number
}

function columnName(index) {
  let number = index + 1
  let name = ''

  while (number > 0) {
    const remainder = (number - 1) % 26
    name = String.fromCharCode(65 + remainder) + name
    number = Math.floor((number - 1) / 26)
  }

  return name
}

function getCellValue(sheet, address) {
  return sheet[address]?.v ?? null
}

function readSettings(sheet) {
  return {
    baseFixed: parseNumber(getCellValue(sheet, 'J2')) ?? 0,
    tiktokFixed: parseNumber(getCellValue(sheet, 'J3')) ?? 0,
    shopeeMidFixed: parseNumber(getCellValue(sheet, 'J4')) ?? 0,
    shopeeHighFixed: parseNumber(getCellValue(sheet, 'J5')) ?? 0,
    shipping: parseNumber(getCellValue(sheet, 'K2')) ?? 0,
    margin: parseNumber(getCellValue(sheet, 'L2')) ?? 0.3,
    packaging: parseNumber(getCellValue(sheet, 'M2')) ?? 0,
  }
}

export function createEmptyData() {
  return {
    schemaVersion: 1,
    sourceFileName: 'Catálogo em branco',
    sheetName: 'Precificação',
    sourceRange: 'A1:M2',
    headers: expectedHeaders,
    settings: {
      baseFixed: 4.5,
      tiktokFixed: 6,
      shopeeMidFixed: 16,
      shopeeHighFixed: 20,
      shipping: 1,
      margin: 0.3,
      packaging: 1,
    },
    formulaCells: [],
    formulaTemplates: {},
    additionalCells: [],
    products: [],
    importedAt: new Date().toISOString(),
  }
}

function readFormulaCells(sheet) {
  return Object.entries(sheet)
    .filter(([address, cell]) => !address.startsWith('!') && cell?.f)
    .map(([address, cell]) => ({ address, formula: cell.f }))
}

function formulaForRow(formula, templateRow, row) {
  return formula.replaceAll(`C${templateRow}`, `C${row}`)
}

function readAdditionalCells(sheet, range, XLSX) {
  const decoded = XLSX.utils.decode_range(range)
  const cells = []

  for (let row = 0; row <= decoded.e.r; row += 1) {
    for (let column = 13; column <= decoded.e.c; column += 1) {
      const address = XLSX.utils.encode_cell({ r: row, c: column })
      const value = getCellValue(sheet, address)

      if (value !== null && value !== '') {
        cells.push({ address, value })
      }
    }
  }

  return cells
}

export async function importOds(file) {
  const XLSX = await import('@e965/xlsx')
  const workbook = XLSX.read(await file.arrayBuffer(), {
    type: 'array',
    cellFormula: true,
  })

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const range = sheet['!ref']

    if (!range) {
      continue
    }

    const matrix = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      raw: true,
      defval: null,
    })
    const headerRowIndex = matrix.findIndex((row) =>
      row.some((value) => normalizeText(value) === normalizeText(expectedHeaders[0])),
    )

    if (headerRowIndex < 0) {
      continue
    }

    const headers = matrix[headerRowIndex]
    const indexes = expectedHeaders.map((header) =>
      headers.findIndex((value) => normalizeText(value) === normalizeText(header)),
    )

    if (indexes.some((index) => index < 0)) {
      throw new Error(`A aba "${sheetName}" não contém todas as colunas de precificação esperadas.`)
    }

    const templateRow = headerRowIndex + 3
    const formulaTemplates = Object.fromEntries(
      formulaColumns
        .map((column) => [column, sheet[`${column}${templateRow}`]?.f])
        .filter(([, formula]) => formula)
        .map(([column, formula]) => [column, `=${formula}`]),
    )

    const products = matrix.slice(headerRowIndex + 1).flatMap((row, offset) => {
      const name = row[indexes[0]]

      if (typeof name !== 'string' || !name.trim()) {
        return []
      }

      const sourceRow = headerRowIndex + offset + 2
      const formulas = Object.fromEntries(
        formulaColumns
          .map((column) => {
            const formula = sheet[`${column}${sourceRow}`]?.f ??
              formulaTemplates[column]?.slice(1)
            return [column, formula ? `=${formulaForRow(formula, templateRow, sourceRow)}` : null]
          })
          .filter(([, formula]) => formula),
      )

      return [{
        id: `${sheetName}-${sourceRow}`,
        sourceRow,
        name: name.trim(),
        active: ['sim', 'yes', 'true', '1'].includes(normalizeText(row[indexes[1]])),
        cost: parseNumber(row[indexes[2]]),
        formulas,
      }]
    })

    if (!products.length) {
      throw new Error(`A aba "${sheetName}" não contém produtos para importar.`)
    }

    return {
      schemaVersion: 1,
      sourceFileName: file.name,
      sheetName,
      sourceRange: range,
      headers: expectedHeaders,
      settings: readSettings(sheet),
      formulaCells: readFormulaCells(sheet),
      formulaTemplates,
      additionalCells: readAdditionalCells(sheet, range, XLSX),
      products,
      importedAt: new Date().toISOString(),
    }
  }

  throw new Error('Não encontrei uma aba com as colunas de precificação esperadas no arquivo ODS.')
}

export async function importJson(file) {
  const imported = JSON.parse(await file.text())
  const formulaCells = imported?.formulaCells ?? imported?.formulas
  const settingNames = [
    'baseFixed',
    'tiktokFixed',
    'shopeeMidFixed',
    'shopeeHighFixed',
    'shipping',
    'margin',
    'packaging',
  ]
  const validSettings = settingNames.every(
    (name) => Number.isFinite(imported?.settings?.[name]),
  )
  const validProducts = Array.isArray(imported?.products) &&
    imported.products.every((product) =>
      typeof product.id === 'string' &&
      typeof product.name === 'string' &&
      typeof product.active === 'boolean' &&
      (product.cost === null || Number.isFinite(product.cost)),
    )

  if (
    imported?.schemaVersion !== 1 ||
    !validProducts ||
    !validSettings ||
    !Array.isArray(formulaCells) ||
    !imported.formulaTemplates ||
    typeof imported.formulaTemplates !== 'object'
  ) {
    throw new Error('Este JSON não é um arquivo de dados válido desta aplicação.')
  }

  const source = imported.source ?? {}

  return {
    schemaVersion: 1,
    sourceFileName: imported.sourceFileName ?? source.fileName ?? 'dados-importados.json',
    sheetName: imported.sheetName ?? source.sheetName ?? 'Precificação',
    sourceRange: imported.sourceRange ?? source.range ?? '',
    headers: imported.headers ?? source.headers ?? expectedHeaders,
    settings: imported.settings,
    formulaCells,
    formulaTemplates: imported.formulaTemplates,
    additionalCells: imported.additionalCells ?? source.additionalCells ?? [],
    products: imported.products,
    importedAt: imported.importedAt ?? source.importedAt ?? new Date().toISOString(),
  }
}

export function calculatePrices(product, settings) {
  if (product.cost === null || product.cost === undefined || !Number.isFinite(Number(product.cost))) {
    return { shopee: [null, null, null], tiktok: [null, null, null] }
  }

  const cost = Number(product.cost)
  const otherCosts = settings.shipping + settings.packaging
  const shopeeMargins = [0.1, settings.margin, 0.5]
  const shopee = shopeeMargins.map((margin) => {
    const denominatorLow = 1 - 0.2 - margin
    const denominatorHigh = 1 - 0.14 - margin

    if (denominatorLow <= 0 || denominatorHigh <= 0) {
      return null
    }

    const lowPrice = (cost + settings.baseFixed + otherCosts) / denominatorLow

    if (lowPrice <= 79.99) {
      return lowPrice
    }

    const thresholdAdjustment = margin === 0.5 ? 11.5 : 0
    const midThresholdPrice =
      (cost + settings.shopeeMidFixed + otherCosts + thresholdAdjustment) / denominatorHigh

    if (midThresholdPrice <= 99.99) {
      return (cost + settings.shopeeMidFixed + otherCosts) / denominatorHigh
    }

    return (cost + settings.shopeeHighFixed + otherCosts) / denominatorHigh
  })

  const tiktokMargins = [0.1, settings.margin, 0.5]
  const tiktok = tiktokMargins.map((margin) => {
    const lowDenominator = 1 - 0.26 - margin
    const highDenominator = 1 - 0.22 - margin

    if (lowDenominator <= 0 || highDenominator <= 0) {
      return null
    }

    const lowPrice = (cost + settings.baseFixed + otherCosts) / lowDenominator

    if (lowPrice < 50) {
      return lowPrice
    }

    return (cost + settings.tiktokFixed + otherCosts) / highDenominator
  })

  return { shopee, tiktok }
}

export function buildExportData(data, ownerName) {
  return {
    app: 'Precificação de produtos',
    schemaVersion: 1,
    owner: ownerName,
    source: {
      fileName: data.sourceFileName,
      sheetName: data.sheetName,
      range: data.sourceRange,
      headers: data.headers,
      importedAt: data.importedAt,
      additionalCells: data.additionalCells,
    },
    settings: data.settings,
    products: data.products.map((product) => ({
      ...product,
      calculatedPrices: calculatePrices(product, data.settings),
    })),
    formulas: data.formulaCells,
    formulaTemplates: data.formulaTemplates,
    updatedAt: new Date().toISOString(),
  }
}

export function normalizeUserName(value) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
}

export function userStorageKey(userName) {
  return `precificacao:perfil:${encodeURIComponent(normalizeUserName(userName))}`
}

export function safeFilePart(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'usuario'
}

export function getColumnLabel(index) {
  return columnName(index)
}
