import { pool, withTransaction } from '../db.mjs';
import { ACADEMIC_LEVELS, LEARNING_STYLES } from '../domain/enums.mjs';
import { requireInteger, requireText, requireUuid } from './helpers.mjs';

export async function schoolRoutes(app) {
  app.post('/sync/classroom', async (request) => {
    const body = request.body || {};
    const schoolId = requireUuid(body.school_id, 'school_id');
    const teachers = Array.isArray(body.teachers) ? body.teachers.slice(0, 150) : [];
    const students = Array.isArray(body.students) ? body.students.slice(0, 1500) : [];
    return withTransaction(async (client) => {
      const classes = await client.query('SELECT class_id, grade_level FROM classes WHERE school_id = $1', [schoolId]);
      const classByGrade = new Map(classes.rows.map((item) => [Number(item.grade_level), item.class_id]));
      let teacherCount = 0;
      for (const value of teachers) {
        const fullName = requireText(value?.full_name, 'teacher.full_name', 240);
        await client.query(
          `INSERT INTO teachers (school_id, full_name) VALUES ($1, $2)
           ON CONFLICT (school_id, full_name) DO NOTHING`,
          [schoolId, fullName]
        );
        teacherCount += 1;
      }
      let studentCount = 0;
      for (const value of students) {
        const gradeLevel = requireInteger(value?.grade_level, 'student.grade_level', 1, 6);
        const classId = classByGrade.get(gradeLevel);
        if (!classId) throw Object.assign(new Error(`Class for grade ${gradeLevel} was not found`), { statusCode: 409 });
        const fullName = requireText(value?.full_name, 'student.full_name', 240);
        const academicLevel = value?.academic_level || 'AVERAGE';
        const styles = Array.isArray(value?.learning_style_flags) ? value.learning_style_flags : [];
        if (!ACADEMIC_LEVELS.includes(academicLevel) || styles.some((style) => !LEARNING_STYLES.includes(style))) {
          throw Object.assign(new Error(`Invalid adaptive attributes for ${fullName}`), { statusCode: 400 });
        }
        await client.query(
          `INSERT INTO students_master (class_id, full_name, academic_level, learning_style_flags)
           VALUES ($1, $2, $3, $4::learning_style_enum[])
           ON CONFLICT (class_id, full_name) DO UPDATE SET
             academic_level = EXCLUDED.academic_level,
             learning_style_flags = EXCLUDED.learning_style_flags`,
          [classId, fullName, academicLevel, styles]
        );
        studentCount += 1;
      }
      return { synced: true, teachers: teacherCount, students: studentCount };
    });
  });

  app.get('/classes', async (request) => {
    const { school_id: schoolId } = request.query || {};
    requireUuid(schoolId, 'school_id');
    const result = await pool.query(
      `SELECT c.*, count(sm.student_id)::integer AS student_count
       FROM classes c
       LEFT JOIN students_master sm ON sm.class_id = c.class_id
       WHERE c.school_id = $1
       GROUP BY c.class_id
       ORDER BY c.grade_level`,
      [schoolId]
    );
    return { items: result.rows };
  });

  app.get('/classes/:classId/students', async (request) => {
    const classId = requireUuid(request.params.classId, 'class_id');
    const result = await pool.query(
      `SELECT * FROM students_master WHERE class_id = $1 ORDER BY full_name`,
      [classId]
    );
    return { items: result.rows };
  });

  app.post('/students', async (request, reply) => {
    const body = request.body || {};
    const classId = requireUuid(body.class_id, 'class_id');
    const fullName = requireText(body.full_name, 'full_name', 240);
    const academicLevel = body.academic_level || 'AVERAGE';
    const styles = body.learning_style_flags || [];
    if (!ACADEMIC_LEVELS.includes(academicLevel)) throw Object.assign(new Error('Invalid academic_level'), { statusCode: 400 });
    if (!Array.isArray(styles) || styles.some((style) => !LEARNING_STYLES.includes(style))) {
      throw Object.assign(new Error('Invalid learning_style_flags'), { statusCode: 400 });
    }
    const result = await pool.query(
      `INSERT INTO students_master (class_id, full_name, academic_level, learning_style_flags)
       VALUES ($1, $2, $3, $4::learning_style_enum[])
       RETURNING *`,
      [classId, fullName, academicLevel, styles]
    );
    return reply.code(201).send(result.rows[0]);
  });

  app.patch('/students/:studentId', async (request) => {
    const studentId = requireUuid(request.params.studentId, 'student_id');
    const body = request.body || {};
    const fullName = body.full_name == null ? null : requireText(body.full_name, 'full_name', 240);
    const academicLevel = body.academic_level ?? null;
    const styles = body.learning_style_flags ?? null;
    if (academicLevel && !ACADEMIC_LEVELS.includes(academicLevel)) throw Object.assign(new Error('Invalid academic_level'), { statusCode: 400 });
    if (styles && (!Array.isArray(styles) || styles.some((style) => !LEARNING_STYLES.includes(style)))) {
      throw Object.assign(new Error('Invalid learning_style_flags'), { statusCode: 400 });
    }
    const result = await pool.query(
      `UPDATE students_master SET
         full_name = coalesce($2, full_name),
         academic_level = coalesce($3::academic_level_enum, academic_level),
         learning_style_flags = coalesce($4::learning_style_enum[], learning_style_flags)
       WHERE student_id = $1
       RETURNING *`,
      [studentId, fullName, academicLevel, styles]
    );
    if (!result.rowCount) throw Object.assign(new Error('Student not found'), { statusCode: 404 });
    return result.rows[0];
  });

  app.get('/teachers', async (request) => {
    const schoolId = requireUuid(request.query?.school_id, 'school_id');
    const result = await pool.query('SELECT * FROM teachers WHERE school_id = $1 ORDER BY full_name', [schoolId]);
    return { items: result.rows };
  });

  app.post('/teachers', async (request, reply) => {
    const body = request.body || {};
    const schoolId = requireUuid(body.school_id, 'school_id');
    const fullName = requireText(body.full_name, 'full_name', 240);
    const result = await pool.query(
      `INSERT INTO teachers (school_id, full_name) VALUES ($1, $2) RETURNING *`,
      [schoolId, fullName]
    );
    return reply.code(201).send(result.rows[0]);
  });

  app.post('/schedules', async (request, reply) => {
    const body = request.body || {};
    const result = await pool.query(
      `INSERT INTO daily_schedules
        (school_id, teacher_id, class_id, subject_name, school_date, lesson_number, starts_at, ends_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (class_id, school_date, lesson_number) DO UPDATE SET
         teacher_id = EXCLUDED.teacher_id,
         subject_name = EXCLUDED.subject_name,
         starts_at = EXCLUDED.starts_at,
         ends_at = EXCLUDED.ends_at
       RETURNING *`,
      [
        requireUuid(body.school_id, 'school_id'),
        body.teacher_id ? requireUuid(body.teacher_id, 'teacher_id') : null,
        requireUuid(body.class_id, 'class_id'),
        requireText(body.subject_name, 'subject_name', 120),
        requireText(body.school_date, 'school_date', 10),
        requireInteger(body.lesson_number, 'lesson_number', 1, 6),
        requireText(body.starts_at, 'starts_at', 8),
        requireText(body.ends_at, 'ends_at', 8)
      ]
    );
    return reply.code(201).send(result.rows[0]);
  });

  app.get('/schedules', async (request) => {
    const classId = request.query?.class_id ? requireUuid(request.query.class_id, 'class_id') : null;
    const schoolId = request.query?.school_id ? requireUuid(request.query.school_id, 'school_id') : null;
    if (!classId && !schoolId) throw Object.assign(new Error('class_id or school_id is required'), { statusCode: 400 });
    const result = await pool.query(
      `SELECT ds.*, c.grade_level, c.display_name, t.full_name AS teacher_name
       FROM daily_schedules ds
       JOIN classes c ON c.class_id = ds.class_id
       LEFT JOIN teachers t ON t.teacher_id = ds.teacher_id
       WHERE ($1::uuid IS NULL OR ds.class_id = $1)
         AND ($2::uuid IS NULL OR ds.school_id = $2)
       ORDER BY ds.school_date DESC, ds.lesson_number
       LIMIT 300`,
      [classId, schoolId]
    );
    return { items: result.rows };
  });

  app.post('/evaluations', async (request, reply) => {
    const body = request.body || {};
    const score = Number(body.score);
    if (!Number.isFinite(score) || score < 0 || score > 10) throw Object.assign(new Error('score must be from 0 to 10'), { statusCode: 400 });
    const result = await pool.query(
      `INSERT INTO student_evaluations
        (student_id, plan_id, score, excluded_from_general_average, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        requireUuid(body.student_id, 'student_id'),
        body.plan_id ? requireUuid(body.plan_id, 'plan_id') : null,
        score,
        Boolean(body.excluded_from_general_average),
        body.notes ? requireText(body.notes, 'notes', 2000) : null
      ]
    );
    return reply.code(201).send(result.rows[0]);
  });

  app.get('/notifications', async (request) => {
    const result = await pool.query(
      `SELECT * FROM notifications
       WHERE ($1::uuid IS NULL OR user_id = $1 OR user_id IS NULL)
       ORDER BY created_at DESC
       LIMIT 100`,
      [request.auth?.user_id || null]
    );
    return { items: result.rows };
  });

  app.post('/notifications/:notificationId/read', async (request) => {
    const notificationId = requireUuid(request.params.notificationId, 'notification_id');
    const result = await pool.query(
      `UPDATE notifications SET is_read = true WHERE notification_id = $1 RETURNING *`,
      [notificationId]
    );
    if (!result.rowCount) throw Object.assign(new Error('Notification not found'), { statusCode: 404 });
    return result.rows[0];
  });
}
