# Bank Admin Panel — Hackathon Reference Guide

---

## What I Built

A backend-first Bank Admin Panel with three complete implementations of the same problem:

| Folder | Stack |
|---|---|
| `/` (root) | Node.js + Express + PostgreSQL (pg-promise) |
| `bank-mysql/` | Node.js + Express + MySQL (mysql2) |
| `bank-mern/` | Node.js + Express + MongoDB (Mongoose) |

All three expose the same REST API, same folder structure, same controller logic.
Only the database layer changes.

---

## Features Implemented

- Create a new customer
- Open a bank account for a customer
- Deposit money into an account
- Withdraw money from an account
- Transfer money between two accounts
- View last 10 transactions for an account
- Check account balance

---

## Folder Structure (same across all versions)

```
project/
├── config/
│   └── db.js              # DB connection + table/schema creation on startup
├── models/                # (MERN only) Mongoose schemas
│   ├── Customer.js
│   ├── Account.js
│   └── Transaction.js
├── services/
│   ├── customerService.js # Pure DB logic for customer operations
│   └── accountService.js  # Pure DB logic — deposit, withdraw, transfer, transactions
├── controllers/
│   ├── customerController.js  # Parse req.body, validate, call service, return JSON
│   └── accountController.js
├── public/
│   └── index.html         # Bare HTML test client with fetch() calls
├── package.json
└── server.js              # Express app, routes, calls initDB() on startup
```

**Why this structure?**
- `services/` has zero knowledge of HTTP — pure business logic, easy to test
- `controllers/` has zero knowledge of DB — only handles request/response
- `config/db.js` is the single place to change credentials or connection settings

---

## How to Run

```bash
npm install
node server.js
# Open http://localhost:3000
```

Change DB credentials in `config/db.js` before running.

---

## API Reference

### Customers

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/customers` | `{ name, email, phone }` | Create new customer |
| GET | `/api/customers` | — | List all customers |

### Accounts

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/accounts` | `{ acc_num, customer_id }` | Open new account |
| GET | `/api/accounts/:acc_num/balance` | — | Get balance |
| POST | `/api/accounts/deposit` | `{ acc_num, amount }` | Deposit money |
| POST | `/api/accounts/withdraw` | `{ acc_num, amount }` | Withdraw money |
| POST | `/api/accounts/transfer` | `{ from_acc, to_acc, amount }` | Transfer money |
| GET | `/api/accounts/:acc_num/transactions` | — | Last 10 transactions |

### Sample Request — Transfer

```json
POST /api/accounts/transfer
{
  "from_acc": "ACC001",
  "to_acc": "ACC002",
  "amount": 500
}
```

### Sample Response — Success

```json
{ "from": "ACC001", "to": "ACC002", "amount": 500 }
```

### Sample Response — Error

```json
{ "error": "Insufficient balance" }
```

---

## Database Design

### PostgreSQL / MySQL

**customers**
```
id          SERIAL / AUTO_INCREMENT PRIMARY KEY
name        VARCHAR(100) NOT NULL
email       VARCHAR(100) UNIQUE NOT NULL
phone       VARCHAR(15)  UNIQUE NOT NULL
created_at  TIMESTAMP DEFAULT NOW()
```

**accounts**
```
id          SERIAL / AUTO_INCREMENT PRIMARY KEY
acc_num     VARCHAR(20) UNIQUE NOT NULL
customer_id INT REFERENCES customers(id)
balance     NUMERIC(15,2) DEFAULT 0 CHECK (balance >= 0)
created_at  TIMESTAMP DEFAULT NOW()
```

**transactions**
```
id          SERIAL / AUTO_INCREMENT PRIMARY KEY
acc_num     VARCHAR(20) NOT NULL
type        CHECK IN ('deposit','withdrawal','transfer_in','transfer_out')
amount      NUMERIC(15,2) CHECK (amount > 0)
ref_acc     VARCHAR(20)   -- counterparty account for transfers
created_at  TIMESTAMP DEFAULT NOW()
```

### MongoDB (Mongoose)

- `Customer` — name, email (unique), phone (unique), timestamps
- `Account` — acc_num (unique), customer_id (ObjectId ref), balance (min: 0), timestamps
- `Transaction` — acc_num, type (enum), amount (min: 0.01), ref_acc, timestamps

---

## Data Integrity Decisions

**Why `CHECK (balance >= 0)` at DB level?**
Even if application code has a bug, the database will reject a negative balance.
Defense in depth — never rely only on app-level checks for financial data.

**Why `SELECT FOR UPDATE` in PostgreSQL/MySQL?**
When two requests hit withdraw at the same time, both read the same balance.
Without a row lock, both could pass the balance check and both deduct — resulting in a negative balance.
`FOR UPDATE` locks the row so the second request waits until the first commits.

