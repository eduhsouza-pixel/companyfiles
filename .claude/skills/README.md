# Skills do projeto

Skills nesta pasta são carregadas automaticamente pelo Claude Code em qualquer
sessão aberta neste repositório — inclusive nas sessões em nuvem
(claude.ai/code), cujo container é recriado do zero a cada sessão. Por isso a
skill fica versionada aqui, e não em `~/.claude/skills` (que não persiste).

## last30days

- Origem: https://github.com/mvanhorn/last30days-skill (MIT, v3.18.4)
- Uso: `/last30days <tópico>` ou peça "pesquise o que falaram sobre X nos
  últimos 30 dias".
- Diagnóstico das fontes: `python3.12 .claude/skills/last30days/scripts/last30days.py doctor`

### O que veio junto

Copiado de `skills/last30days/` do repositório de origem, sem a pasta
`assets/` (14 MB de mídia de demonstração, não usada em runtime) e sem os
`__pycache__`. O motor é Python puro da biblioteca padrão — nenhuma
dependência para instalar.

### Requisito de runtime

O motor exige Python 3.12+. O container tem `/usr/bin/python3.12` e
`/usr/bin/python3.13`, e o próprio SKILL.md procura o interpretador nessa
ordem, então funciona sem ajuste. Para forçar um específico:
`export LAST30DAYS_PYTHON=python3.12`.

### Fontes ativas sem nenhuma chave

Reddit, Hacker News, Polymarket, GitHub e a busca web nativa do host.

Opcionais (cada uma exige credencial ou CLI, gravadas em
`~/.config/last30days/.env`, que **não** é versionado):

| Fonte | Como ligar |
|---|---|
| X / Twitter | `XAI_API_KEY` no `.env` |
| YouTube | instalar `yt-dlp` no PATH |
| TikTok, Instagram, Threads, LinkedIn, Pinterest | `last30days.py setup --github` (device flow, grátis) |
| Bluesky | `BSKY_HANDLE` + `BSKY_APP_PASSWORD` |
| Perplexity | `PERPLEXITY_API_KEY` ou `OPENROUTER_API_KEY` |

Atenção: em sessão de nuvem o container é efêmero, então o `.env` em
`~/.config/last30days/` se perde ao fim da sessão. Para chaves permanentes,
cadastre-as como variáveis de ambiente do ambiente de execução em
claude.ai/code em vez de gravar no arquivo.

### Como atualizar

```sh
git clone --depth 1 https://github.com/mvanhorn/last30days-skill /tmp/l30d
rm -rf .claude/skills/last30days
cp -r /tmp/l30d/skills/last30days .claude/skills/last30days
cp /tmp/l30d/LICENSE .claude/skills/last30days/LICENSE
rm -rf .claude/skills/last30days/assets
find .claude/skills/last30days -name __pycache__ -type d -prune -exec rm -rf {} +
```
