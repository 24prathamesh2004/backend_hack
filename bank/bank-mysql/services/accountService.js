const { pool } = require('../config/db');

async function openAccount(accNum, customerId) {
  // Check if customer exists
  const [customers] = await pool.query(
    `SELECT id FROM customers WHERE id = ?`, [customerId]
  );
  if (!customers.length) throw new Error('Customer not found');

  const [result] = await pool.query(
    `INSERT INTO accounts (acc_num, customer_id) VALUES (?, ?)`,
    [accNum, customerId]
  );
  const [rows] = await pool.query(
    `SELECT * FROM accounts WHERE id = ?`, [result.insertId]
  );
  return rows[0];
}

async function deposit(accNum, amount) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Lock the row to prevent race conditions
    const [rows] = await conn.query(
      `SELECT * FROM accounts WHERE acc_num = ? FOR UPDATE`, [accNum]
    );
    if (!rows.length) throw new Error('Account not found');

    await conn.query(
      `UPDATE accounts SET balance = balance + ? WHERE acc_num = ?`,
      [amount, accNum]
    );
    await conn.query(
      `INSERT INTO transactions (acc_num, type, amount) VALUES (?, 'deposit', ?)`,
      [accNum, amount]
    );

    await conn.commit();

    const [updated] = await conn.query(
      `SELECT * FROM accounts WHERE acc_num = ?`, [accNum]
    );
    return updated[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function withdraw(accNum, amount) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT * FROM accounts WHERE acc_num = ? FOR UPDATE`, [accNum]
    );
    if (!rows.length) throw new Error('Account not found');
    if (rows[0].balance < amount) throw new Error('Insufficient balance');

    await conn.query(
      `UPDATE accounts SET balance = balance - ? WHERE acc_num = ?`,
      [amount, accNum]
    );
    await conn.query(
      `INSERT INTO transactions (acc_num, type, amount) VALUES (?, 'withdrawal', ?)`,
      [accNum, amount]
    );

    await conn.commit();

    const [updated] = await conn.query(
      `SELECT * FROM accounts WHERE acc_num = ?`, [accNum]
    );
    return updated[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function transfer(fromAcc, toAcc, amount) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Lock both rows in one query to avoid deadlock
    const [accs] = await conn.query(
      `SELECT * FROM accounts WHERE acc_num IN (?, ?) FOR UPDATE`,
      [fromAcc, toAcc]
    );
    const from = accs.find(a => a.acc_num === fromAcc);
    const to   = accs.find(a => a.acc_num === toAcc);

    if (!from) throw new Error('Source account not found');
    if (!to)   throw new Error('Destination account not found');
    if (from.balance < amount) throw new Error('Insufficient balance');

    await conn.query(
      `UPDATE accounts SET balance = balance - ? WHERE acc_num = ?`, [amount, fromAcc]
    );
    await conn.query(
      `UPDATE accounts SET balance = balance + ? WHERE acc_num = ?`, [amount, toAcc]
    );
    await conn.query(
      `INSERT INTO transactions (acc_num, type, amount, ref_acc) VALUES (?, 'transfer_out', ?, ?)`,
      [fromAcc, amount, toAcc]
    );
    await conn.query(
      `INSERT INTO transactions (acc_num, type, amount, ref_acc) VALUES (?, 'transfer_in', ?, ?)`,
      [toAcc, amount, fromAcc]
    );

    await conn.commit();
    return { from: fromAcc, to: toAcc, amount };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getRecentTransactions(accNum) {
  const [rows] = await pool.query(
    `SELECT * FROM transactions WHERE acc_num = ? ORDER BY created_at DESC LIMIT 10`,
    [accNum]
  );
  return rows;
}

async function getBalance(accNum) {
  const [rows] = await pool.query(
    `SELECT acc_num, balance FROM accounts WHERE acc_num = ?`, [accNum]
  );
  if (!rows.length) throw new Error('Account not found');
  return rows[0];
}

module.exports = { openAccount, deposit, withdraw, transfer, getRecentTransactions, getBalance };
