# Hackathon Problem-Solving Playbook
### How to approach any backend problem statement from scratch

---

## The Golden Rule

> Read the problem once for understanding. Read it again to extract nouns and verbs.
> Nouns become tables. Verbs become API endpoints.

That one rule will get you 80% of the way through any problem statement.

---

## Step-by-Step Flow

```
Read Problem
     ↓
Extract Entities (nouns)     ← these become tables / collections
     ↓
Extract Actions (verbs)      ← these become API endpoints
     ↓
Identify Relationships       ← foreign keys / references
     ↓
Design Tables + Fields       ← column names, types, constraints
     ↓
Plan API Routes              ← method + path + request body + response
     ↓
Set up folder structure      ← config, models, services, controllers
     ↓
Write config/db.js           ← connection + CREATE TABLE / schema
     ↓
Write services/              ← one function per action, pure DB logic
     ↓
Write controllers/           ← validate input, call service, return JSON
     ↓
Wire routes in server.js     ← connect URL to controller function
     ↓
Build public/index.html      ← one button + fetch() per endpoint
     ↓
Test every endpoint          ← happy path first, then edge cases
```

---

## Phase 1 — Read and Extract (5 minutes)

Read the problem statement and pull out two lists.

**Extract ENTITIES (nouns) — these become your tables**

Look for things that need to be stored:
- Customer, User, Employee, Student → table
- Product, Item, Course, Book → table
- Order, Invoice, Ticket, Booking → table
- Account, Wallet, Transaction → table

**Extract ACTIONS (verbs) — these become your API endpoints**

Look for things the system needs to do:
- create, register, add → POST
- get, view, list, fetch, show → GET
- update, edit, modify → PUT / PATCH
- delete, remove, cancel → DELETE
- deposit, withdraw, transfer, enroll, book, assign → POST (these are business actions)

---

### Example — Bank Problem

Problem says: *"Admin can create customers, open accounts, deposit, withdraw, transfer, view transactions"*

Entities → `customers`, `accounts`, `transactions`
Actions → `create customer`, `open account`, `deposit`, `withdraw`, `transfer`, `view transactions`

---

### Example — Library Problem

Problem says: *"Librarian can add books, register members, issue a book to a member, return a book, see all issued books"*

Entities → `books`, `members`, `issues`
Actions → `add book`, `register member`, `issue book`, `return book`, `list issued books`

---

### Example — Hospital Problem

Problem says: *"Admin manages doctors and patients. Patients can book appointments. Doctor can update appointment status"*

Entities → `doctors`, `patients`, `appointments`
Actions → `add doctor`, `add patient`, `book appointment`, `update status`, `list appointments`

---

## Phase 2 — Design Tables (10 minutes)

Once you have your entities, design each table using this checklist:

### For every table ask:

1. **What is the primary key?** → always `id SERIAL` (Postgres) / `INT AUTO_INCREMENT` (MySQL) / `_id` (Mongo)
2. **What fields are required?** → mark as `NOT NULL`
3. **What fields must be unique?** → add `UNIQUE` constraint
4. **What fields have a fixed set of values?** → use `CHECK IN (...)` or `ENUM`
5. **What fields are numbers that must stay in a range?** → use `CHECK (value >= 0)`
6. **Which tables reference other tables?** → add foreign key / ObjectId ref
7. **Do you need to know when a record was created?** → add `created_at TIMESTAMP DEFAULT NOW()`

---

### Field Type Cheat Sheet

| Data | SQL Type | Mongoose Type |
|---|---|---|
| Names, titles, codes | `VARCHAR(100)` | `String` |
| Long text, descriptions | `TEXT` | `String` |
| Whole numbers (count, age) | `INT` | `Number` |
| Money, precise decimals | `NUMERIC(15,2)` | `Number` |
| True/False flags | `BOOLEAN` | `Boolean` |
| Dates and times | `TIMESTAMP` | `Date` |
| Fixed options (status, type) | `CHECK` / `ENUM` | `enum: [...]` |
| Reference to another table | `INT REFERENCES table(id)` | `ObjectId ref: 'Model'` |

---

### Constraints Cheat Sheet

| Rule | SQL | Mongoose |
|---|---|---|
| Field must exist | `NOT NULL` | `required: true` |
| No duplicates | `UNIQUE` | `unique: true` |
| Only specific values | `CHECK (col IN ('a','b'))` | `enum: ['a', 'b']` |
| Number must be positive | `CHECK (amount > 0)` | `min: 0.01` |
| Number can't go negative | `CHECK (balance >= 0)` | `min: 0` |
| Link to another table | `FOREIGN KEY` | `ref: 'ModelName'` |

---

### Table Design Template

