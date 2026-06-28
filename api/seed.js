const db = require('./db')

async function seed() {
  // Cria tabelas
  await db.query(`
    CREATE TABLE IF NOT EXISTS clientes (
      id    SERIAL PRIMARY KEY,
      nome  TEXT NOT NULL,
      email TEXT NOT NULL,
      cidade TEXT NOT NULL,
      telefone TEXT NOT NULL,
      criado_em TIMESTAMP DEFAULT NOW()
    )
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS produtos (
      id        SERIAL PRIMARY KEY,
      nome      TEXT NOT NULL,
      preco     NUMERIC(10,2) NOT NULL,
      categoria TEXT NOT NULL,
      estoque   INT NOT NULL DEFAULT 0
    )
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id         SERIAL PRIMARY KEY,
      cliente_id INT REFERENCES clientes(id),
      produto_id INT REFERENCES produtos(id),
      quantidade INT NOT NULL DEFAULT 1,
      criado_em  TIMESTAMP DEFAULT NOW()
    )
  `)

  // Insere dados apenas se estiver vazio
  const { rows } = await db.query('SELECT COUNT(*) FROM clientes')
  if (rows[0].count !== '0') return

  await db.query(`
    INSERT INTO clientes (nome, email, cidade, telefone) VALUES
    ('Leonardo Solar', 'leo@iff.edu.br', 'Itaperuna', '(22) 99999-0001'),
    ('Ana Lima',       'ana@email.com',  'Niterói',   '(21) 99999-0002'),
    ('Carlos Souza',   'carlos@email.com','Rio de Janeiro','(21) 99999-0003')
  `)

  await db.query(`
    INSERT INTO produtos (nome, preco, categoria, estoque) VALUES
    ('Teclado Mecânico',  350.00, 'Periféricos', 15),
    ('Mouse Gamer',       180.00, 'Periféricos', 30),
    ('Monitor 24"',       900.00, 'Monitores',    8),
    ('Headset USB',       220.00, 'Áudio',        20),
    ('Webcam Full HD',    280.00, 'Câmeras',      12)
  `)

  await db.query(`
    INSERT INTO pedidos (cliente_id, produto_id, quantidade) VALUES
    (1, 1, 1), (1, 3, 2), (2, 2, 1), (2, 4, 1), (3, 5, 1), (3, 1, 1)
  `)

  console.log('✅ Dados de exemplo inseridos')
}

module.exports = seed
