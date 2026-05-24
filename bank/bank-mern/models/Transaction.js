const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  acc_num: { type: String, required: true },
  type: {
    type: String,
    required: true,
    enum: ['deposit', 'withdrawal', 'transfer_in', 'transfer_out']
  },
  amount:  { type: Number, required: true, min: [0.01, 'Amount must be positive'] },
  ref_acc: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
