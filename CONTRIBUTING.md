# Contribuindo com o e-UFPEL

Obrigado pelo interesse! Este projeto é uma central de controle para estudantes de
Ciência da Computação da UFPel.

## Pré-requisitos
- [bun](https://bun.sh)
- [Rust](https://rust-lang.org)
- Dependências do Tauri: https://tauri.app/start/prerequisites/

## Rodando
```bash
bun install
bun run tauri dev     # app desktop
bun run dev           # somente frontend (dados de exemplo)
```

## Testes (obrigatórios antes de PR)
```bash
bun test                    # lógica (conflitos, notas, ICS)
cd src-tauri && cargo test  # parsers (portal + calendário + IA)
bun run build               # build do frontend
```

## Padrões
- **TDD**: Red → Green → Refactor.
- **Refatoração segura**: uma transformação por vez, mantendo tudo compilando.
- **Commits** claros e atômicos (Conventional Commits).
- Não commitar segredos (`secrets/` está no `.gitignore`).
- Preserve comentários/docstrings existentes.

## Estrutura
- `src/` — React (features, components, lib, store)
- `src-tauri/` — Rust (scraper, repository, commands, google, ai, calendario)
- `plan.md` / `todo.md` / `AGENTS.md` — planejamento e contexto obrigatório

## Dúvidas
Abra uma issue descrevendo o problema ou a proposta.
