# KOKUSAI

Painel interno para compras, vendas, encomendas, famílias, reuniões, relatórios, craft, registro de fotos do baú e salas semanais de meta.

## Estrutura do projeto

```text
kokusaiFinal/
├── main.py                 # Aplicação Flask, APIs e regras de negócio
├── meta_members.py         # Carregador dos membros das salas de meta (hashes vêm de META_MEMBERS_JSON)
├── KOKUSAI_PREVIEW_HUD.html # Prévia completa em um único arquivo
├── requirements.txt        # Dependências Python
├── Procfile                # Comando de inicialização do Railway
├── scripts/
│   ├── build_hud_preview.js
│   └── generate_password_hash.py
├── templates/
│   ├── index.html          # Painel do administrador
│   ├── login.html          # Escolha de conta (estilo Steam) e senha
│   ├── perfil.html         # Perfil: foto, apelido, senha, sair de todos
│   └── meta_room.html      # Sala individual do membro
└── static/
    ├── css/
    │   ├── style.css       # Componentes e regras visuais de base
    │   ├── hud.css         # Identidade visual "Laca": cores, tipografia e componentes
    │   └── account.css     # Escolha de conta, avatar e perfil
    ├── js/app.js
    ├── js/meta_room.js
    ├── js/account.js       # Contas salvas no aparelho e atalhos de conta
    ├── js/login.js         # Tela "quem está entrando?"
    ├── js/perfil.js        # Página de perfil
    └── images/
```

Arquivos locais contendo credenciais, banco SQLite, fotos enviadas e cache não devem ser publicados. Eles já estão cobertos pelo `.gitignore`.

## Ver somente a interface

Para avaliar a HUD sem instalar Python, configurar banco ou conectar o Google Sheets:

1. Extraia todo o ZIP.
2. Abra `KOKUSAI_PREVIEW_HUD.html` com dois cliques.
3. Navegue pelas abas normalmente.

A prévia usa dados simulados, não envia informações e não altera a produção. CSS, JavaScript, logo e flyers de demonstração ficam embutidos no próprio HTML, então o arquivo pode ser aberto sozinho, mesmo fora da pasta do projeto. Quando a interface principal mudar, execute `node scripts/build_hud_preview.js` para regenerá-la.

## Interface e fluxo visual

- O cabeçalho muda conforme a área aberta e substitui títulos repetidos dentro das telas.
- Formulários de cadastro começam recolhidos e abrem somente quando o usuário solicita; ao editar um registro, o formulário correto é aberto automaticamente.
- Famílias, reuniões, observações de encomenda, ranking completo e receitas mostram primeiro apenas o resumo. Informações secundárias ficam em detalhes expansíveis.
- Os filtros rápidos de encomendas permanecem visíveis; busca, período e ordenações avançadas abrem sob demanda.
- `style.css` concentra a base funcional dos componentes e `hud.css` aplica o visual grafite/preto/vermelho de baixa densidade. Carregue sempre `hud.css` depois de `style.css`.
- A interface é responsiva: tabelas viram cartões, a navegação se torna horizontal e os painéis se reorganizam em telas menores.

## Onde os dados ficam

- **Google Sheets:** compras, vendas, encomendas, famílias e reuniões.
- **PostgreSQL:** usuários das metas, semanas, status, histórico e fechamentos, além do índice do Registro Baú (tabela `bau_registros`).
- **Railway Bucket privado:** fotos das metas, fotos do Registro Baú (pasta `bau/AAAA-MM/`) e flyers enviados pelo painel.
- **SQLite + `data/meta_uploads` e `data/flyer_uploads`:** alternativa automática somente para desenvolvimento local.

## Fluxo semanal das metas

