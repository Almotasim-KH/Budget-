"use strict";

/**
 * Storage for users and budgets.
 *
 * Dev mode (`npm run dev`, NODE_ENV=development) keeps everything in memory so
 * signup/login work locally without MySQL. Data resets when the server restarts.
 * Every other environment (production, tests) uses MySQL.
 *
 * Both backends expose the same async functions:
 *   createUser(username, passwordHash, initialState) -> userId   (throws DuplicateUserError)
 *   findUser(username)        -> { id, password_hash } | null
 *   getBudget(userId)         -> state object | null
 *   insertBudgetIfMissing(userId, state)
 *   saveBudget(userId, state)
 */

class DuplicateUserError extends Error {
  constructor() {
    super("Username already taken");
    this.code = "DUPLICATE_USER";
  }
}

const clone = (v) => JSON.parse(JSON.stringify(v));

function memoryStore() {
  const users = new Map(); // username -> { id, password_hash }
  const budgets = new Map(); // userId -> state
  let nextId = 1;

  return {
    async createUser(username, passwordHash, initialState) {
      if (users.has(username)) throw new DuplicateUserError();
      const id = nextId++;
      users.set(username, { id, password_hash: passwordHash });
      budgets.set(id, clone(initialState));
      return id;
    },
    async findUser(username) {
      return users.get(username) || null;
    },
    async getBudget(userId) {
      return budgets.has(userId) ? clone(budgets.get(userId)) : null;
    },
    async insertBudgetIfMissing(userId, state) {
      if (!budgets.has(userId)) budgets.set(userId, clone(state));
    },
    async saveBudget(userId, state) {
      budgets.set(userId, clone(state));
    }
  };
}

function mysqlStore() {
  // Loaded lazily so dev mode never opens a MySQL connection.
  const { pool } = require("./db");
  const parse = (raw) => (typeof raw === "string" ? JSON.parse(raw) : raw);

  return {
    async createUser(username, passwordHash, initialState) {
      const client = await pool.getConnection();
      try {
        await client.beginTransaction();
        const [existing] = await client.query("SELECT 1 FROM users WHERE username = ?", [username]);
        if (existing.length > 0) {
          await client.rollback();
          throw new DuplicateUserError();
        }
        const [inserted] = await client.query(
          "INSERT INTO users (username, password_hash) VALUES (?, ?)",
          [username, passwordHash]
        );
        const userId = inserted.insertId;
        await client.query(
          "INSERT INTO budgets (user_id, state) VALUES (?, ?)",
          [userId, JSON.stringify(initialState)]
        );
        await client.commit();
        return userId;
      } catch (err) {
        if (!(err instanceof DuplicateUserError)) await client.rollback().catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    async findUser(username) {
      const [rows] = await pool.query(
        "SELECT id, password_hash FROM users WHERE username = ?",
        [username]
      );
      return rows[0] || null;
    },
    async getBudget(userId) {
      const [rows] = await pool.query("SELECT state FROM budgets WHERE user_id = ?", [userId]);
      // MySQL returns JSON columns as objects; MariaDB returns them as strings.
      return rows.length ? parse(rows[0].state) : null;
    },
    async insertBudgetIfMissing(userId, state) {
      await pool.query(
        "INSERT IGNORE INTO budgets (user_id, state) VALUES (?, ?)",
        [userId, JSON.stringify(state)]
      );
    },
    async saveBudget(userId, state) {
      await pool.query(
        `INSERT INTO budgets (user_id, state, updated_at)
         VALUES (?, ?, NOW())
         ON DUPLICATE KEY UPDATE state = VALUES(state), updated_at = NOW()`,
        [userId, JSON.stringify(state)]
      );
    }
  };
}

let instance;
function getStore() {
  if (!instance) {
    instance = process.env.NODE_ENV === "development" ? memoryStore() : mysqlStore();
  }
  return instance;
}

module.exports = { getStore, DuplicateUserError };
