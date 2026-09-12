const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function requireUuid(value, fieldName) {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw Object.assign(new Error(`${fieldName} must be a valid UUID`), { statusCode: 400 });
  }
  return value;
}

export function requireText(value, fieldName, maximum = 500) {
  if (typeof value !== 'string' || !value.trim()) {
    throw Object.assign(new Error(`${fieldName} is required`), { statusCode: 400 });
  }
  if (value.trim().length > maximum) {
    throw Object.assign(new Error(`${fieldName} exceeds ${maximum} characters`), { statusCode: 400 });
  }
  return value.trim();
}

export function requireInteger(value, fieldName, minimum, maximum) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < minimum || number > maximum) {
    throw Object.assign(new Error(`${fieldName} must be an integer from ${minimum} to ${maximum}`), { statusCode: 400 });
  }
  return number;
}
