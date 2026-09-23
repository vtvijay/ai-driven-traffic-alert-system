const pool = require("../config/database");


// ---------------------------------------------------------
// Find user by email
// ---------------------------------------------------------
const findUserByEmail = async (email) => {
  const result =
    await pool.query(
      `
        SELECT
          id,
          name,
          email,
          password_hash,
          created_at
        FROM users
        WHERE LOWER(email) = LOWER($1)
        LIMIT 1
      `,
      [email]
    );

  return (
    result.rows[0] ||
    null
  );
};


// ---------------------------------------------------------
// Find user by ID
// ---------------------------------------------------------
const findUserById = async (userId) => {
  const result =
    await pool.query(
      `
        SELECT
          id,
          name,
          email,
          created_at
        FROM users
        WHERE id = $1
        LIMIT 1
      `,
      [userId]
    );

  return (
    result.rows[0] ||
    null
  );
};


// ---------------------------------------------------------
// Create new user
// ---------------------------------------------------------
const createUser = async ({
  name,
  email,
  passwordHash,
}) => {
  const result =
    await pool.query(
      `
        INSERT INTO users (
          name,
          email,
          password_hash
        )
        VALUES ($1, $2, $3)
        RETURNING
          id,
          name,
          email,
          created_at
      `,
      [
        name,
        email,
        passwordHash,
      ]
    );

  return result.rows[0];
};


module.exports = {
  findUserByEmail,
  findUserById,
  createUser,
};