- **Sexta-feira às 00:00:** abre uma nova semana.
- **Sexta até quarta-feira às 23:59:** membros podem enviar e remover suas fotos.
- **Quinta-feira:** somente o administrador `kokusai` confere e marca `Pago` ou `Não pago`.
- As fotos são comprovantes opcionais: o administrador pode marcar `Pago` mesmo quando o membro enviou 0 fotos.
- Depois que todos forem avaliados, o administrador finaliza a semana e recebe o log em TXT.
- **Sexta-feira seguinte:** a próxima semana abre automaticamente.
- Cada membro vê todas as próprias fotos; o administrador vê todas as salas.
- Ciclos antigos são migrados automaticamente para o calendário sexta–quarta. Fotos que tenham sido vinculadas à semana errada são reassociadas pela data real do envio, sem aparecer na semana nova e sem perder o histórico correto.
- As fotos permanecem no Bucket após atualizações e deploys e continuam disponíveis no histórico semanal.
- Membros podem selecionar, arrastar ou colar imagens copiadas com `Ctrl + V`, conferindo as prévias antes do envio.
- Cada membro pode manter até **10 fotos por semana**.
- **Pagamento com atraso:** depois do prazo de quarta-feira, o membro ainda pode enviar o comprovante enquanto o `kokusai` não finalizar aquela semana e ela não estiver marcada como `Pago`. Na quinta, a própria sala aceita o envio atrasado; a partir de sexta, a sala mostra um aviso vermelho "Meta em atraso" com o botão **Pagar com atraso**, que abre a semana vencida. Quem já tinha sido marcado `Não pago` e envia com atraso volta para `Enviado` e precisa ser revisado de novo.
- Na conferência, a sala com comprovante atrasado aparece com o selo vermelho **ATRASADA** na lista e um aviso vermelho dentro da sala. O administrador também pode usar **Pago com atraso** para um pagamento confirmado por outro meio depois do prazo. O log TXT do fechamento traz "PAGO COM ATRASO", a linha "Atrasada" de cada pessoa e o total "Pagaram com atraso". Pago com atraso conta como pago no aviso de semanas sem pagamento.
- Comprovantes enviados com atraso podem ser removidos pelo membro até a semana ser paga ou finalizada; os enviados dentro do prazo continuam bloqueados.
- Depois de **3 semanas finalizadas consecutivas** com resultado `Não pago`, o sistema exibe um aviso na sala individual e no painel do administrador.
- Quem entra e quem sai da equipe é decidido no painel (aba Salas de Meta → **Gerenciar membros**). Remover desativa o acesso sem apagar histórico, fotos ou logs, e dá para reativar.

## Remover compra

- Na aba de compras, o administrador vê a coluna **Ações** com o botão **Remover**. Antes de apagar, o painel mostra a compra (quantidade, produto, total e data) e pede confirmação.
- A linha é apagada da planilha de forma definitiva e a compra deixa de entrar nos totais e no ranking mensal. Não há como desfazer pelo painel.
- O servidor registra no log quem removeu e qual compra era (`Compra removida. ID=...`), já que a planilha não guarda esse histórico.

## Nossos produtos, crafts e nova season

- **Produtos** (aba Produtos): catálogo cadastrado só pelo usuário `kokusai`, com nome, preço, foto, descrição e "disponível". Os disponíveis viram atalhos em Vendas (preenchem nome e preço) e cartões em Encomendas (já com o preço). Ficam na tabela `produtos` do banco; a foto vai para o Bucket em `produtos/<id>/`. Remover só arquiva: vendas e encomendas antigas continuam com o nome gravado. Rotas: `GET/POST /api/produtos`, `PUT/DELETE /api/produtos/<id>`, `POST/DELETE /api/produtos/<id>/foto`, `GET /produtos/<id>/foto`.
- **Crafts** (aba Craft): o `kokusai` cadastra cada craft com quantas unidades ele rende e os materiais de um craft (quantidade e custo unitário opcional). A calculadora soma materiais, o que falta e o custo; se um material também é um craft cadastrado, aparece o botão "Craftar N" para incluir o que falta. Tabela `craft_receitas`; rotas `GET/POST /api/craft/receitas`, `PUT/DELETE /api/craft/receitas/<id>`.
- **Nova season** (aba Famílias, só `kokusai`): `POST /api/nova-season` com `confirmacao: "NOVA SEASON"` e o que zerar (`familias`, `compras`, `vendas`, `encomendas`, `reunioes`, `metas`, `bau`, `produtos`, `crafts`). Cada aba da planilha é copiada para `<aba> backup <data>` antes de ser limpa; as metas (semanas, fotos, fechamentos) vão para `backups/nova-season-<data>-metas.json` no Bucket antes de serem apagadas do banco (as imagens ficam no Bucket); baú, produtos e crafts só são arquivados. Usuários, senhas e perfis nunca são tocados.
- As famílias, apelidos de nomes, flyers locais e reuniões da season anterior não estão mais no código: nada é recriado sozinho.

