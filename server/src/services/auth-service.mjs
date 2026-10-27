import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { pool, withTransaction } from '../db.mjs';

const scryptAsync = promisify(crypto.scrypt);

export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 8) throw new Error('Password must contain at least 8 characters');
  const salt = crypto.randomBytes(16);
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('base64url')}$${Buffer.from(derived).toString('base64url')}`;
}

export async function verifyPassword(password, encoded) {
  const [algorithm, saltText, hashText] = String(encoded).split('$');
  if (algorithm !== 'scrypt' || !saltText || !hashText) return false;
  const expected = Buffer.from(hashText, 'base64url');
  const actual = Buffer.from(await scryptAsync(password, Buffer.from(saltText, 'base64url'), expected.length));
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function login(username, password) {
  const selected = await pool.query(
    `SELECT user_id, school_id, username, password_hash, role
     FROM app_users
     WHERE lower(username) = lower($1) AND is_active = true`,
    [username]
  );
  const user = selected.rows[0];
  if (!user || !await verifyPassword(password, user.password_hash)) {
    throw Object.assign(new Error('اسم المستخدم أو كلمة المرور غير صحيحة'), { statusCode: 401 });
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
  await withTransaction(async client => {
    await client.query('DELETE FROM auth_sessions WHERE expires_at <= now() OR user_id = $1', [user.user_id]);
    await client.query(
      `INSERT INTO auth_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
      [user.user_id, tokenHash(token), expiresAt]
    );
  });
  return {
    token,
    expires_at: expiresAt.toISOString(),
    user: { user_id: user.user_id, school_id: user.school_id, username: user.username, role: user.role }
  };
}

export async function authenticateToken(token) {
  if (!token) return null;
  const selected = await pool.query(
    `SELECT au.user_id, au.username, au.role
     FROM auth_sessions session
     JOIN app_users au ON au.user_id = session.user_id
     WHERE session.token_hash = $1 AND session.expires_at > now() AND au.is_active = true`,
    [tokenHash(token)]
  );
  return selected.rows[0] || null;
}

export async function logout(token) {
  if (!token) return;
  await pool.query('DELETE FROM auth_sessions WHERE token_hash = $1', [tokenHash(token)]);
}

export async function seedAdministrator({ username, password, schoolName, academicYear, teacherName }) {
  const passwordHash = await hashPassword(password);
  return withTransaction(async (client) => {
    let school = await client.query(
      `SELECT school_id FROM schools WHERE school_name = $1 AND academic_year = $2 LIMIT 1`,
      [schoolName, academicYear]
    );
    if (!school.rowCount) {
      school = await client.query(
        `INSERT INTO schools (school_name, academic_year) VALUES ($1, $2) RETURNING school_id`,
        [schoolName, academicYear]
      );
    }
    const schoolId = school.rows[0].school_id;
    const user = await client.query(
      `INSERT INTO app_users (school_id, username, password_hash, role)
       VALUES ($1, $2, $3, 'ADMIN')
       ON CONFLICT (username) DO UPDATE SET
         school_id = EXCLUDED.school_id,
         password_hash = EXCLUDED.password_hash,
         is_active = true
       RETURNING user_id, username, role`,
      [schoolId, username, passwordHash]
    );
    const classNames = ['الأول الابتدائي', 'الثاني الابتدائي', 'الثالث الابتدائي', 'الرابع الابتدائي', 'الخامس الابتدائي', 'السادس الابتدائي'];
    for (const [index, displayName] of classNames.entries()) {
      await client.query(
        `INSERT INTO classes (school_id, grade_level, display_name)
         VALUES ($1, $2, $3)
         ON CONFLICT (school_id, grade_level) DO UPDATE SET display_name = EXCLUDED.display_name`,
        [schoolId, index + 1, displayName]
      );
    }
    if (teacherName) {
      await client.query(
        `INSERT INTO teachers (school_id, full_name) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [schoolId, teacherName]
      );
    }
    return { school_id: schoolId, ...user.rows[0] };
  });
}
