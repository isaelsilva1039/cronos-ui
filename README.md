# Cronos — Frontend

Frontend do Cronos, plataforma SaaS de controle de horas, produtividade, projetos e custos.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- TailwindCSS + componentes no padrão shadcn/ui
- TanStack Query (cache/estado de servidor)
- Zustand (sessão/auth, com persistência)
- React Hook Form + Zod (formulários e validação)
- Axios (cliente HTTP com refresh automático de JWT)

## Como rodar

```bash
cp .env.local.example .env.local   # ajuste NEXT_PUBLIC_API_URL se necessário
npm install
npm run dev                         # http://localhost:3000
```

O backend (cronos-api) precisa estar rodando em `http://localhost:8080` (default).

## Estrutura

```
src/
  app/
    login/ register/            # autenticação
    (dashboard)/                # área logada (guard de auth no layout)
      dashboard/                # KPIs e horas por projeto
      timesheet/                # timer start/stop + apontamentos
      projects/  clients/       # CRUDs
  components/ui/                # primitivos (button, input, card, table, ...)
  components/layout/            # sidebar, topbar
  features/                     # hooks de dados por domínio (auth, clients, ...)
  lib/api.ts                    # axios + interceptors (Bearer + refresh)
  stores/auth-store.ts          # sessão (Zustand + persist)
  types/api.ts                  # contratos da API
```

## Fluxo de autenticação

1. `register` cria empresa (tenant) + usuário OWNER e já retorna os tokens.
2. `login` usa o slug da empresa + e-mail + senha.
3. O access token vai no header `Authorization`; em 401 o interceptor tenta o
   refresh token uma vez e, falhando, redireciona para `/login`.