## Identidade visual ("Laca")

- **Cores:** preto quente (sumi `#100c0d` / `#161112`), cinzas quentes para texto de apoio e vermelho-laca (`#b8182f`, realce `#e0435a`). Os tokens ficam no topo do `static/css/hud.css`; os nomes antigos (`--accent`, `--surface`…) continuam apontando para eles.
- **Degradê** só onde importa: botão principal, item ativo do menu, destaque da visão geral, semana atual das metas e login.
- **Tipografia:** títulos em *Shippori Mincho* e interface em *Hanken Grotesk* (Google Fonts, já liberado na CSP). Sem acesso ao Google Fonts, o navegador usa serifas/sans do sistema.
- **Carimbo 国際** ("Kokusai" em japonês): aparece no destaque da visão geral e no login. É só decorativo (`aria-hidden`).
- **Regras da casa:** rótulos em frase normal (sem caixa alta), status como ponto + texto, raio por hierarquia (painéis 14 px, controles 9 px, selos 6 px). Evite reintroduzir cores fora da paleta (o roxo e os ícones coloridos do menu foram removidos de propósito).
- A antiga pilha de camadas do `hud.css` (Signature, Equilíbrio, Ajuste V2) foi consolidada numa folha só.

## Gerenciar membros das metas

- Somente o `kokusai` vê o painel **Gerenciar membros** (aba Salas de Meta). Ele adiciona pessoas (usuário, nome e senha inicial opcional; sem senha, o sistema gera uma provisória exibida uma vez), remove quem saiu, reativa quem voltou e gera nova senha provisória para quem esqueceu.
- Remover bloqueia o login e derruba as sessões abertas; semanas, fotos e logs antigos continuam no banco. A pessoa some do painel e dos totais da semana.
- `META_MEMBERS_JSON` só **cadastra** quem ainda não existe no banco. Tirar alguém dessa variável não o desativa, um deploy não reativa quem foi removido pelo painel, e quem foi adicionado pelo painel não precisa estar na variável.
- **Trocar o usuário de acesso de alguém:** inclua `"antigo": "novo"` em `MEMBER_USERNAME_RENAMES` no `main.py` e publique. A conta continua a mesma (id, histórico, perfil e senha) e o nome antigo segue aceito no login e na variável. Exemplo atual: `kyotaka` → `kiyotaka`.
- Rotas (admin): `GET|POST /api/meta-members`, `DELETE /api/meta-members/<id>`, `POST /api/meta-members/<id>/reativar` e `POST /api/meta-members/<id>/redefinir-senha`.

## Contas, login e perfil

