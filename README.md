# 🔷 REST vs GraphQL — Loja de Produtos

Exemplo didático que mostra na prática quando usar REST e quando usar GraphQL, com os dois rodando no mesmo servidor Node.js.

---

## ▶️ Como executar

### 1. Subir os containers

```bash
docker compose up --build
```

Aguarde as confirmações no terminal:

```
api-1 | ✅ PostgreSQL conectado
api-1 | ✅ Dados de exemplo inseridos
api-1 | 🚀 API rodando em http://localhost:3001
api-1 | 📦 REST:    http://localhost:3001/api/produtos
api-1 | 🔷 GraphQL: http://localhost:3001/graphql
```

Acesse:
REST:    http://localhost:3001/api/produtos e veja a lisat de produtos

Acesse:
GraphQL: http://localhost:3001/graphql

Insira as informações abaixo e deposi clique em Play

```graphQl
{
  produtos {
    id
    nome
    preco
  }
}
```

### 2. Abrir o frontend

Abra o arquivo `frontend/index.html` diretamente no navegador.

O frontend tem 3 abas:

| Aba | O que mostra |
|---|---|
| **REST — Cadastro de Produto** | Formulário de criação + lista de produtos via REST |
| **GraphQL — Pedidos do Cliente** | Mesma consulta feita com REST e com GraphQL lado a lado |
| **Comparação** | Tabela de quando usar cada um + exemplos visuais |

### 3. Explorar o GraphiQL (interface visual do GraphQL)

Acesse **http://localhost:3001/graphql** no navegador.

É uma interface interativa onde você digita queries e vê o resultado. Ótimo para explorar o schema em aula.

Exemplos para testar:

```graphql
# Buscar cliente com pedidos e produtos — 1 requisição
query {
  cliente(id: 1) {
    nome
    pedidos {
      quantidade
      produto { nome preco }
    }
  }
}

# Listar só nome e preço dos produtos (sem estoque, sem categoria)
query {
  produtos {
    nome
    preco
  }
}

# Filtrar por categoria
query {
  produtos(categoria: "Periféricos") {
    nome
    preco
    estoque
  }
}

# Criar produto via Mutation
mutation {
  criarProduto(
    nome: "SSD 1TB"
    preco: 450.00
    categoria: "Armazenamento"
    estoque: 20
  ) {
    id
    nome
    preco
  }
}
```

### 4. Testar a API REST manualmente

```bash
# Listar produtos
curl http://localhost:3001/api/produtos

# Buscar produto por ID
curl http://localhost:3001/api/produtos/1

# Cadastrar produto
curl -X POST http://localhost:3001/api/produtos \
  -H "Content-Type: application/json" \
  -d '{"nome":"SSD 1TB","preco":450.00,"categoria":"Armazenamento","estoque":20}'

# Buscar cliente
curl http://localhost:3001/api/clientes/1

# Pedidos de um cliente
curl http://localhost:3001/api/pedidos?cliente_id=1
```

### 5. Parar tudo

```bash
docker compose down
```

---

## 📁 Estrutura do projeto

```
loja-graphql/
├── docker-compose.yml      ← orquestra os 2 serviços
├── api/
│   ├── index.js            ← servidor Express com REST + GraphQL
│   ├── schema.js           ← tipos e resolvers GraphQL
│   ├── db.js               ← conexão com PostgreSQL
│   ├── seed.js             ← cria tabelas e insere dados de exemplo
│   ├── package.json
│   └── Dockerfile
└── frontend/
    └── index.html          ← interface com 3 abas (HTML puro)
```

---

## 🐳 Serviços no docker-compose.yml

| Serviço | Imagem | Porta | Função |
|---|---|---|---|
| `postgres` | postgres:16-alpine | 5432 | Armazena clientes, produtos e pedidos |
| `api` | build local | 3001 | REST em `/api/*` + GraphQL em `/graphql` |

---

## 🗄️ Banco de dados

Três tabelas com dados de exemplo inseridos automaticamente:

```
clientes        produtos          pedidos
─────────       ────────────      ───────────────────
id              id                id
nome            nome              cliente_id → clientes
email           preco             produto_id → produtos
cidade          categoria         quantidade
telefone        estoque           criado_em
criado_em
```

---

## 📦 REST — quando usar

### Como funciona

REST define uma rota por recurso. Cada rota retorna sempre os mesmos campos, independente do que o frontend precisa.

```
GET  /api/produtos        → lista todos os produtos (todos os campos)
GET  /api/produtos/:id    → busca produto por ID
POST /api/produtos        → cria produto
GET  /api/clientes/:id    → busca cliente (todos os campos)
GET  /api/pedidos         → lista pedidos (sem dados do produto)
```

### Onde REST brilha

**Operações simples e previsíveis.** Criar, atualizar ou deletar um recurso — o cliente envia os dados, o servidor processa, responde com o resultado. Direto ao ponto.

