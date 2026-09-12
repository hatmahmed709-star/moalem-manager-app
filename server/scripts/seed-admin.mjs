import { assertRuntimeConfiguration } from '../src/config.mjs';
import { closeDatabase } from '../src/db.mjs';
import { seedAdministrator } from '../src/services/auth-service.mjs';

assertRuntimeConfiguration();
const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;
if (!username || !password) throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD are required');

try {
  const result = await seedAdministrator({
    username,
    password,
    schoolName: process.env.SCHOOL_NAME || 'مدرسة القادسية الابتدائية للبنين',
    academicYear: process.env.ACADEMIC_YEAR || '2026-2027',
    teacherName: process.env.TEACHER_NAME || 'الأستاذ أكرم حاتم الغزالي'
  });
  process.stdout.write(`Administrator ${result.username} is ready.\n`);
} finally {
  await closeDatabase();
}
