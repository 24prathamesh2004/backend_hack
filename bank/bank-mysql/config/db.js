const mysql = require('mysql2/promise');

// Change these to match whatever creds the sandbox shows you
const pool = mysql.createPool({
  host: 'localhost',
  port: 3306,
  database: 'bankdb',
  user: 'root',
  password: 'root',
  waitForConnections: true,
  connectionLimit: 10
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      name       VARCHAR(100) NOT NULL,
      email      VARCHAR(100) NOT NULL UNIQUE,
      phone      VARCHAR(15)  NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS accounts (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      acc_num     VARCHAR(20) NOT NULL UNIQUE,
      customer_id INT NOT NULL,
      balance     DECIMAL(15,2) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT chk_balance CHECK (balance >= 0),
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      acc_num    VARCHAR(20) NOT NULL,
      type       ENUM('deposit','withdrawal','transfer_in','transfer_out') NOT NULL,
      amount     DECIMAL(15,2) NOT NULL,
      ref_acc    VARCHAR(20),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT chk_amount CHECK (amount > 0)
    )
  `);

  console.log('Tables ready');
}

module.exports = { pool, initDB };
