export function isValidName(name: string): boolean {
  if (!name || name.trim() === "") return false;
  // Allow alphabets and spaces only
  const regex = /^[a-zA-Z\s]+$/;
  return regex.test(name.trim());
}

export function isValidEmail(email: string): boolean {
  if (!email || email.trim() === "") return false;
  // Robust email validation regex
  const regex = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
  return regex.test(email.trim());
}

export function isValidDate(dateStr: string): boolean {
  if (!dateStr || dateStr.length !== 8) return false;
  const regex = /^\d{8}$/;
  if (!regex.test(dateStr)) return false;

  const day = parseInt(dateStr.substring(0, 2), 10);
  const month = parseInt(dateStr.substring(2, 4), 10);
  const year = parseInt(dateStr.substring(4, 8), 10);

  if (month < 1 || month > 12) return false;

  const daysInMonth = [
    31, (isLeapYear(year) ? 29 : 28), 31, 30, 31, 30,
    31, 31, 30, 31, 30, 31
  ];

  if (day < 1 || day > daysInMonth[month - 1]) return false;

  return true;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}
