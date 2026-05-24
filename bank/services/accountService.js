const { db } = require('../config/db');

async function openAccount(accNum, customerId) {
  // Check if customer exists
  const customer = await db.oneOrNone(
    `SELECT id FROM customers WHERE id = $1`, [customerId]
  );
  if (!customer) throw new Error('Customer not found');

  return db.one(
    `INSERT INTO accounts (acc_num, customer_id)
     VALUES ($1, $2) RETURNING *`,
    [accNum, customerId]
  );
}

async function deposit(accNum, amount) {
  return db.tx(async t => {
    // Lock the row to prevent race conditions
    const acc = await t.oneOrNone(
      `SELECT * FROM accounts WHERE acc_num = $1 FOR UPDATE`, [accNum]
    );
    if (!acc) throw new Error('Account not found');

    const updated = await t.one(
      `UPDATE accounts SET balance = balance + $1
       WHERE acc_num = $2 RETURNING *`,
      [amount, accNum]
    );

    await t.none(
      `INSERT INTO transactions (acc_num, type, amount)
       VALUES ($1, 'deposit', $2)`,
      [accNum, amount]
    );

    return updated;
  });
}

async function withdraw(accNum, amount) {
  return db.tx(async t => {
    const acc = await t.oneOrNone(
      `SELECT * FROM accounts WHERE acc_num = $1 FOR UPDATE`, [accNum]
    );
    if (!acc) throw new Error('Account not found');
    if (acc.balance < amount) throw new Error('Insufficient balance');

    const updated = await t.one(
      `UPDATE accounts SET balance = balance - $1
       WHERE acc_num = $2 RETURNING *`,
      [amount, accNum]
    );

    await t.none(
      `INSERT INTO transactions (acc_num, type, amount)
       VALUES ($1, 'withdrawal', $2)`,
      [accNum, amount]
    );

    return updated;
  });
}

async function transfer(fromAcc, toAcc, amount) {
  return db.tx(async t => {
    // Lock both rows in consistent order to avoid deadlock
    const [from, to] = await Promise.all([
      t.oneOrNone(`SELECT * FROM accounts WHERE acc_num = $1 FOR UPDATE`, [fromAcc]),
      t.oneOrNone(`SELECT * FROM accounts WHERE acc_num = $1 FOR UPDATE`, [toAcc])
    ]);

    if (!from) throw new Error('Source account not found');
    if (!to) throw new Error('Destination account not found');
    if (from.balance < amount) throw new Error('Insufficient balance');

    await t.none(
      `UPDATE accounts SET balance = balance - $1 WHERE acc_num = $2`,
      [amount, fromAcc]
    );
    await t.none(
      `UPDATE accounts SET balance = balance + $1 WHERE acc_num = $2`,
      [amount, toAcc]
    );

    await t.none(
      `INSERT INTO transactions (acc_num, type, amount, ref_acc)
       VALUES ($1, 'transfer_out', $2, $3)`,
      [fromAcc, amount, toAcc]
    );
    await t.none(
      `INSERT INTO transactions (acc_num, type, amount, ref_acc)
       VALUES ($1, 'transfer_in', $2, $3)`,
      [toAcc, amount, fromAcc]
    );

    return { from: fromAcc, to: toAcc, amount };
  });
}

async function getRecentTransactions(accNum) {
  return db.any(
    `SELECT * FROM transactions
     WHERE acc_num = $1
     ORDER BY created_at DESC
     LIMIT 10`,
    [accNum]
  );
}

async function getBalance(accNum) {
  const acc = await db.oneOrNone(
    `SELECT acc_num, balance FROM accounts WHERE acc_num = $1`, [accNum]
  );
  if (!acc) throw new Error('Account not found');
  return acc;
}

module.exports = { openAccount, deposit, withdraw, transfer, getRecentTransactions, getBalance };
