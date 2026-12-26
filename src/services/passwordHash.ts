import bcrypt from 'bcryptjs';
import * as Crypto from 'expo-crypto';

// bcryptjs no trae aleatoriedad segura en React Native: se la da el sistema operativo vía expo-crypto
bcrypt.setRandomFallback((len: number) => Array.from(Crypto.getRandomBytes(len)));

const COST = 10; // 2^10 rondas; bajar a 8 si el teléfono tarda demasiado
export const newSalt = () => bcrypt.genSalt(COST);
export const hashPassword = (password: string, salt: string) => bcrypt.hash(password, salt);