```bash
POST /api/produtos
{ "nome": "Teclado", "preco": 350, "categoria": "Periféricos" }

→ { "id": 6, "nome": "Teclado", "preco": 350, "categoria": "Periféricos", "estoque": 0 }
```

### Onde REST tem limitações

**Tela de pedidos do cliente.** Para mostrar nome do cliente + produtos de cada pedido, o frontend precisa encadear várias requisições:

```
1. GET /api/clientes/1          → 6 campos (só precisa do nome)
2. GET /api/pedidos?cliente_id=1 → retorna produto_id (sem nome, sem preço)
3. GET /api/produtos/1           → busca produto 1
4. GET /api/produtos/3           → busca produto 2
5. GET /api/produtos/5           → busca produto 3
```

**5 requisições.** Campos desnecessários em cada resposta.
Isso tem nome: **overfetching** (campos demais) e **underfetching** (precisa de mais uma rota).

---

## 🔷 GraphQL — quando usar

### Como funciona

GraphQL tem uma única rota (`/graphql`). O cliente envia uma query descrevendo exatamente os dados que precisa. O servidor retorna só isso.

```graphql
query {
  cliente(id: 1) {
    nome           ← só este campo do cliente
    pedidos {
      quantidade
      produto {
        nome       ← só nome e preço do produto
        preco
      }
    }
  }
}
```

Resultado:

```json
{
  "cliente": {
    "nome": "Leonardo Solar",
    "pedidos": [
      { "quantidade": 1, "produto": { "nome": "Teclado Mecânico", "preco": 350 } },
      { "quantidade": 2, "produto": { "nome": "Monitor 24\"", "preco": 900 } }
    ]
  }
}
```

**1 requisição. Zero campos extras.**

### Onde GraphQL brilha

**Consultas que juntam dados de várias tabelas.** Uma query resolve o que levaria 5 requisições REST. O frontend controla quais campos recebe — sem overfetching, sem underfetching.

**Múltiplas telas com necessidades diferentes.** A tela de lista precisa só de `nome` e `preco`. A tela de detalhe precisa de `nome`, `preco`, `categoria`, `estoque` e `pedidos`. Com REST, isso exige duas rotas ou `?fields=`. Com GraphQL, cada tela pede exatamente o que precisa na mesma rota.

### Onde GraphQL tem limitações

**Operações simples de escrita.** Criar um produto via Mutation GraphQL tem mais boilerplate que um simples `POST /produtos`. Para CRUD básico, REST é mais direto.

**Caching.** REST aproveita caching HTTP nativo (CDN, browser). GraphQL usa sempre `POST`, o que torna caching mais complexo.

---

## ⚖️ Resumo: quando usar cada um

| Situação | Use | Por quê |
|---|---|---|
| Criar, atualizar, deletar um recurso | REST | Simples, direto, semântico |
| Buscar dados de várias tabelas | GraphQL | Uma requisição, zero campos extras |
| Integração com sistemas externos | REST | Padrão universal, sem dependência de cliente GraphQL |
| App mobile com banda limitada | GraphQL | Controle total dos campos que trafegam |
| API pública consumida por terceiros | REST | Menor curva de aprendizado |
| Múltiplas telas com dados diferentes | GraphQL | Cada tela pede exatamente o que precisa |
| Caching agressivo via CDN | REST | HTTP caching nativo |
| Dashboard com dados relacionados | GraphQL | Flexibilidade nas consultas |

### A regra prática

> REST para **ações** (criar, atualizar, deletar).
> GraphQL para **consultas complexas** (dados de várias tabelas, campos variáveis por tela).

Os dois podem e devem coexistir no mesmo projeto — como neste exemplo, onde o cadastro de produto usa REST e os pedidos usam GraphQL.

---

## 📌 Conceitos ensinados

| Conceito | Onde aparece |
|---|---|
| Overfetching | REST retorna 6 campos do cliente quando só precisamos do nome |
| Underfetching | REST não retorna nome do produto junto com o pedido — precisa de outra rota |
| Schema GraphQL | `schema.js` — define tipos `Cliente`, `Produto`, `Pedido` e `Query` |
| Resolver | Função que busca os dados no banco para cada campo pedido |
| Query GraphQL | Consulta que o frontend monta com os campos que precisa |
| Mutation GraphQL | Equivalente ao POST do REST — cria ou modifica dados |
| GraphiQL | Interface visual em `/graphql` para explorar o schema |
| Volume persistente | `dados_postgres:` — dados sobrevivem ao `docker compose down` |

---

## 🚀 Próximos passos

- Adicionar `DELETE /api/produtos/:id` no REST e ver como seria uma `Mutation` equivalente no GraphQL
- Criar uma segunda tela com necessidades diferentes de campos e mostrar que a mesma query GraphQL se adapta sem nova rota
- Adicionar autenticação e ver como GraphQL lida com campos protegidos via resolver
- Explorar o `DataLoader` para resolver o problema N+1 de queries nos resolvers