- **Escolha de conta:** ao abrir o site, quem já entrou antes vê as contas salvas neste aparelho (a equipe costuma ter a conta `kokusai` e a conta pessoal). Clicar numa conta salva pede só a senha. "Outra conta" abre o formulário normal.
- **Duas contas abertas ao mesmo tempo:** é possível entrar com a `kokusai` e com a conta pessoal no mesmo navegador e alternar entre elas sem digitar a senha de novo enquanto a sessão (12 h) durar. Uma terceira conta substitui a mais antiga. A troca é feita em "Trocar ou adicionar conta" (menu lateral ou perfil).
- **Conta por aba:** cada página guarda a conta em que foi aberta (`<meta name="kokusai-account">`) e o `account.js` envia o cabeçalho `X-Kokusai-Conta` em todo pedido. Assim, trocar de conta numa aba não muda a conta das outras. O cabeçalho só escolhe entre contas já autenticadas neste navegador; se a conta da aba saiu, a API responde 409 pedindo para recarregar.
- **Contas salvas:** a lista fica só no navegador de cada pessoa (`localStorage`), com usuário, nome, apelido e miniatura da foto. **Nunca** guarda senha ou token. O botão × esquece uma conta e "Esquecer contas salvas" limpa tudo; a caixa "Lembrar esta conta neste aparelho" controla se a conta é salva.
- **Perfil (`/perfil`):** foto (recortada em quadrado e guardada no banco como WEBP), apelido (até 30 caracteres), troca de senha e "Sair de todos os aparelhos". O **nome** não é editável porque alimenta o painel de metas.
- **Foto em todo o painel:** a foto do perfil aparece em Salas de Meta (lista, sala aberta, Gerenciar membros), na sala do próprio membro e ao lado de nomes de membros nas tabelas e cartões (quando o texto bate com nome, apelido ou usuário). Servida por `/avatar/<id>?v=<versão>` com cache longo; a equipe vê todas, cada membro só a própria.
- **Conta `kokusai`:** é compartilhada pela equipe, então o perfil dela é somente leitura e a senha só muda pelo Railway (`KOKUSAI_PASSWORD_HASH`).
- **Senha dos membros:** quem troca a senha pelo perfil passa a usar a nova; os outros aparelhos são desconectados. O valor de `META_MEMBERS_JSON` vira apenas a senha inicial: os deploys **não** sobrescrevem mais senhas já trocadas. Para redefinir a senha de alguém, gere um hash novo e troque o `password_hash` dele no `META_MEMBERS_JSON`: a nova senha vale a partir do próximo deploy e as sessões antigas dele caem.
- **Tabela nova:** `user_profiles` (criada sozinha na primeira execução) guarda apelido, foto, versão da sessão e o hash inicial de cada membro.
- **Rotas:** `GET /perfil`, `GET|PUT /api/perfil`, `POST|DELETE /api/perfil/foto`, `POST /api/perfil/senha`, `POST /api/perfil/sair-todos`, `GET /api/auth/accounts`, `POST /conta/trocar`, `POST /logout` (sai só da conta ativa; `escopo=todas` sai de todas).

## Registro Baú

- Aba **Registro Baú** no painel: o administrador envia fotos (arrastando, selecionando ou colando com `Ctrl + V`) informando **quem está registrando** (obrigatório, porque a conta kokusai é compartilhada) e uma legenda opcional.
- **Data e hora** são gravadas pelo servidor (fuso `APP_TIMEZONE`, padrão Brasília) no momento do envio; o navegador não tem como alterá-las.
- Cada foto é validada, convertida para WEBP e guardada no Bucket privado; o banco guarda o índice (data, hora, quem registrou, conta usada, legenda).
- **Nada é apagado:** o botão Arquivar pede quem está arquivando, tira a foto da galeria e a guarda em **Arquivadas** (com data, hora e nome), de onde pode ser restaurada. O arquivo continua no Bucket. Foto arquivada não tem a legenda editada.
- A galeria mostra as fotos mais recentes primeiro, com filtro por mês, alternância Registradas/Arquivadas, paginação e visualização ampliada.
- Somente o administrador envia, edita a legenda, arquiva ou restaura; a equipe com acesso de leitura apenas consulta. Membros das salas de meta não acessam esta aba.
- As fotos são entregues pelo próprio sistema (`/bau/foto/<id>`), que confere o login a cada acesso.

## Persistência dos flyers

