import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ErrorText, Input, Screen } from '../components/ui';
import { useSession } from '../lib/session';

export default function Login() {
  const { t } = useTranslation();
  const { signIn } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!username.trim() || !password) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(username.trim(), password);
    } catch (err) {
      setError(err.code ?? 'internal_error');
      setBusy(false);
    }
  };

  return (
    <Screen title={t('app')}>
      <Input
        placeholder={t('login.username')}
        autoCapitalize="none"
        autoCorrect={false}
        value={username}
        onChangeText={setUsername}
      />
      <Input
        placeholder={t('login.password')}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
      />
      <ErrorText code={error} />
      <Button title={t('login.submit')} disabled={busy} onPress={submit} />
    </Screen>
  );
}
