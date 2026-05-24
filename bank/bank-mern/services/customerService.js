const Customer = require('../models/Customer');

async function createCustomer(name, email, phone) {
  const customer = new Customer({ name, email, phone });
  return customer.save();
}

async function getAllCustomers() {
  return Customer.find().sort({ createdAt: -1 });
}

module.exports = { createCustomer, getAllCustomers };
