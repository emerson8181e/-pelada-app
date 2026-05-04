# Excluir time + admins criam logins de jogadores

## Problemas identificados

1. **Excluir time não funciona** — não existe nenhum botão de excluir time em `PeladaDetail.tsx` (a tela do CEO dentro da pelada). Só existe excluir pelada. Por isso "não funciona": a UI nem foi criada.
2. **Criar admin do time pelo CEO** — já está implementado em `PeladaDetail.tsx` via `create-user`. Vamos manter e reforçar visualmente.
3. **Admin do time criando login dos jogadores** — hoje em `AdminTime.tsx` o admin só cria o jogador (registro), sem login. Precisa de um botão "Criar login" que use a edge function `create-user` com `role: "jogador"` e vincule ao `jogador_id`.

## O que vai mudar

### 1. Banco de dados (migration)
Adicionar FKs com `ON DELETE CASCADE` para que apagar um time limpe tudo associado (hoje não há FK alguma apontando para `times`):

- `jogadores.time_id` → `times(id)` ON DELETE CASCADE (apaga jogadores do time)
  - Alternativa considerada: SET NULL. Escolho CASCADE porque jogador pertence ao time; se o time some, o cadastro também sai. Pode ser ajustado se preferir manter o jogador "solto".
- `partidas.time_a_id`, `partidas.time_b_id` → CASCADE (já feito na migration anterior, mas times não tinha FK ainda — vamos garantir)
- `partida_eventos.time_id` → CASCADE
- `user_roles.time_id` → CASCADE (já feito)

### 2. `src/pages/PeladaDetail.tsx`
- Adicionar botão **Excluir time** (ícone lixeira) em cada card de time, só visível para o CEO.
- Confirmação via `AlertDialog`.
- Chama `supabase.from("times").delete().eq("id", t.id)` e recarrega.

### 3. `src/pages/AdminTime.tsx`
- Em cada jogador da lista, mostrar:
  - Se `j.user_id` existe → badge "Login criado"
  - Se não → botão **Criar login** que abre dialog (username + senha)
- O dialog chama `supabase.functions.invoke("create-user", { body: { username, password, nome: j.nome, role: "jogador", pelada_id, time_id, jogador_id: j.id } })`.
- Mostra toast com o login criado para o admin compartilhar com o jogador.

### 4. `supabase/functions/create-user/index.ts`
Hoje só o CEO pode criar usuários. Precisa permitir também o **admin do time** criar usuários com `role: "jogador"` para jogadores do seu próprio time.

Mudança na verificação:
- Se `role === "jogador"` e `time_id` informado → permitir se quem chamou é CEO **ou** `is_admin_of_time(caller, time_id)`.
- Se `role === "admin_time"` → continua só CEO.

## Resumo do fluxo final

```text
CEO  ──cria──▶  Pelada
CEO  ──cria──▶  Time (dentro da pelada)
CEO  ──cria──▶  Admin do Time (login + senha)
CEO  ──pode──▶  Excluir Time (cascata limpa jogadores/partidas)

Admin do Time ──cria──▶  Jogador (cadastro)
Admin do Time ──cria──▶  Login do Jogador (username + senha)
Jogador ──acessa──▶  /jogador (vê stats, rankings)
```

## Arquivos
- **Migration nova**: FKs com CASCADE para `times`
- **Editar**: `src/pages/PeladaDetail.tsx` (botão excluir time)
- **Editar**: `src/pages/AdminTime.tsx` (botão criar login do jogador)
- **Editar**: `supabase/functions/create-user/index.ts` (permitir admin_time criar jogador)