**Why `findOneAndUpdate` with `{ balance: { $gte: amount } }` in MongoDB?**
MongoDB document updates are atomic at the single-document level.
By putting the balance check inside the query filter, the deduction only happens
if the balance is still sufficient at the moment of the write — no separate lock needed.

**Why `ENUM` / `CHECK` on transaction type?**
Prevents garbage data. Only valid strings can ever enter the transactions table.

---

## If the Problem Statement Changes — What to Do

### New entity added (e.g. Loans, Fixed Deposits)

1. Add table in `config/db.js` (SQL) or new file in `models/` (MongoDB)
2. Create `services/loanService.js` with the DB logic
3. Create `controllers/loanController.js` with req/res handling
4. Add routes in `server.js`

### New field on existing entity (e.g. add `address` to customer)

1. Add column in the CREATE TABLE in `config/db.js` (SQL) or add field to schema (Mongoose)
2. Update the INSERT query / `new Customer({...})` in the service
3. Update controller validation if the field is required

### New business rule (e.g. max withdrawal limit per day)

- Add the check inside the relevant service function before the DB write
- Example: query sum of today's withdrawals, compare against limit, throw if exceeded

### DB credentials change (sandbox gives different host/user/pass)

- Only touch `config/db.js` — 4 lines max

### Port change

- Only touch `const PORT` in `server.js`

### Switch from PostgreSQL to MySQL

- `package.json`: `pg-promise` → `mysql2`
- `config/db.js`: full rewrite (pool setup + `AUTO_INCREMENT` instead of `SERIAL`)
- `services/`: `$1,$2` → `?`, destructure `[rows]` from results, manual SELECT after INSERT
- Everything else: untouched

### Switch from SQL to MongoDB

- `package.json`: SQL driver → `mongoose`
- `config/db.js`: `mongoose.connect(URI)` — 3 lines
- Add `models/` folder with schemas
- `services/`: rewrite queries to Mongoose methods
- `controllers/`, `server.js`, `public/index.html`: untouched

---

## Things That Make This Stand Out

- **Separation of concerns** — controllers never touch the DB, services never touch req/res
- **Row-level locking** — `SELECT FOR UPDATE` prevents race conditions on concurrent withdrawals
- **DB-level constraints** — `CHECK`, `UNIQUE`, `NOT NULL`, `ENUM` as a second safety net
- **Atomic MongoDB updates** — `$inc` with `$gte` filter instead of read-then-write
- **Transfer logs both sides** — a transfer creates two transaction records (transfer_out + transfer_in) so both accounts have a complete history
- **initDB() on startup** — tables are created automatically, no manual SQL setup needed
- **Single config change** to switch environments — all credentials in one file
- **Same API contract across all 3 DB implementations** — frontend never changes

---

## 15 Questions You Will Likely Be Asked

---

**Q1. Why did you separate services and controllers?**

Controllers handle HTTP — they read `req.body`, validate input, and send `res.json()`.
Services handle data — they talk to the database and contain business logic.
If tomorrow you want to expose the same logic via a CLI or a cron job, you just call the service directly without touching the controller. It also makes the code easier to debug — if a bug is in the DB query, you look in services. If it's in the response format, you look in controllers.

---

**Q2. What is a database transaction and why did you use it?**

A transaction is a group of DB operations that either all succeed or all fail together.
In a transfer, you deduct from one account and credit another. If the credit step crashes after the deduct, money disappears. Wrapping both in a transaction means if anything fails, the deduct is rolled back automatically. The DB is never left in a half-updated state.

---

**Q3. What is SELECT FOR UPDATE and why is it needed?**

It's a row-level lock. When two API requests hit withdraw at the same time, both read the same balance — say ₹1000. Both pass the `balance >= amount` check. Both deduct ₹800. Balance goes to -₹600.
`SELECT FOR UPDATE` makes the second request wait at the read step until the first transaction commits. By then the balance is ₹200, the check fails, and the second withdrawal is correctly rejected.

---

**Q4. How did you handle atomicity in MongoDB without transactions?**

MongoDB's `findOneAndUpdate` is atomic at the document level. I used:
```js
Account.findOneAndUpdate(
  { acc_num: accNum, balance: { $gte: amount } },
  { $inc: { balance: -amount } }
)
```
The balance check and the deduction happen in a single atomic operation. If the balance dropped between a separate read and write, the query filter `$gte: amount` would simply match zero documents and the update wouldn't apply — so I throw an error. No separate lock needed.

---

**Q5. Why did you put constraints like CHECK and UNIQUE in the database instead of only in the application?**

Application code can have bugs. Two requests can slip through simultaneously before a check runs. But the database enforces constraints at the storage level — no matter what the app does, the DB will reject a duplicate email or a negative balance. It's a second line of defense. In financial systems especially, you never rely on a single layer of validation.

---

**Q6. What HTTP status codes did you use and why?**

