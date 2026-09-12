export const SUBJECTS = Object.freeze({
  SCIENCE_GRADE_3: 3,
  SCIENCE_GRADE_4: 4,
  MATHEMATICS_GRADE_1: 1,
  ISLAMIC_GRADE_2: 2
});

export const ACADEMIC_LEVELS = Object.freeze(['WEAK', 'AVERAGE', 'ADVANCED']);
export const LEARNING_STYLES = Object.freeze(['VISUAL', 'KINESTHETIC', 'AUDITORY', 'TACTILE']);
export const METHOD_TYPES = Object.freeze([
  'CONCRETE',
  'VISUAL',
  'GAMIFIED',
  'STORYTELLING',
  'PEER',
  'MODELING',
  'KINESTHETIC',
  'INQUIRY',
  'SCAFFOLDED',
  'SPACED_REPETITION'
]);

export function assertSubjectGrade(subject, gradeLevel) {
  if (!(subject in SUBJECTS)) throw new Error(`Unsupported subject_enum: ${subject}`);
  if (SUBJECTS[subject] !== Number(gradeLevel)) {
    throw new Error(`${subject} is only valid for grade ${SUBJECTS[subject]}`);
  }
}
