# Precifica

Aplicação local para importar uma planilha ODS de precificação, editar produtos e parâmetros de custo e baixar um backup JSON atualizado.

## Executar

```sh
npm install
npm run dev
```

## Usar

1. Informe um nome para abrir ou criar um perfil neste navegador.
2. Importe a planilha `.ods` ou um backup `.json` gerado pelo aplicativo; também é possível começar sem planilha para criar um catálogo vazio.
3. Atualize os produtos e os parâmetros de preço. As alterações são salvas automaticamente no armazenamento local do navegador, separadas por perfil.
4. Use **Baixar JSON** para salvar uma cópia atualizada no seu computador.

O arquivo não é enviado a um servidor. O perfil é um nome local, não uma conta autenticada; perfis e arquivos do navegador não são compartilhados entre dispositivos. O JSON baixado pode ser importado novamente para continuar o trabalho.

## Modelo de dados reconhecido

A aplicação localiza a aba com as colunas `Nome do Produto`, `Ativo`, `Custo`, preços Shopee e TikTok por margem e os parâmetros `Custo Fixo`, `Frete`, `Margem` e `Embalagem`. Fórmulas do arquivo são mantidas como dados no JSON; os preços exibidos são recalculados no navegador a partir das regras encontradas na planilha.
