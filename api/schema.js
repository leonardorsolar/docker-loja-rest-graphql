const { buildSchema } = require('graphql')
const db = require('./db')

// ── Tipos GraphQL ─────────────────────────────────────────────────────────────
// Define a "forma" dos dados que o cliente pode pedir
const schema = buildSchema(`
  type Cliente {
    id: ID
    nome: String
    email: String
    cidade: String
    telefone: String
    pedidos: [Pedido]
  }

  type Produto {
    id: ID
    nome: String
    preco: Float
    categoria: String
    estoque: Int
  }

  type Pedido {
    id: ID
    quantidade: Int
    produto: Produto
    cliente: Cliente
  }

  type Query {
    # Busca um cliente com todos os pedidos e produtos — 1 requisição só
    cliente(id: ID!): Cliente

    # Lista produtos com filtro opcional de categoria
    produtos(categoria: String): [Produto]

    # Lista todos os pedidos com dados relacionados
    pedidos: [Pedido]
  }

  type Mutation {
    criarProduto(nome: String!, preco: Float!, categoria: String!, estoque: Int!): Produto
  }
`)

// ── Resolvers ─────────────────────────────────────────────────────────────────
// Cada resolver busca os dados no banco para cada campo pedido
const root = {

  // Busca cliente + pedidos + produtos em queries aninhadas
  cliente: async ({ id }) => {
    const { rows: clientes } = await db.query(
      'SELECT * FROM clientes WHERE id = $1', [id]
    )
    if (!clientes.length) return null
    const cliente = clientes[0]

    // Resolve o campo "pedidos" do cliente
    cliente.pedidos = async () => {
      const { rows: pedidos } = await db.query(
        'SELECT * FROM pedidos WHERE cliente_id = $1', [id]
      )
      // Resolve o campo "produto" de cada pedido
      return pedidos.map(p => ({
        ...p,
        produto: async () => {
          const { rows } = await db.query(
            'SELECT * FROM produtos WHERE id = $1', [p.produto_id]
          )
          return rows[0]
        }
      }))
    }

    return cliente
  },

  // Lista produtos — com filtro opcional de categoria
  produtos: async ({ categoria }) => {
    if (categoria) {
      const { rows } = await db.query(
        'SELECT * FROM produtos WHERE categoria = $1 ORDER BY nome', [categoria]
      )
      return rows
    }
    const { rows } = await db.query('SELECT * FROM produtos ORDER BY nome')
    return rows
  },

  // Lista todos os pedidos com dados relacionados
  pedidos: async () => {
    const { rows: pedidos } = await db.query('SELECT * FROM pedidos ORDER BY id')
    return pedidos.map(p => ({
      ...p,
      produto: async () => {
        const { rows } = await db.query('SELECT * FROM produtos WHERE id = $1', [p.produto_id])
        return rows[0]
      },
      cliente: async () => {
        const { rows } = await db.query('SELECT * FROM clientes WHERE id = $1', [p.cliente_id])
        return rows[0]
      }
    }))
  },

  // Mutation: cria um produto (equivalente ao POST /produtos do REST)
  criarProduto: async ({ nome, preco, categoria, estoque }) => {
    const { rows } = await db.query(
      'INSERT INTO produtos (nome, preco, categoria, estoque) VALUES ($1,$2,$3,$4) RETURNING *',
      [nome, preco, categoria, estoque]
    )
    return rows[0]
  }
}

module.exports = { schema, root }
