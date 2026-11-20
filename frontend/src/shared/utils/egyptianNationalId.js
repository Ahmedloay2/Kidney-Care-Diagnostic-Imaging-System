const VALID_GOVERNORATES = new Set([
  '01', '02', '03', '04',
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  '21', '22', '23', '24', '25', '26', '27', '28', '29',
  '31', '32', '33', '34', '35',
  '88',
]);

export function calculateAge(dobString) {
  if (!dobString) return null;
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? age : 0;
}

export function parseEgyptianNationalId(rawId) {
  const id = String(rawId || '').trim();
  if (!id) {
    return { valid: false, error: '' };
  }
  if (!/^\d{14}$/.test(id)) {
    return { valid: false, error: 'National ID must be exactly 14 digits.' };
  }

  const centuryDigit = id[0];
  if (centuryDigit !== '2' && centuryDigit !== '3') {
    return {
      valid: false,
      error: 'Invalid century digit (must start with 2 or 3).',
    };
  }

  const centuryBase = centuryDigit === '2' ? 1900 : 2000;
  const year = centuryBase + Number(id.slice(1, 3));
  const month = Number(id.slice(3, 5));
  const day = Number(id.slice(5, 7));

  const dobDate = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    dobDate.getUTCFullYear() === year &&
    dobDate.getUTCMonth() === month - 1 &&
    dobDate.getUTCDate() === day;

  if (!isRealDate || dobDate > new Date()) {
    return {
      valid: false,
      error: 'National ID contains an invalid or future birth date.',
    };
  }

  const govCode = id.slice(7, 9);
  if (!VALID_GOVERNORATES.has(govCode)) {
    return {
      valid: false,
      error: 'National ID contains an invalid governorate code.',
    };
  }

  const genderDigit = Number(id[12]);
  const gender = genderDigit % 2 === 1 ? 'male' : 'female';
  const date_of_birth = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return {
    valid: true,
    date_of_birth,
    gender,
    age: calculateAge(date_of_birth),
  };
}