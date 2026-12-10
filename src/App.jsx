import { useMemo, useRef, useState } from 'react'
import {
  buildExportData,
  calculatePrices,
  createEmptyData,
  importJson,
  importOds,
  pricingRuleCount,
  safeFilePart,
  userStorageKey,
} from './pricing.js'
import './App.css'

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const numberFormat = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function Icon({ name, size = 20 }) {
  const paths = {
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5" /><path d="M3 8v9l9 5 9-5V8" /><path d="M12 13v9" /></>,
    grid: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /><path d="M15 9h4v4" /></>,
    upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    sliders: <><path d="M4 21v-7" /><path d="M4 10V3" /><path d="M12 21v-9" /><path d="M12 8V3" /><path d="M20 21v-5" /><path d="M20 12V3" /><path d="M2 14h4" /><path d="M10 8h4" /><path d="M18 16h4" /></>,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    arrow: <><path d="M7 17 17 7" /><path d="M7 7h10v10" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <><path d="m18 6-12 12" /><path d="m6 6 12 12" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /><path d="M8 13h8" /><path d="M8 17h8" /></>,
    sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5" /><path d="M14 11v5" /></>,
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function formatCurrency(value) {
  return value === null || !Number.isFinite(value) ? '—' : currency.format(value)
}

function displayName(value) {
  return value
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toLocaleUpperCase('pt-BR') + part.slice(1))
    .join(' ')
}

function ProfileScreen({ initialName, onContinue, message }) {
  const [name, setName] = useState(initialName)

  function submit(event) {
    event.preventDefault()
    onContinue(name)
  }

  return (
    <main className="welcome-shell">
      <div className="welcome-brand">
        <div className="brand-mark"><Icon name="box" size={23} /></div>
        <span>precifica<span className="brand-dot">.</span></span>
      </div>
      <section className="welcome-card">
        <div className="welcome-icon"><Icon name="chart" size={25} /></div>
        <p className="eyebrow">GESTÃO LOCAL DE PREÇOS</p>
        <h1>Seus preços,<br />sob seu controle.</h1>
        <p className="welcome-copy">
          Entre com seu nome para abrir seu espaço de trabalho e gerenciar os
          dados da sua planilha.
        </p>
        <form onSubmit={submit} className="profile-form">
          <label htmlFor="profile-name">Como podemos chamar você?</label>
          <input
            id="profile-name"
            autoComplete="name"
            autoFocus
            maxLength={70}
            onChange={(event) => setName(event.target.value)}
            placeholder="Seu nome"
            value={name}
          />
          {message && <p className="form-message">{message}</p>}
          <button className="button button-primary button-wide" type="submit">
            Continuar <Icon name="chevron" size={17} />
          </button>
        </form>
        <div className="privacy-note">
          <Icon name="shield" size={17} />
          <span>Seus arquivos ficam neste navegador. Nada é enviado para um servidor.</span>
        </div>
      </section>
      <p className="welcome-footer">UM ESPAÇO DE TRABALHO PARA CADA PERFIL DESTE NAVEGADOR</p>
    </main>
  )
}

function ImportScreen({ userName, onImport, onStartBlank, onChangeProfile, busy, message }) {
  const inputRef = useRef(null)

  return (
    <main className="welcome-shell">
      <div className="welcome-brand">
        <div className="brand-mark"><Icon name="box" size={23} /></div>
        <span>precifica<span className="brand-dot">.</span></span>
      </div>
      <section className="welcome-card import-card">
        <div className="welcome-icon"><Icon name="file" size={25} /></div>
        <p className="eyebrow">OLÁ, {displayName(userName).toLocaleUpperCase('pt-BR')}</p>
        <h1>Vamos carregar<br />seus dados.</h1>
        <p className="welcome-copy">
          Importe sua planilha de produtos para começar. Ela será lida apenas
          neste dispositivo.
        </p>
        <button
          className="file-drop"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          type="button"
        >
          <span className="file-drop-icon"><Icon name="upload" size={22} /></span>
          <span className="file-drop-title">{busy ? 'Lendo arquivo...' : 'Selecionar arquivo'}</span>
          <span className="file-drop-subtitle">Planilha ODS ou backup JSON</span>
        </button>
        <input
          ref={inputRef}
          accept=".ods,.json,application/json"
          className="visually-hidden"
          onChange={onImport}
          type="file"
        />
        {message && <p className="form-message import-message">{message}</p>}
        <div className="import-divider"><span>ou</span></div>
        <button
          className="button button-secondary blank-catalog-button"
          disabled={busy}
          onClick={onStartBlank}
          type="button"
        >
          Começar sem planilha
        </button>
        <p className="blank-catalog-help">Um catálogo vazio será criado para você preencher.</p>
        <button className="text-button profile-back" onClick={onChangeProfile} type="button">
          Trocar perfil
        </button>
      </section>
      <p className="welcome-footer">OS DADOS SÃO GUARDADOS LOCALMENTE NO SEU NAVEGADOR</p>
    </main>
  )
}

function SettingField({ label, value, onChange, percentage = false, disabled = false }) {
  return (
    <label className={`setting-field${disabled ? ' setting-field-locked' : ''}`}>
      <span>{label}</span>
      <span className={`setting-input-wrap${disabled ? ' setting-input-wrap-disabled' : ''}`}>
        {percentage ? (
          <input
            aria-label={label}
            disabled={disabled}
            max="90"
            min="0"
            onChange={(event) => onChange((Number(event.target.value) || 0) / 100)}
            step="1"
            type="number"
            title={disabled ? 'Este parâmetro está bloqueado' : undefined}
            value={numberFormat.format(value * 100).replace(/[^\d,.-]/g, '').replace(',', '.')}
          />
        ) : (
          <input
            aria-label={label}
            disabled={disabled}
            min="0"
            onChange={(event) => onChange(Number(event.target.value) || 0)}
            step="0.01"
            type="number"
            title={disabled ? 'Este parâmetro está bloqueado' : undefined}
            value={value}
          />
        )}
        <span>{percentage ? '%' : 'R$'}</span>
      </span>
    </label>
  )
}

function ProductEditor({ product, onClose, onSave, onDelete }) {
  const isNew = !product
  const [name, setName] = useState(product?.name ?? '')
  const [cost, setCost] = useState(product?.cost ?? '')
  const [active, setActive] = useState(product?.active ?? true)

  function submit(event) {
    event.preventDefault()
    const newId = globalThis.crypto?.randomUUID?.() ??
      `${Date.now()}-${Math.random().toString(36).slice(2)}`
    onSave({
      ...(product ?? {}),
      id: product?.id ?? newId,
      sourceRow: product?.sourceRow ?? null,
      name: name.trim(),
      cost: cost === '' ? null : Number(cost),
      active,
      formulas: product?.formulas ?? {},
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
      <section
        aria-labelledby="product-editor-title"
        aria-modal="true"
        className="product-modal"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">{isNew ? 'NOVO CADASTRO' : 'EDITAR PRODUTO'}</p>
            <h2 id="product-editor-title">{isNew ? 'Adicionar produto' : 'Dados do produto'}</h2>
          </div>
          <button aria-label="Fechar" className="icon-button" onClick={onClose} type="button">
            <Icon name="close" />
          </button>
        </div>
        <form className="editor-form" onSubmit={submit}>
          <label>
            Nome do produto
            <input
              autoFocus
              maxLength={160}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex.: Organizador de relógios"
              required
              value={name}
            />
          </label>
          <label>
            Custo do produto
            <span className="editor-input-affix">
              <span>R$</span>
              <input
                min="0"
                onChange={(event) => setCost(event.target.value)}
                placeholder="0,00"
                step="0.01"
                type="number"
                value={cost}
              />
            </span>
          </label>
          <label className="active-editor">
            <span>
              <strong>Produto ativo</strong>
              <small>Exibir na lista de produtos ativos</small>
            </span>
            <input
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
              type="checkbox"
            />
          </label>
          <div className="modal-actions">
            {!isNew && (
              <button
                className="button button-delete"
                onClick={() => onDelete(product.id)}
                type="button"
              >
                <Icon name="trash" size={17} /> Excluir
              </button>
            )}
            <span className="modal-action-spacer" />
            <button className="button button-secondary" onClick={onClose} type="button">Cancelar</button>
            <button className="button button-primary" type="submit">
              <Icon name="check" size={17} /> Salvar
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function Dashboard({ userName, data, setData, onImportFile, onExport, onChangeProfile, notice, setNotice, initialStorageSaved }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('todos')
  const [editorProduct, setEditorProduct] = useState(undefined)
  const [storageSaved, setStorageSaved] = useState(initialStorageSaved)
  const importRef = useRef(null)
  const activeCount = data.products.filter((product) => product.active).length
  const inactiveCount = data.products.length - activeCount
  const averageCost = data.products.reduce((sum, product) => sum + (Number(product.cost) || 0), 0) /
    (data.products.filter((product) => product.cost !== null).length || 1)
  const formulaCount = pricingRuleCount

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')

    return data.products.filter((product) => {
      const matchesSearch = product.name.toLocaleLowerCase('pt-BR').includes(query)
      const matchesFilter =
        filter === 'todos' ||
        (filter === 'ativos' && product.active) ||
        (filter === 'inativos' && !product.active)

      return matchesSearch && matchesFilter
    })
  }, [data.products, filter, search])

  function commitData(nextData) {
    setData(nextData)
    try {
      localStorage.setItem(userStorageKey(userName), JSON.stringify(nextData))
      setStorageSaved(true)
    } catch (error) {
      setStorageSaved(false)
      setNotice(`Não foi possível salvar neste navegador: ${error.message}`)
    }
  }

  function updateProduct(product) {
    commitData({
      ...data,
      products: data.products.some((item) => item.id === product.id)
        ? data.products.map((item) => item.id === product.id ? product : item)
        : [...data.products, product],
    })
    setEditorProduct(undefined)
  }

  function updateSetting(key, value) {
    commitData({
      ...data,
      settings: { ...data.settings, [key]: value },
    })
  }

  function removeProduct(id) {
    if (!window.confirm('Excluir este produto? A alteração será salva no perfil local.')) {
      return
    }

    commitData({
      ...data,
      products: data.products.filter((product) => product.id !== id),
    })
    setEditorProduct(undefined)
  }

  function toggleActive(product) {
    updateProduct({ ...product, active: !product.active })
  }

  function handleImport(event) {
    onImportFile(event)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="sidebar-brand" href="#top">
          <span className="brand-mark"><Icon name="box" size={21} /></span>
          <span>precifica<span className="brand-dot">.</span></span>
        </a>
        <div className="sidebar-workspace">
          <span className="workspace-label">ESPAÇO DE TRABALHO</span>
          <span className="workspace-avatar">{displayName(userName).charAt(0)}</span>
          <span className="workspace-name">{displayName(userName)}</span>
          <button className="switch-profile" onClick={onChangeProfile} type="button">
            Trocar perfil
          </button>
        </div>
        <nav className="side-nav" aria-label="Navegação principal">
          <span className="nav-section-label">MENU</span>
          <a className="nav-link nav-link-active" href="#overview"><Icon name="grid" size={18} /> Visão geral</a>
          <a className="nav-link" href="#products"><Icon name="box" size={18} /> Produtos <span>{data.products.length}</span></a>
          <a className="nav-link" href="#rules"><Icon name="sliders" size={18} /> Regras de preço</a>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-file-card">
          <div className="sidebar-file-icon"><Icon name="file" size={17} /></div>
          <div>
            <strong>Arquivo carregado</strong>
            <span title={data.sourceFileName}>{data.sourceFileName}</span>
          </div>
          <span className="file-status-dot" />
        </div>
        <div className="sidebar-footer">
          <span className={`save-dot ${storageSaved ? 'save-dot-on' : ''}`} />
          {storageSaved ? 'Salvo neste navegador' : 'Salvando localmente'}
        </div>
      </aside>

      <main className="main-content" id="top">
        <header className="topbar">
          <div className="breadcrumb">Painel <Icon name="chevron" size={14} /> <strong>Visão geral</strong></div>
          <div className="topbar-actions">
            <button className="button button-secondary import-action" onClick={() => importRef.current?.click()} type="button">
              <Icon name="upload" size={17} /> Importar
            </button>
            <input
              ref={importRef}
              accept=".ods,.json,application/json"
              className="visually-hidden"
              onChange={handleImport}
              type="file"
            />
            <button className="button button-primary export-action" onClick={onExport} type="button">
              <Icon name="download" size={17} /> Baixar JSON
            </button>
            <span className="topbar-divider" />
            <button className="user-chip" onClick={onChangeProfile} type="button" title="Trocar perfil">
              <span>{displayName(userName).charAt(0)}</span>
              <strong>{displayName(userName)}</strong>
            </button>
          </div>
        </header>

        <div className="page-content" id="overview">
          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button aria-label="Fechar aviso" className="icon-button" onClick={() => setNotice('')} type="button">
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          <section className="page-heading">
            <div>
              <p className="eyebrow">SEU NEGÓCIO EM UM SÓ LUGAR</p>
              <h1>Precificação de produtos</h1>
              <p className="page-subtitle">
                Acompanhe custos e preços sugeridos para cada canal de venda.
              </p>
            </div>
            <div className="last-updated">
              <span className="status-pulse" />
              <span>{data.sheetName}</span>
              <span className="last-updated-divider">·</span>
              <span>{formulaCount} regras de cálculo reconhecidas</span>
            </div>
          </section>

          <section className="stats-grid" aria-label="Resumo">
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon stat-icon-purple"><Icon name="box" size={19} /></span><span className="stat-caption">CATÁLOGO</span></div>
              <strong className="stat-value">{data.products.length}</strong>
              <span className="stat-description">produtos cadastrados</span>
              <button
                aria-label="Filtrar todos os produtos"
                className="stat-corner stat-corner-button"
                onClick={() => setFilter('todos')}
                type="button"
              >
                <Icon name="arrow" size={16} />
              </button>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon stat-icon-green"><Icon name="check" size={19} /></span><span className="stat-caption">EM VENDA</span></div>
              <strong className="stat-value">{activeCount}</strong>
              <span className="stat-description"><span className="positive-text">{data.products.length ? Math.round((activeCount / data.products.length) * 100) : 0}%</span> do catálogo ativo</span>
              <button
                aria-label="Filtrar produtos ativos"
                className="stat-corner stat-corner-button"
                onClick={() => setFilter('ativos')}
                type="button"
              >
                <Icon name="arrow" size={16} />
              </button>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon stat-icon-amber"><Icon name="chart" size={19} /></span><span className="stat-caption">CUSTO MÉDIO</span></div>
              <strong className="stat-value stat-value-currency">{currency.format(averageCost)}</strong>
              <span className="stat-description">por produto cadastrado</span>
              <span className="stat-corner"><Icon name="arrow" size={16} /></span>
            </article>
            <article className="stat-card stat-card-muted">
              <div className="stat-top"><span className="stat-icon stat-icon-gray"><Icon name="file" size={19} /></span><span className="stat-caption">FORA DE VENDA</span></div>
              <strong className="stat-value">{inactiveCount}</strong>
              <span className="stat-description">produtos inativos</span>
              <button
                aria-label="Filtrar produtos inativos"
                className="stat-corner stat-corner-button"
                onClick={() => setFilter('inativos')}
                type="button"
              >
                <Icon name="arrow" size={16} />
              </button>
            </article>
          </section>

          <section className="rules-card" id="rules">
            <div className="rules-intro">
              <div className="rules-icon"><Icon name="sparkles" size={19} /></div>
              <div>
                <h2>Parâmetros de precificação</h2>
                <p>Edite os custos usados para calcular os preços sugeridos.</p>
              </div>
            </div>
            <div className="settings-grid">
              <SettingField label="Fixo base" value={data.settings.baseFixed} onChange={(value) => updateSetting('baseFixed', value)} />
              <SettingField label="Fixo TikTok ≥ R$ 50" value={data.settings.tiktokFixed} onChange={(value) => updateSetting('tiktokFixed', value)} />
              <SettingField label="Fixo Shopee R$ 80–99" value={data.settings.shopeeMidFixed} onChange={(value) => updateSetting('shopeeMidFixed', value)} />
              <SettingField label="Fixo Shopee ≥ R$ 100" value={data.settings.shopeeHighFixed} onChange={(value) => updateSetting('shopeeHighFixed', value)} />
              <SettingField label="Frete" value={data.settings.shipping} onChange={(value) => updateSetting('shipping', value)} />
              <SettingField label="Margem padrão" percentage disabled value={data.settings.margin} onChange={(value) => updateSetting('margin', value)} />
              <SettingField label="Embalagem" value={data.settings.packaging} onChange={(value) => updateSetting('packaging', value)} />
            </div>
            <div className="rules-footnote">
              <Icon name="shield" size={15} />
              <span>Os cálculos seguem as fórmulas encontradas na planilha original. Alterações são salvas neste perfil.</span>
            </div>
          </section>

          <section className="products-section" id="products">
            <div className="section-heading">
              <div>
                <p className="eyebrow">CATÁLOGO DE VENDAS</p>
                <h2>Produtos <span>{data.products.length}</span></h2>
              </div>
              <button className="button button-primary add-product" onClick={() => setEditorProduct(null)} type="button">
                <Icon name="plus" size={17} /> Novo produto
              </button>
            </div>

            <div className="product-toolbar">
              <label className="search-field">
                <Icon name="search" size={18} />
                <input
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar produto..."
                  value={search}
                />
                {search && <button aria-label="Limpar busca" onClick={() => setSearch('')} type="button"><Icon name="close" size={15} /></button>}
              </label>
              <div className="filter-tabs" role="group" aria-label="Filtrar produtos">
                {[
                  ['todos', 'Todos', data.products.length],
                  ['ativos', 'Ativos', activeCount],
                  ['inativos', 'Inativos', inactiveCount],
                ].map(([value, label, count]) => (
                  <button
                    className={filter === value ? 'filter-tab filter-tab-active' : 'filter-tab'}
                    key={value}
                    onClick={() => setFilter(value)}
                    type="button"
                  >
                    {label} <span>{count}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="table-scroll">
              <table className="product-table">
                <thead>
                  <tr>
                    <th className="product-name-head">PRODUTO</th>
                    <th className="cost-head">CUSTO</th>
                    <th className="channel-head shopee-head" colSpan="3">SHOPEE <span>PREÇO SUGERIDO</span></th>
                    <th className="channel-head tiktok-head" colSpan="3">TIKTOK <span>PREÇO SUGERIDO</span></th>
                    <th aria-label="Ações" />
                  </tr>
                  <tr className="subhead-row">
                    <th />
                    <th />
                    <th className="margin-10">10% margem</th><th className="margin-30">30% margem</th><th className="margin-50">50% margem</th>
                    <th className="margin-10">10% margem</th><th className="margin-30">30% margem</th><th className="margin-50">50% margem</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((product) => {
                    const prices = calculatePrices(product, data.settings)
                    return (
                      <tr key={product.id}>
                        <td className="product-cell">
                          <span className={`product-status ${product.active ? 'product-status-active' : ''}`} />
                          <div>
                            <strong>{product.name}</strong>
                            <span>{product.active ? 'Ativo' : 'Inativo'}</span>
                          </div>
                        </td>
                        <td className="cost-cell">{formatCurrency(product.cost)}</td>
                        {prices.shopee.map((price, index) => (
                          <td className={`price-cell margin-${[10, 30, 50][index]}`} key={`shopee-${index}`}>{formatCurrency(price)}</td>
                        ))}
                        {prices.tiktok.map((price, index) => (
                          <td className={`price-cell margin-${[10, 30, 50][index]}`} key={`tiktok-${index}`}>{formatCurrency(price)}</td>
                        ))}
                        <td className="row-actions">
                          <button
                            aria-label={`Editar ${product.name}`}
                            className="icon-button"
                            onClick={() => setEditorProduct(product)}
                            type="button"
                          >
                            <Icon name="edit" size={17} />
                          </button>
                          <button
                            aria-label={`${product.active ? 'Desativar' : 'Ativar'} ${product.name}`}
                            className={`icon-button ${product.active ? 'toggle-icon-active' : ''}`}
                            onClick={() => toggleActive(product)}
                            title={product.active ? 'Desativar produto' : 'Ativar produto'}
                            type="button"
                          >
                            <Icon name={product.active ? 'check' : 'plus'} size={17} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {!visibleProducts.length && (
                    <tr>
                      <td className="empty-table" colSpan="9">
                        {data.products.length
                          ? 'Nenhum produto encontrado com esses filtros.'
                          : 'Seu catálogo está vazio. Use “Novo produto” para começar.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Mostrando <strong>{visibleProducts.length}</strong> de <strong>{data.products.length}</strong> produtos</span>
              <span className="table-footer-note"><Icon name="sparkles" size={14} /> Valores recalculados com os parâmetros acima</span>
            </div>
          </section>
          <footer className="page-footer">
            <span>Precifica <span className="brand-dot">·</span> seus dados permanecem no seu dispositivo</span>
            <button className="text-button" onClick={onChangeProfile} type="button">Trocar perfil</button>
          </footer>
        </div>
      </main>

      {editorProduct !== undefined && (
        <ProductEditor
          onClose={() => setEditorProduct(undefined)}
          onDelete={removeProduct}
          onSave={updateProduct}
          product={editorProduct}
        />
      )}
    </div>
  )
}

function App() {
  const [profileInput, setProfileInput] = useState(() => localStorage.getItem('precificacao:ultimo-perfil') ?? '')
  const [userName, setUserName] = useState('')
  const [data, setData] = useState(null)
  const [screen, setScreen] = useState('profile')
  const [notice, setNotice] = useState('')
  const [isImporting, setIsImporting] = useState(false)
  const [profileStorageSaved, setProfileStorageSaved] = useState(true)

  function enterProfile(name) {
    const cleanedName = name.trim().replace(/\s+/g, ' ')

    if (!cleanedName) {
      setNotice('Informe seu nome para continuar.')
      return
    }

    try {
      const storageKey = userStorageKey(cleanedName)
      const saved = localStorage.getItem(storageKey)
      const storedData = saved ? JSON.parse(saved) : null

      setUserName(cleanedName)
      setProfileInput(cleanedName)
      localStorage.setItem('precificacao:ultimo-perfil', cleanedName)
      setProfileStorageSaved(Boolean(storedData))
      setData(storedData)
      setNotice('')
      setScreen(storedData ? 'dashboard' : 'import')
    } catch (error) {
      setNotice(`Não foi possível abrir o perfil neste navegador: ${error.message}`)
    }
  }

  async function handleImport(event) {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    setIsImporting(true)
    setNotice('')

    try {
      const imported = file.name.toLocaleLowerCase('pt-BR').endsWith('.json')
        ? await importJson(file)
        : await importOds(file)

      setData(imported)
      setScreen('dashboard')
      try {
        localStorage.setItem(userStorageKey(userName), JSON.stringify(imported))
        setProfileStorageSaved(true)
        setNotice(`Arquivo "${file.name}" carregado e salvo neste perfil.`)
      } catch (error) {
        setProfileStorageSaved(false)
        setNotice(`Arquivo carregado, mas não foi possível salvar neste navegador: ${error.message}`)
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Não foi possível ler o arquivo selecionado.')
    } finally {
      setIsImporting(false)
      event.target.value = ''
    }
  }

  function startBlankCatalog() {
    const blankData = createEmptyData()
    setData(blankData)
    setScreen('dashboard')

    try {
      localStorage.setItem(userStorageKey(userName), JSON.stringify(blankData))
      setProfileStorageSaved(true)
      setNotice('Catálogo em branco criado. Adicione produtos ou ajuste os parâmetros de preço.')
    } catch (error) {
      setProfileStorageSaved(false)
      setNotice(`Catálogo criado, mas não foi possível salvar neste navegador: ${error.message}`)
    }
  }

  function downloadJson() {
    try {
      const exportData = buildExportData(data, userName)
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json;charset=utf-8',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const date = new Date().toISOString().slice(0, 10)

      link.href = url
      link.download = `precificacao-${safeFilePart(userName)}-${date}.json`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('Backup JSON atualizado baixado com sucesso.')
    } catch (error) {
      setNotice(`Não foi possível gerar o JSON: ${error.message}`)
    }
  }

  function changeProfile() {
    setData(null)
    setUserName('')
    setNotice('')
    setScreen('profile')
  }

  if (screen === 'profile') {
    return (
      <ProfileScreen
        initialName={profileInput}
        message={notice}
        onContinue={enterProfile}
      />
    )
  }

  if (screen === 'import') {
    return (
      <ImportScreen
        busy={isImporting}
        message={notice}
        onChangeProfile={changeProfile}
        onImport={handleImport}
        onStartBlank={startBlankCatalog}
        userName={userName}
      />
    )
  }

  return (
    <Dashboard
      data={data}
      onChangeProfile={changeProfile}
      onExport={downloadJson}
      onImportFile={handleImport}
      notice={notice}
      initialStorageSaved={profileStorageSaved}
      setData={setData}
      setNotice={setNotice}
      userName={userName}
    />
  )
}

export default App