- O formulário de Famílias aceita dois arquivos de imagem, além dos links externos opcionais.
- Imagens enviadas pelo formulário são convertidas para WEBP e armazenadas permanentemente no Bucket.
- O Google Sheets guarda uma referência estável; o próprio KOKUSAI entrega a imagem privada ao navegador, sem depender de links temporários que expiram.
- O upload só é confirmado no cadastro depois que o Bucket confirma a existência do arquivo.
- Links temporários antigos do Bucket são reconhecidos e recuperados automaticamente quando ainda contêm a chave do flyer.
- Substituir ou remover um flyer também remove do Bucket apenas o arquivo que deixou de ser usado.
- Flyers incluídos dentro de `static/images/flyers` continuam fazendo parte do próprio projeto.

## Executar localmente

Requer Python 3.11 ou superior.

```bash
python -m venv .venv
```

No Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python main.py
```

Abra `http://localhost:5000`.

Sem `DATABASE_URL`, o projeto cria automaticamente:

```text
data/kokusai_metas.db
data/meta_uploads/
data/flyer_uploads/
```

## Publicar no Railway

O Railway usa o `Procfile` da raiz para iniciar o Gunicorn. Não é necessário Replit, Nix ou Dockerfile.

### Variáveis obrigatórias

```text
SECRET_KEY=chave_grande_e_aleatoria
KOKUSAI_PASSWORD_HASH=hash_do_administrador
META_MEMBERS_JSON=[{"username":"ana","display_name":"Ana","password_hash":"pbkdf2_sha256$..."}]
SESSION_COOKIE_SECURE=true
SPREADSHEET_ID=id_da_planilha
GOOGLE_CREDENTIALS_JSON=json_completo_da_service_account
DATABASE_URL=${{Postgres.DATABASE_URL}}
BUCKET=${{Bucket.BUCKET}}
ENDPOINT=${{Bucket.ENDPOINT}}
REGION=${{Bucket.REGION}}
ACCESS_KEY_ID=${{Bucket.ACCESS_KEY_ID}}
SECRET_ACCESS_KEY=${{Bucket.SECRET_ACCESS_KEY}}
```

Troque `Postgres` e `Bucket` se os serviços tiverem outros nomes no projeto Railway.

No Railway o app **se recusa a iniciar** sem `SECRET_KEY`, `KOKUSAI_PASSWORD_HASH` e `META_MEMBERS_JSON`. Isso é proposital: evita subir em produção com chave padrão ou sem credenciais.

### Variáveis opcionais

```text
METAS_ENABLED=false   # salas de meta em stand-by; true reativa menu, dock, visão geral, login de membros e APIs
TRUSTED_PROXY_COUNT=1
LOGIN_MAX_ATTEMPTS=5
LOGIN_MAX_ATTEMPTS_PER_USER=25
APP_TIMEZONE=America/Sao_Paulo
META_MAX_FILE_BYTES=10485760
SHEETS_CACHE_SECONDS=45
SHEETS_MAINTENANCE_SECONDS=300
```

O ciclo da meta é fixo em sexta–quarta e não depende mais de variável de dia da semana.

## Trocar a senha do administrador

Execute:

```bash
python scripts/generate_password_hash.py
```

Copie o hash gerado para `KOKUSAI_PASSWORD_HASH` no Railway e faça um novo deploy. Nunca salve a senha em texto puro no GitHub.

O mesmo script gera os hashes dos membros das salas de meta (PBKDF2-SHA256 com 600 mil iterações). Para cadastrar a primeira leva de membros, use o JSON de `META_MEMBERS_JSON` no Railway; depois disso, adicionar e remover pessoas é feito pelo painel. Trocar o hash de alguém no JSON continua valendo como redefinição de senha dessa pessoa. Em desenvolvimento local, use um arquivo `meta_members.local.json` com a mesma lista (ele é ignorado pelo Git). Sem `KOKUSAI_PASSWORD_HASH` localmente, o login do administrador fica desativado.

## Contas da equipe

A conta `kokusai` (compartilhada) tem a aba **Equipe**, onde cria contas pessoais para quem trabalha na Kokusai, com **acesso total** ou **somente visualização**. O site gera uma senha provisória que aparece uma única vez; a pessoa troca a senha em **Meu perfil**. Na mesma aba dá para gerar nova senha e desativar/reativar contas. As contas ficam no banco (tabela `meta_users`, papel `admin` ou `viewer`), então não há senha no repositório nem em variável do Railway.

