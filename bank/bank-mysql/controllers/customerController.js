const { createCustomer, getAllCustomers } = require('../services/customerService');

async function addCustomer(req, res) {
  const { name, email, phone } = req.body;
  if (!name || !email || !phone)
    return res.status(400).json({ error: 'name, email and phone are required' });

  try {
    const customer = await createCustomer(name, email, phone);
    res.status(201).json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function listCustomers(req, res) {
  try {
    const customers = await getAllCustomers();
    res.json(customers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { addCustomer, listCustomers };
