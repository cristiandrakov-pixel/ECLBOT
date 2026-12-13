# Bot de Facção (FiveM)

Requer **Node.js 22+**.

## 1. Developer Portal (https://discord.com/developers/applications)
1. **New Application** → em **General Information**, copie o *Application ID* (`CLIENT_ID`).
2. **Bot** → **Reset Token** e copie (`DISCORD_TOKEN`).
3. **Bot** → **Privileged Gateway Intents** → ative **Server Members Intent** (lista de recrutadores) e **Message Content Intent** (transcript).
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
Em cada canal desejado: `/painel tipo:` Setagem, Farm, Vendas, Gerador de Embed, Tickets ou Calendário de ações.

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

## Escalação
1. `/definir-escalacao canal:` uma vez (sem isso, usa `CANAL_ACOES_ID`).
2. Agende pelo painel do calendário (só marca a data).
3. No dia, `/escalacao` publica as ações de hoje. Para ação marcada na hora, `/escalacao-agora`.

## Vendas e embeds
- `/painel tipo:Farm` e `/painel tipo:Vendas`, cada um no seu canal.
- Preços e comissão (25%) ficam em `src/utils/produtos.js`.
- `/definir-vendas canal:` separa os registros de venda dos de farm.
- `/painel tipo:Gerador de Embed` (permissão `embeds`).

## Hierarquia
`/painel tipo:Hierarquia` no canal desejado. Os cargos são achados pelo nome (ignorando emojis e acentos)
e o painel se atualiza sozinho. Se um nome for diferente: `/hierarquia vincular`. Confira com `/hierarquia listar`.
A ordem e as seções ficam em `src/utils/hierarquia.js`.

## Comandos
| Comando | Permissão |
|---|---|
| `/permissao` | Administrador |
| `/painel` | paineis |
| `/definir-escalacao` `/escalacao` `/escalacao-agora` `/limpar-calendario` | acoes_gerenciar |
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
    │   ├── definir-escalacao.js
    │   ├── definir-vendas.js
    │   ├── hierarquia.js
    │   ├── escalacao.js
    │   ├── escalacao-agora.js
    │   ├── limpar-calendario.js
    │   ├── meta.js
    │   ├── painel.js
    │   ├── permissao.js
    │   ├── ranking.js
    │   └── resetar-farm.js
    ├── events/
    │   ├── channelDelete.js
    │   ├── hierarquia.js
    │   ├── interactionCreate.js
    │   └── ready.js
    ├── handlers/
    │   ├── errorHandler.js
    │   ├── loader.js
    │   └── components/          # botões, menus e modals
    │       ├── acao.js
    │       ├── embed.js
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
        ├── escalacao.js
        ├── eventoView.js
        ├── hierarquia.js
        ├── logs.js
        ├── modal.js
        ├── permissoes.js
        ├── produtos.js
        ├── respostas.js
        └── texto.js
```
