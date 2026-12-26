import { isStrongPassword, passwordChecks } from '../domain/password';

const ok = (pw: string) => Object.fromEntries(passwordChecks(pw).map((c) => [c.id, c.ok]));

describe('Requisitos de contraseña', () => {
  it('una contraseña vacía no cumple nada', () => {
    expect(Object.values(ok('')).every((v) => v === false)).toBe(true);
  });

  it('detecta cada requisito por separado', () => {
    expect(ok('abcdefgh')).toEqual({ len: true, upper: false, lower: true, digit: false, symbol: false });
    expect(ok('ABCDEFGH')).toMatchObject({ upper: true, lower: false });
    expect(ok('12345678')).toMatchObject({ digit: true, lower: false });
    expect(ok('Ab1!')).toMatchObject({ len: false, symbol: true });
  });

  it('reconoce símbolos habituales', () => {
    ['!', '?', '#', '$', '_', '-', '@', '.'].forEach((s) => expect(ok(`a${s}`).symbol).toBe(true));
  });

  it('los espacios y las letras con tilde no cuentan como símbolo', () => {
    expect(ok('a b').symbol).toBe(false);
    expect(ok('ñandú').symbol).toBe(false);
  });

  it('acepta una contraseña que cumple todo', () => {
    expect(isStrongPassword('Abcdef1!')).toBe(true);
  });

  it.each([
    ['sin mayúscula', 'abcdef1!'],
    ['sin minúscula', 'ABCDEF1!'],
    ['sin número', 'Abcdefg!'],
    ['sin símbolo', 'Abcdef12'],
    ['muy corta', 'Ab1!'],
  ])('rechaza una contraseña %s', (_motivo, pw) => {
    expect(isStrongPassword(pw)).toBe(false);
  });
});
