const pgp = require('pg-promise')();

// Change these to match whatever creds the sandbox shows you
const db = pgp({
  host: 'localhost',
  port: 5432,
  database: 'bankdb',
  user: 'postgres',
  password: 'postgres'
});

async function initDB() {
  await db.none(`
    CREATE TABLE IF NOT EXISTS customers (
      id        SERIAL PRIMARY KEY,
      name      VARCHAR(100) NOT NULL,
      email     VARCHAR(100) UNIQUE NOT NULL,
      phone     VARCHAR(15) UNIQUE NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  await db.none(`
    CREATE TABLE IF NOT EXISTS accounts (
      id          SERIAL PRIMARY KEY,
      acc_num     VARCHAR(20) UNIQUE NOT NULL,
      customer_id INT NOT NULL REFERENCES customers(id),
      balance     NUMERIC(15,2) NOT NULL DEFAULT 0
                  CHECK (balance >= 0),
      created_at  TIMESTAMP DEFAULT NOW()
    )
  `);

  await db.none(`
    CREATE TABLE IF NOT EXISTS transactions (
      id          SERIAL PRIMARY KEY,
      acc_num     VARCHAR(20) NOT NULL,
      type        VARCHAR(20) NOT NULL
                  CHECK (type IN ('deposit','withdrawal','transfer_in','transfer_out')),
      amount      NUMERIC(15,2) NOT NULL CHECK (amount > 0),
      ref_acc     VARCHAR(20),
      created_at  TIMESTAMP DEFAULT NOW()
    )
  `);

  console.log('Tables ready');
}

module.exports = { db, initDB };