```
TABLE: <name>
--------------------------
id           SERIAL PRIMARY KEY
<field1>     VARCHAR(100) NOT NULL
<field2>     VARCHAR(100) UNIQUE NOT NULL
<field3>     NUMERIC(15,2) DEFAULT 0 CHECK (<field3> >= 0)
<status>     VARCHAR(20) CHECK (status IN ('active','inactive'))
<foreign_id> INT REFERENCES <other_table>(id)
created_at   TIMESTAMP DEFAULT NOW()
```

---

## Phase 3 — Plan API Routes (5 minutes)

Map every action to a route before writing any code.

### Route Planning Template

```
ACTION          METHOD   PATH                          BODY
-----------     ------   --------------------------    -------------------------
Create X        POST     /api/xs                       { field1, field2, ... }
List all X      GET      /api/xs                       —
Get one X       GET      /api/xs/:id                   —
Update X        PUT      /api/xs/:id                   { fields to update }
Delete X        DELETE   /api/xs/:id                   —
Business action POST     /api/xs/<verb>                { relevant fields }
```

### Real Example — Library System

```
Add book        POST     /api/books                    { title, author, isbn }
List books      GET      /api/books                    —
Register member POST     /api/members                  { name, email, phone }
Issue book      POST     /api/issues                   { book_id, member_id }
Return book     PUT      /api/issues/:id/return        —
List issued     GET      /api/issues                   —
```

### HTTP Method Rules

- `POST` → creating something new OR performing a business action (deposit, transfer, book, enroll)
- `GET` → reading data, never changes anything
- `PUT` → replacing/updating an existing record
- `PATCH` → updating only specific fields of a record
- `DELETE` → removing a record

---

## Phase 4 — Folder Structure (2 minutes)

Always use this exact structure. Never deviate in a hackathon.

```
project/
├── config/
│   └── db.js                  ← connection + table creation
├── models/                    ← ONLY for MongoDB/Mongoose
│   └── EntityName.js
├── services/
│   └── entityService.js       ← one file per entity, pure DB logic
├── controllers/
│   └── entityController.js    ← one file per entity, HTTP logic only
├── public/
│   └── index.html             ← test client
├── package.json
└── server.js                  ← routes + app startup
```

**Rule:** One service file + one controller file per entity.
If you have 3 entities, you have 3 service files and 3 controller files.

---

## Phase 5 — Build Order (stick to this sequence)

### 1. `package.json` first
Pick your driver based on the DB:
- PostgreSQL → `pg-promise`
- MySQL → `mysql2`
- MongoDB → `mongoose`

```bash
npm install
```

---

### 2. `config/db.js` second
- Set up the connection/pool
- Write all CREATE TABLE statements (or Mongoose schemas in `models/`)
- Export `{ db, initDB }` or `{ pool, initDB }` or `{ initDB }`

**Don't move on until you can connect to the DB.**

---

### 3. `services/` third — start with the simplest entity
- Write one function per action
- No `req`, no `res` anywhere in this file
- Just takes plain arguments, returns data or throws an error
- For anything that touches multiple tables → wrap in a transaction

---

### 4. `controllers/` fourth
For every controller function, follow this exact pattern:

```js
async function doSomething(req, res) {
  // 1. Extract from req.body or req.params
  const { field1, field2 } = req.body;

  // 2. Validate — check required fields
  if (!field1 || !field2)
    return res.status(400).json({ error: 'field1 and field2 are required' });

  // 3. Call service inside try/catch
  try {
    const result = await service.doSomething(field1, field2);
    res.status(201).json(result);   // 201 for create, 200 for everything else
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}
```

That's it. Every controller function looks like this. No exceptions.

---

### 5. `server.js` fifth
- Import express
- Import all controllers
- Register all routes
- Call `initDB()` then `app.listen()`

```js
const express = require('express');
const { initDB } = require('./config/db');

const app = express();
app.use(express.json());
app.use(express.static('public'));

// routes here

initDB().then(() => app.listen(3000, () => console.log('Running on 3000')));
```

---

### 6. `public/index.html` last
One section per endpoint:
- An `<h3>` label
- Input fields for the request body
- A button that calls a JS function
- A `<pre>` tag to show the response

```html
<h3>Create X</h3>
<input id="xField1" placeholder="Field 1" />
<input id="xField2" placeholder="Field 2" />
<button onclick="createX()">Create</button>
<pre id="createXRes"></pre>

<script>
  async function createX() {
    const res = await fetch('/api/xs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        field1: document.getElementById('xField1').value,
        field2: document.getElementById('xField2').value
      })
    });
    document.getElementById('createXRes').textContent =
      JSON.stringify(await res.json(), null, 2);
  }
</script>
```

---

## Phase 6 — Testing Order

Test in this sequence — each step depends on the previous one working.