## Regras principais

- Encomendas pendentes permanecem em **Encomendas**.
- Ao confirmar a entrega, cada produto é registrado em **Vendas** e a encomenda sai da lista ativa.
- A conversão usa IDs estáveis para não duplicar vendas após uma falha parcial.
- Toda encomenda é vinculada a uma família cadastrada.
- O ranking mensal aceita somente famílias existentes no cadastro atual.
- Dinheiro sujo permite escolher o acréscimo de 1% a 30% em cada compra, venda ou encomenda; 30% continua sendo o valor inicial.
- Uma encomenda pode combinar L85 e Seringa, preservando quantidade e valor de cada produto.
- Encomendas aceitam prioridade manual com destaque vermelho e são ordenadas automaticamente pelo prazo mais próximo.
- A lista de encomendas possui busca, filtros rápidos de prazo/prioridade, período personalizado e diferentes ordenações.
- Encomendas com observação exibem um botão discreto **Ver observação**; ele abre um painel com o texto, pedido, negociador e prazo sem ocupar espaço permanente na tabela.
- Famílias aceitam dois contatos ocultos e dois flyers.
- O administrador possui uma ação **Editar** visível em cada cartão de família; ela abre o formulário preenchido e salva as alterações no mesmo cadastro.
- Cada família possui um responsável interno pelo contato, exibido em Famílias, Compras, Vendas, Encomendas, Reuniões e Relatórios.
- Ruptura/Leviatã ficam com Larissa; Distrito/Black Hearts com Wanda; The Lost MC com Kiyotaka; Ballas/Legacy com Matheus; Aura/La Guardia com Gohan; Vendetta/Cartel com Max; Hells com Theo.
- Nox, Void e Meraki ficam como **Sem mercado** e têm o bloqueio preservado. Chaos e Balaclava começam **Em negociação**, mas o administrador pode alterar para **Mercado aberto** quando as negociações forem liberadas. Enquanto uma família não estiver aberta, compras, vendas e encomendas ficam bloqueadas, inclusive pelo campo manual.
- Responsabilidades internas: Kiyotaka controla o baú, Lipe responde pela abertura/deep e Wanda responde por compra de material/controle de estoque.
- Variações de nomes são unificadas automaticamente, como Caos/Chaos e Balaklava/Balaclava. Ao remover a duplicata, o sistema preserva até dois flyers, dois contatos, valores, responsável e a situação comercial já liberada.
- A calculadora de craft inclui **Circuito Eletrônico**: 5 Alumínios, 5 Cobres, 200 de Dinheiro Sujo, 10 Plásticos e 1 Chapa de Metal por unidade.

## Segurança

- Não publique `service_account.json`, `.env`, `CREDENCIAIS_METAS.txt`, `meta_members.local.json`, `railway-variaveis.txt` ou a pasta `data`.
- Use uma `SECRET_KEY` forte no Railway (o app não inicia em produção sem ela).
- Hashes de senha ficam apenas nas variáveis do Railway, nunca no código.
- O limite de tentativas de login usa o IP registrado pelo proxy do Railway (`TRUSTED_PROXY_COUNT=1`); o cabeçalho `X-Forwarded-For` enviado pelo cliente é ignorado. Há também um limite por usuário.
- O Bucket deve continuar privado; o sistema gera links temporários após validar o usuário.
- A rota `/api/debug-config` permanece desligada, salvo quando `ENABLE_DEBUG_CONFIG=true` for configurado temporariamente.
- Se uma chave da conta de serviço Google tiver sido exposta, revogue-a no Google Cloud e crie outra.

## Verificação rápida antes do deploy

```bash
python -m py_compile main.py meta_members.py
```

Se o Node.js estiver instalado:

```bash
node --check static/js/app.js
node --check static/js/meta_room.js
node --check static/js/account.js
node --check static/js/login.js
node --check static/js/perfil.js
```
