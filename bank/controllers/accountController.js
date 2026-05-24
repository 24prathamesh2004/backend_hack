const svc = require('../services/accountService');

async function openAccount(req, res) {
  const { acc_num, customer_id } = req.body;
  if (!acc_num || !customer_id)
    return res.status(400).json({ error: 'acc_num and customer_id are required' });

  try {
    const acc = await svc.openAccount(acc_num, customer_id);
    res.status(201).json(acc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function deposit(req, res) {
  const { acc_num, amount } = req.body;
  if (!acc_num || !amount || amount <= 0)
    return res.status(400).json({ error: 'acc_num and a positive amount are required' });

  try {
    const acc = await svc.deposit(acc_num, amount);
    res.json(acc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function withdraw(req, res) {
  const { acc_num, amount } = req.body;
  if (!acc_num || !amount || amount <= 0)
    return res.status(400).json({ error: 'acc_num and a positive amount are required' });

  try {
    const acc = await svc.withdraw(acc_num, amount);
    res.json(acc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function transfer(req, res) {
  const { from_acc, to_acc, amount } = req.body;
  if (!from_acc || !to_acc || !amount || amount <= 0)
    return res.status(400).json({ error: 'from_acc, to_acc and a positive amount are required' });
  if (from_acc === to_acc)
    return res.status(400).json({ error: 'Cannot transfer to the same account' });

  try {
    const result = await svc.transfer(from_acc, to_acc, amount);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function getTransactions(req, res) {
  const { acc_num } = req.params;
  if (!acc_num)
    return res.status(400).json({ error: 'acc_num is required' });

  try {
    const txns = await svc.getRecentTransactions(acc_num);
    res.json(txns);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function getBalance(req, res) {
  const { acc_num } = req.params;
  try {
    const acc = await svc.getBalance(acc_num);
    res.json(acc);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
}

module.exports = { openAccount, deposit, withdraw, transfer, getTransactions, getBalance };