- `201 Created` — when a new resource is successfully created (customer, account)
- `200 OK` — successful reads and updates
- `400 Bad Request` — missing fields, invalid input, business rule violations (insufficient balance)
- `404 Not Found` — account or customer doesn't exist
- `500 Internal Server Error` — unexpected DB or server failures

Using correct status codes matters because clients (frontend, mobile apps, other services) use them to decide what to do next without parsing the response body.

---

**Q7. Why does a transfer create two transaction records?**

One `transfer_out` on the sender's account and one `transfer_in` on the receiver's account.
This way, when either customer checks their last 10 transactions, they see the transfer in their own history with the correct type and the counterparty's account number in `ref_acc`. If you only logged one record, one side would have no history of the event.

---

**Q8. What is pg-promise and why use it over the raw `pg` driver?**

`pg` is the raw PostgreSQL driver — you manage connections manually.
`pg-promise` wraps it with a connection pool, parameterized queries, and most importantly `db.tx()` — a clean API for transactions that automatically commits on success and rolls back on error. It removes a lot of boilerplate without being a heavy ORM.

---

**Q9. What is Mongoose and why use it for MongoDB?**

Mongoose is an ODM (Object Document Mapper) for MongoDB. It lets you define schemas with types, validation, and constraints — things MongoDB doesn't enforce natively. Without Mongoose, you could insert a document with `balance: "hello"` and MongoDB would accept it. Mongoose rejects it at the application level before it hits the DB.

---

**Q10. How does `express.static('public')` work?**

It tells Express to serve any file inside the `public/` folder as a static asset.
When the browser requests `/`, Express automatically serves `public/index.html`.
This means the frontend and backend run on the same port — no CORS issues, no separate server needed.

---

**Q11. What would you add if you had more time?**

- JWT-based authentication so only admins can access the panel
- Input sanitization middleware to prevent injection attacks
- Pagination on the transactions endpoint instead of a hard LIMIT 10
- A proper React frontend with a dashboard showing account summaries
- Environment variables via `.env` file instead of hardcoded DB credentials
- Logging middleware (morgan) to track all incoming requests

---

**Q12. What is a connection pool and why does it matter?**

A connection pool keeps a set of DB connections open and reuses them across requests.
Opening a new DB connection for every HTTP request is expensive — it adds 50-100ms of latency and can exhaust DB connection limits under load.
With a pool, connections are borrowed, used, and returned. `pg-promise` and `mysql2` both manage this automatically with the pool config.

---

**Q13. Why did you use `DECIMAL`/`NUMERIC` for balance instead of `FLOAT`?**

`FLOAT` uses binary floating point which can't represent decimal fractions exactly.
`0.1 + 0.2` in a float gives `0.30000000000000004`.
In financial applications, even a fraction of a rupee error is unacceptable.
`DECIMAL(15,2)` stores exact decimal values — always precise to 2 decimal places.

---

**Q14. What is the difference between `db.one`, `db.any`, and `db.oneOrNone` in pg-promise?**

- `db.one` — expects exactly one row. Throws if zero or more than one row returned.
- `db.any` — expects zero or more rows. Always returns an array, never throws.
- `db.oneOrNone` — expects zero or one row. Returns the row or `null`. Throws if more than one.

Using the right method means the query result shape is guaranteed — you don't need to check `if (rows.length === 0)` manually every time.

---

**Q15. If two users transfer money to the same account at the exact same time, what happens?**

In PostgreSQL/MySQL — both transactions try to lock the destination account row with `FOR UPDATE`. One gets the lock first, completes, and releases it. The second then acquires the lock and runs against the updated balance. The final balance is correct — both credits are applied.

In MongoDB — `$inc` on a document is atomic. MongoDB's write lock at the document level means both increments are applied sequentially even if they arrive simultaneously. The result is always the sum of both transfers added correctly.

---

## Quick Cheat Sheet — DB Swap in 5 Minutes

| What to change | PostgreSQL | MySQL | MongoDB |
|---|---|---|---|
| Driver | `pg-promise` | `mysql2` | `mongoose` |
| Placeholder | `$1, $2` | `?` | no placeholders (JS objects) |
| Auto increment | `SERIAL` | `INT AUTO_INCREMENT` |  `_id` (auto) |
| Get inserted row | `RETURNING *` | SELECT by `insertId` | `.save()` returns doc |
| Transaction | `db.tx(async t => {})` | `getConnection()` + `beginTransaction()` | `findOneAndUpdate` atomic |
| Row lock | `SELECT FOR UPDATE` | `SELECT FOR UPDATE` | `{ $gte: amount }` in filter |
| Port | 5432 | 3306 | 27017 |
| Files changed | `config/db.js`, `services/` | `config/db.js`, `services/` | `config/db.js`, `services/`, add `models/` |
| Files untouched | `controllers/`, `server.js`, `public/` | `controllers/`, `server.js`, `public/` | `controllers/`, `server.js`, `public/` |
