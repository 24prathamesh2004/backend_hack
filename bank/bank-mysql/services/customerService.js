const { pool } = require('../config/db');

async function createCustomer(name, email, phone) {
  const [result] = await pool.query(
    `INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)`,
    [name, email, phone]
  );
  // mysql2 doesn't support RETURNING, so fetch the inserted row manually
  const [rows] = await pool.query(
    `SELECT * FROM customers WHERE id = ?`, [result.insertId]
  );
  return rows[0];
}

async function getAllCustomers() {
  const [rows] = await pool.query(
    `SELECT * FROM customers ORDER BY created_at DESC`
  );
  return rows;
}

module.exports = { createCustomer, getAllCustomers };
