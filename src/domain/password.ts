// Requisitos de contraseña, evaluados en cada tecla durante el registro
export const passwordChecks = (pw: string) => [
  { id: 'len', label: 'Al menos 8 caracteres', ok: pw.length >= 8 },
  { id: 'upper', label: 'Una letra mayúscula', ok: /[A-Z]/.test(pw) },
  { id: 'lower', label: 'Una letra minúscula', ok: /[a-z]/.test(pw) },
  { id: 'digit', label: 'Un número', ok: /\d/.test(pw) },
  { id: 'symbol', label: 'Un símbolo (por ejemplo ! ? # $)', ok: /[!-\/:-@\[-`{-~]/.test(pw) },
];
export const isStrongPassword = (pw: string) => passwordChecks(pw).every((c) => c.ok);
