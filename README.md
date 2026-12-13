# Bot de Facção (FiveM)

Requer **Node.js 22+**.

## 1. Developer Portal (https://discord.com/developers/applications)
1. **New Application** → em **General Information**, copie o *Application ID* (`CLIENT_ID`).
2. **Bot** → **Reset Token** e copie (`DISCORD_TOKEN`).
3. **Bot** → **Privileged Gateway Intents** → ative **Message Content Intent** (usada no transcript). As outras privilegiadas não são necessárias.
4. Convide o bot (troque `SEU_CLIENT_ID`):
   `https://discord.com/oauth2/authorize?client_id=SEU_CLIENT_ID&scope=bot+applications.commands&permissions=402770960`

   Permissões incluídas: Ver Canais, Enviar Mensagens, Inserir Links, Anexar Arquivos, Ler Histórico, Gerenciar Canais, Gerenciar Cargos, Gerenciar Apelidos.

## 2. Servidor Discord
- Arraste o cargo do bot para **acima** do cargo de Membro e dos cargos de quem será setado.
- Marque o cargo de Gerente como **mencionável** (para ser avisado nos tickets).
- Dê ao bot acesso aos canais de aprovação, logs, ações e à categoria de tickets.
- Ative o Modo Desenvolvedor (Configurações → Avançado) para copiar os IDs.

## 3. Instalação
```bash
npm install
cp .env.example .env   # Windows: copy .env.example .env
# preencha o .env
npm run deploy         # registra os Slash Commands
npm start
```

## 4. Painéis
Em cada canal desejado: `/painel tipo:` Setagem, Farm / Venda, Tickets ou Calendário de ações.

## 5. Permissões (só Administrador)
`/permissao permitir|bloquear|remover|listar`. Sem configuração, valem os cargos do `.env`.
Ao **permitir** um cargo numa ação, só os cargos permitidos passam a poder (inclua o de Gerente se ele continuar).
**Bloquear** sempre vence. Administradores podem tudo.

## Advertências
`/advertencia dar|remover|listar`. Advertência ativa impede novas inscrições em ações e listas
(sem `dias`, vale até ser removida). Quem já estava inscrito continua na lista.

## Chat individual de farm
Criado na aprovação da setagem, na `CATEGORIA_FARM_ID` (máximo de 50 canais por categoria).
Para quem já era membro: `/canal-farm membro:`.

## Comandos
| Comando | Permissão |
|---|---|
| `/permissao` | Administrador |
| `/painel` | paineis |
| `/criar-lista` `/limpar-calendario` | acoes_gerenciar |
| `/resetar-farm` `/canal-farm` | farm_gerenciar |
| `/advertencia` | advertir |
| `/ranking` `/meta` | farm_registrar |

## Regras adotadas
- Farm e vendas são somados separadamente (`/ranking tipo:Vendas`).
- No agendamento, data e dia dividem um campo (limite de 5 campos do Discord).
- O calendário mostra a semana atual; ações futuras aparecem em "Próximas semanas".
- `/limpar-calendario` mantém semanas futuras, salvo com `incluir_futuras`.
- Backup: copie a pasta `data/` com o bot desligado.

## Estrutura
```
faccao-bot/
├── package.json
├── .env.example
├── .gitignore
├── README.md
├── data/                        # bot.db (criado em execução)
└── src/
    ├── index.js
    ├── config.js
    ├── deploy-commands.js
    ├── commands/
    │   ├── advertencia.js
    │   ├── canal-farm.js
    │   ├── criar-lista.js
    │   ├── limpar-calendario.js
    │   ├── meta.js
    │   ├── painel.js
    │   ├── permissao.js
    │   ├── ranking.js
    │   └── resetar-farm.js
    ├── events/
    │   ├── channelDelete.js
    │   ├── interactionCreate.js
    │   └── ready.js
    ├── handlers/
    │   ├── errorHandler.js
    │   ├── loader.js
    │   └── components/          # botões, menus e modals
    │       ├── acao.js
    │       ├── farm.js
    │       ├── lista.js
    │       ├── setagem.js
    │       └── ticket.js
    ├── database/
    │   ├── advertenciaRepo.js
    │   ├── canalFarmRepo.js
    │   ├── db.js
    │   ├── eventoRepo.js
    │   ├── farmRepo.js
    │   ├── painelRepo.js
    │   ├── permissaoRepo.js
    │   ├── setagemRepo.js
    │   └── ticketRepo.js
    └── utils/
        ├── advertencia.js
        ├── calendario.js
        ├── canais.js
        ├── categorias.js
        ├── datas.js
        ├── eventoView.js
        ├── logs.js
        ├── modal.js
        ├── permissoes.js
        ├── respostas.js
        └── texto.js
```
