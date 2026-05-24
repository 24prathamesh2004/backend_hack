const mongoose = require('mongoose');
const Account = require('../models/Account');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');

async function openAccount(accNum, customerId) {
  // Check if customer exists
  const customer = await Customer.findById(customerId);
  if (!customer) throw new Error('Customer not found');

  const account = new Account({ acc_num: accNum, customer_id: customerId });
  return account.save();
}

async function deposit(accNum, amount) {
  // findOneAndUpdate is atomic for single-doc ops in MongoDB
  const acc = await Account.findOneAndUpdate(
    { acc_num: accNum },
    { $inc: { balance: amount } },
    { new: true, runValidators: true }
  );
  if (!acc) throw new Error('Account not found');

  await Transaction.create({ acc_num: accNum, type: 'deposit', amount });
  return acc;
}

async function withdraw(accNum, amount) {
  // Check balance first, then deduct atomically
  const acc = await Account.findOne({ acc_num: accNum });
  if (!acc) throw new Error('Account not found');
  if (acc.balance < amount) throw new Error('Insufficient balance');

  // $inc with negative value + min:0 validator acts as our safety net
  const updated = await Account.findOneAndUpdate(
    { acc_num: accNum, balance: { $gte: amount } },
    { $inc: { balance: -amount } },
    { new: true, runValidators: true }
  );
  // If another request drained the balance between our check and update
  if (!updated) throw new Error('Insufficient balance');

  await Transaction.create({ acc_num: accNum, type: 'withdrawal', amount });
  return updated;
}

async function transfer(fromAcc, toAcc, amount) {
  const from = await Account.findOne({ acc_num: fromAcc });
  const to   = await Account.findOne({ acc_num: toAcc });

  if (!from) throw new Error('Source account not found');
  if (!to)   throw new Error('Destination account not found');
  if (from.balance < amount) throw new Error('Insufficient balance');

  // Deduct from sender atomically with balance guard
  const updatedFrom = await Account.findOneAndUpdate(
    { acc_num: fromAcc, balance: { $gte: amount } },
    { $inc: { balance: -amount } },
    { new: true, runValidators: true }
  );
  if (!updatedFrom) throw new Error('Insufficient balance');

  // Credit receiver
  await Account.findOneAndUpdate(
    { acc_num: toAcc },
    { $inc: { balance: amount } },
    { new: true, runValidators: true }
  );

  await Transaction.create([
    { acc_num: fromAcc, type: 'transfer_out', amount, ref_acc: toAcc },
    { acc_num: toAcc,   type: 'transfer_in',  amount, ref_acc: fromAcc }
  ]);

  return { from: fromAcc, to: toAcc, amount };
}

async function getRecentTransactions(accNum) {
  return Transaction.find({ acc_num: accNum })
    .sort({ createdAt: -1 })
    .limit(10);
}

async function getBalance(accNum) {
  const acc = await Account.findOne(
    { acc_num: accNum },
    { acc_num: 1, balance: 1 }
  );
  if (!acc) throw new Error('Account not found');
  return acc;
}

module.exports = { openAccount, deposit, withdraw, transfer, getRecentTransactions, getBalance };
