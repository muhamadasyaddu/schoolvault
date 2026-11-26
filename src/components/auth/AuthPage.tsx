import { useState } from 'react';
import { AuthShell } from './AuthShell';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { useGoogleReturn } from './useGoogleReturn';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const notice = useGoogleReturn();

  return (
    <AuthShell>
      {mode === 'login' ? (
        <LoginForm notice={notice} onSwitchToRegister={() => setMode('register')} />
      ) : (
        <RegisterForm onSwitchToLogin={() => setMode('login')} />
      )}
    </AuthShell>
  );
}