```
1. Create entities first (POST /api/customers, /api/books, /api/doctors)
2. List them to confirm they saved (GET /api/customers)
3. Create dependent entities (POST /api/accounts needs a customer_id)
4. Test simple operations (deposit, add stock)
5. Test operations with constraints (withdraw more than balance → should fail)
6. Test the complex operation last (transfer, issue book)
7. Check transaction/history endpoint last
```

---

## Common Patterns You Will See Again and Again

### Pattern 1 — "Check if X exists before doing Y"
```js
const item = await db.oneOrNone('SELECT * FROM items WHERE id = $1', [id]);
if (!item) throw new Error('Item not found');
```

### Pattern 2 — "Status field that changes"
```js
// Table has: status VARCHAR(20) CHECK (status IN ('pending','active','closed'))
// Update it:
await db.none('UPDATE items SET status = $1 WHERE id = $2', ['active', id]);
```

### Pattern 3 — "One thing belongs to another"
```js
// Always verify the parent exists before inserting the child
const parent = await db.oneOrNone('SELECT id FROM parents WHERE id = $1', [parentId]);
if (!parent) throw new Error('Parent not found');
await db.one('INSERT INTO children (parent_id, ...) VALUES ($1, ...) RETURNING *', [parentId, ...]);
```

### Pattern 4 — "List all X that belong to Y"
```js
// SQL
return db.any('SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC', [customerId]);
// Mongoose
return Order.find({ customer_id: customerId }).sort({ createdAt: -1 });
```

### Pattern 5 — "Quantity / stock that must not go negative"
```js
// Same as balance — check before deducting, use DB constraint as backup
if (item.quantity < requestedQty) throw new Error('Insufficient stock');
await db.none('UPDATE items SET quantity = quantity - $1 WHERE id = $2', [requestedQty, itemId]);
```

### Pattern 6 — "Record every state change"
```js
// Whenever something important happens, insert a log/history/transaction record
await db.none(
  'INSERT INTO history (entity_id, action, details) VALUES ($1, $2, $3)',
  [entityId, 'status_changed', 'moved to active']
);
```

---

## Problem Statement → Solution Map

| Problem Domain | Likely Entities | Key Business Actions | Watch Out For |
|---|---|---|---|
| Banking | customers, accounts, transactions | deposit, withdraw, transfer | balance can't go negative, concurrent withdrawals |
| Library | books, members, issues | issue book, return book | book already issued, member limit |
| Hospital | doctors, patients, appointments | book appointment, cancel, update status | doctor availability, slot conflicts |
| E-commerce | products, customers, orders, order_items | place order, cancel order, update stock | stock going negative, order total calculation |
| Hotel | rooms, guests, bookings | check-in, check-out, book room | room already booked for dates, availability |
| College | students, courses, enrollments | enroll, drop course, view grades | enrollment limit per course, duplicate enrollment |
| Inventory | products, suppliers, stock_movements | add stock, remove stock, reorder | stock level alerts, negative stock |
| Parking | vehicles, slots, bookings | park vehicle, release slot | slot already occupied, calculate charges |

---

## Time Budget for a 3-Hour Hackathon

```
0:00 - 0:10   Read problem, extract entities and actions, plan tables and routes
0:10 - 0:20   Set up folder structure, package.json, npm install
0:20 - 0:35   config/db.js — connection + all CREATE TABLE statements
0:35 - 1:15   services/ — all service functions (this is the hardest part)
1:15 - 1:40   controllers/ — all controller functions
1:40 - 1:50   server.js — all routes wired up
1:50 - 2:10   public/index.html — test client
2:10 - 2:45   Testing — every endpoint, fix bugs
2:45 - 3:00   Buffer — cleanup, re-test, make sure server starts clean
```

If you finish early, add input validation you skipped. Don't add new features.

---

## Red Flags — Things That Kill Hackathon Submissions

- Server crashes on startup → `initDB()` failed, check DB credentials first
- `Cannot read property of undefined` → query returned nothing, add `if (!result)` check
- Negative balance / stock → missing constraint or missing balance check before deduct
- Duplicate key error → you're inserting something that already exists, handle it gracefully
- `relation does not exist` → table wasn't created, `initDB()` didn't run or threw silently
- Transfer succeeds but one account not updated → forgot to await one of the update queries
- `req.body` is undefined → forgot `app.use(express.json())` in server.js

---

## The Mindset

**Don't build everything at once.**
Get the DB connected first. Then get one endpoint working end-to-end.
Then repeat for the next endpoint. A working partial solution beats a broken complete one.

**Let the DB do the work.**
Constraints, foreign keys, CHECK, UNIQUE — these are free validation.
Write them once in the schema and never think about them again.

**Services are just functions.**
They take arguments, talk to the DB, return data or throw.
If you keep them clean, controllers write themselves.

**The HTML is just for demo.**
Don't spend more than 20 minutes on it. Ugly and working beats pretty and broken.
