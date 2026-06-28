const express    = require('express')
const cors       = require('cors')
const { graphqlHTTP } = require('express-graphql')
const db         = require('./db')
const seed       = require('./seed')
const { schema, root } = require('./schema')

const app = express()
app.use(cors())
app.use(express.json())

// ════════════════════════════════════════════════════════════════════════════
// REST — rotas simples, resposta fixa
// ════════════════════════════════════════════════════════════════════════════

// GET /api/produtos — retorna TODOS os campos de TODOS os produtos
app.get('/api/produtos', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM produtos ORDER BY nome')
  console.log(`📦 [REST] GET /api/produtos → ${rows.length} produtos`)
  res.json(rows)
})

// GET /api/produtos/:id
app.get('/api/produtos/:id', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM produtos WHERE id = $1', [req.params.id])
  if (!rows.length) return res.status(404).json({ erro: 'Produto não encontrado' })
  console.log(`📦 [REST] GET /api/produtos/${req.params.id}`)
  res.json(rows[0])
})

// POST /api/produtos — cria produto (REST brilha aqui: simples e direto)
app.post('/api/produtos', async (req, res) => {
  const { nome, preco, categoria, estoque } = req.body
  if (!nome || !preco || !categoria) {
    return res.status(400).json({ erro: 'nome, preco e categoria são obrigatórios' })
  }
  const { rows } = await db.query(
    'INSERT INTO produtos (nome, preco, categoria, estoque) VALUES ($1,$2,$3,$4) RETURNING *',
    [nome, preco, categoria, estoque || 0]
  )
  console.log(`✅ [REST] POST /api/produtos → criado: ${nome}`)
  res.status(201).json(rows[0])
})

// GET /api/clientes/:id — retorna TODOS os campos do cliente
app.get('/api/clientes/:id', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM clientes WHERE id = $1', [req.params.id])
  if (!rows.length) return res.status(404).json({ erro: 'Cliente não encontrado' })
  console.log(`👤 [REST] GET /api/clientes/${req.params.id} → ${Object.keys(rows[0]).length} campos`)
  res.json(rows[0])
})

// GET /api/pedidos?cliente_id=1 — retorna pedidos (sem dados do produto)
app.get('/api/pedidos', async (req, res) => {
  const { cliente_id } = req.query
  const query = cliente_id
    ? 'SELECT * FROM pedidos WHERE cliente_id = $1'
    : 'SELECT * FROM pedidos'
  const { rows } = await db.query(query, cliente_id ? [cliente_id] : [])
  console.log(`🧾 [REST] GET /api/pedidos → ${rows.length} pedidos (sem dados do produto)`)
  res.json(rows)
})

// ════════════════════════════════════════════════════════════════════════════
// GRAPHQL — uma rota, o cliente escolhe os campos
// ════════════════════════════════════════════════════════════════════════════
app.use('/graphql', graphqlHTTP({
  schema,
  rootValue: root,
  graphiql: true  // interface visual em http://localhost:3001/graphql
}))

// ════════════════════════════════════════════════════════════════════════════
// Inicializa
// ════════════════════════════════════════════════════════════════════════════
async function iniciar() {
  let tentativas = 0
  while (tentativas < 10) {
    try {
      await db.query('SELECT 1')
      console.log('✅ PostgreSQL conectado')
      break
    } catch {
      tentativas++
      console.log(`⏳ Aguardando PostgreSQL... tentativa ${tentativas}`)
      await new Promise(r => setTimeout(r, 3000))
    }
  }
  await seed()
  app.listen(3001, () => {
    console.log('🚀 API rodando em http://localhost:3001')
    console.log('📦 REST:    http://localhost:3001/api/produtos')
    console.log('🔷 GraphQL: http://localhost:3001/graphql')
  })
}

iniciar()
