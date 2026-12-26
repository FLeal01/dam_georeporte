import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './ui';
import { isStrongPassword, passwordChecks } from '../domain/password';
import { useAuth } from '../stores/authStore';
import { colors, radius, typography } from '../theme/theme';

export function AuthForm({ mode }: { mode: 'login' | 'registro' }) {
  const { signIn, signUp } = useAuth();
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const register = mode === 'registro';
  const checks = passwordChecks(password);

  const submit = async () => {
    if (register && (first.trim().length < 2 || last.trim().length < 2)) return setError('Escribe tu nombre y apellido.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Escribe un correo válido.');
    if (register && !isStrongPassword(password)) return setError('La contraseña no cumple los requisitos.');
    if (!register && !password) return setError('Escribe tu contraseña.');
    setError(null);
    setBusy(true);
    const msg = register ? await signUp(first.trim(), last.trim(), email.trim(), password) : await signIn(email.trim(), password);
    setBusy(false);
    if (msg) setError(msg);
    else setPassword('');
  };
  const box = { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.card } as const;
  const field = (label: string, value: string, set: (v: string) => void, extra: object = {}) => (
    <>
      <Text style={{ fontWeight: '600' }}>{label}</Text>
      <TextInput value={value} onChangeText={set} accessibilityLabel={label} autoCapitalize="none" style={[box, { minHeight: 48, padding: 12 }]} {...extra} />
    </>
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 12 }}>
      <Text accessibilityRole="header" style={typography.title}>{register ? 'Crear cuenta' : 'Iniciar sesión'}</Text>
      {register && field('Nombre', first, setFirst, { autoCapitalize: 'words', autoComplete: 'given-name', accessibilityHint: 'Escribe tu nombre' })}
      {register && field('Apellido', last, setLast, { autoCapitalize: 'words', autoComplete: 'family-name', accessibilityHint: 'Escribe tu apellido' })}
      {field('Correo electrónico', email, setEmail, { keyboardType: 'email-address', autoComplete: 'email', accessibilityHint: 'Escribe tu correo electrónico' })}
      <Text style={{ fontWeight: '600' }}>Contraseña</Text>
      <View style={[box, { flexDirection: 'row', alignItems: 'center' }]}>
        <TextInput value={password} onChangeText={setPassword} accessibilityLabel="Contraseña" accessibilityHint={register ? 'Mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo' : 'Escribe tu contraseña'} secureTextEntry={!show} maxLength={72}
          autoCapitalize="none" autoCorrect={false} autoComplete={register ? 'new-password' : 'current-password'}
          style={{ flex: 1, minHeight: 48, padding: 12 }} />
        <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onPress={() => setShow(!show)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={24} color={colors.muted} />
        </Pressable>
      </View>
      {register && (
        <View accessibilityLabel="Requisitos de la contraseña" style={{ gap: 4 }}>
          {checks.map((c) => (
            <Text key={c.id} accessibilityLabel={`${c.label}: ${c.ok ? 'cumplido' : 'pendiente'}`}
              style={{ color: c.ok ? '#166534' : colors.muted, fontWeight: c.ok ? '600' : '400' }}>
              {c.ok ? '✓' : '○'} {c.label}
            </Text>
          ))}
        </View>
      )}
      {error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{error}</Text>}
      <Button title={busy ? 'Un momento…' : register ? 'Registrarme' : 'Entrar'} selected disabled={busy || (register && !isStrongPassword(password))} onPress={submit} />
      <Button title={register ? 'Ya tengo cuenta' : 'Crear una cuenta'} disabled={busy}
        onPress={() => (register ? router.back() : router.push('/registro'))} />
    </ScrollView>
  );
}
