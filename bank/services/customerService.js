const { db } = require('../config/db');

async function createCustomer(name, email, phone) {
  return db.one(
    `INSERT INTO customers (name, email, phone)
     VALUES ($1, $2, $3) RETURNING *`,
    [name, email, phone]
  );
}

async function getAllCustomers() {
  return db.any(`SELECT * FROM customers ORDER BY created_at DESC`);
}

module.exports = { createCustomer, getAllCustomers };
