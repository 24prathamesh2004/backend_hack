const express = require('express');
const { initDB } = require('./config/db');
const customerCtrl = require('./controllers/customerController');
const accountCtrl = require('./controllers/accountController');

const app = express();
app.use(express.json());
app.use(express.static('public'));

// Customer routes
app.post('/api/customers', customerCtrl.addCustomer);
app.get('/api/customers', customerCtrl.listCustomers);

// Account routes
app.post('/api/accounts', accountCtrl.openAccount);
app.get('/api/accounts/:acc_num/balance', accountCtrl.getBalance);
app.post('/api/accounts/deposit', accountCtrl.deposit);
app.post('/api/accounts/withdraw', accountCtrl.withdraw);
app.post('/api/accounts/transfer', accountCtrl.transfer);
app.get('/api/accounts/:acc_num/transactions', accountCtrl.getTransactions);

const PORT = 3000;

initDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('DB init failed:', err.message);
    process.exit(1);
  });
