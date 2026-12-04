import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Alert, Button, Card, ErrorText, Input, Muted, Row, Screen, Title,
} from '../components/ui';
import { localName } from '../i18n';
import { api, DEMO } from '../lib/api';
import { useSession } from '../lib/session';
import { useLoad } from '../lib/use-load';
import { colors, fonts, radius, spacing } from '../ui/theme';

const load = () => api('/users');
const ROLES = ['requester', 'approver', 'storekeeper', 'manager'];
const MIN_PASSWORD = DEMO ? 4 : 8;
const needsDepartment = (role) => role === 'requester' || role === 'approver';

function Field({ label, hint, children }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {hint ? <Muted>{hint}</Muted> : null}
    </View>
  );
}

function Choice({ options, value, onChange }) {
  return (
    <Row>
      {options.map((option) => {
        const selected = String(option.value) === String(value);
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected && styles.chipOn]}
          >
            {selected ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
            <Text style={[styles.chipText, selected && styles.chipTextOn]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

// Consequences worth knowing before saving an edit. The server allows them all.
function warnings(user, next, users) {
  const found = [];
  const leaves = user.role === 'approver' && user.is_active
    && (next.role !== 'approver' || String(next.department_id) !== String(user.department_id)
      || !next.is_active);
  const others = users.some((u) => u.id !== user.id && u.is_active && u.role === 'approver'
    && String(u.department_id) === String(user.department_id));
  if (leaves && !others) found.push('admin.warnNoApprover');
  if (user.role === 'requester' && next.role !== 'requester') found.push('admin.warnRole');
  if (needsDepartment(user.role) && needsDepartment(next.role)
    && String(next.department_id) !== String(user.department_id)) found.push('admin.warnMove');
  return found;
}

function UserForm({ user, users, departments, onDone, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    username: '',
    full_name: user?.full_name ?? '',
    role: user?.role ?? 'requester',
    department_id: user?.department_id ?? null,
    password: '',
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const next = { ...form, is_active: user?.is_active ?? true };
  const complete = form.full_name.trim()
    && (!needsDepartment(form.role) || form.department_id)
    && (user || (form.username.trim().length >= 3 && form.password.length >= MIN_PASSWORD));

  const save = async () => {
    setBusy(true);
    const body = {
      full_name: form.full_name.trim(),
      role: form.role,
      department_id: needsDepartment(form.role) ? Number(form.department_id) : null,
    };
    try {
      if (user) await api(`/users/${user.id}`, { method: 'PATCH', body });
      else {
        await api('/users', {
          method: 'POST',
          body: { ...body, username: form.username.trim(), password: form.password },
        });
      }
      onDone(t('admin.saved'));
    } catch (err) {
      setError(err.code);
      setBusy(false);
    }
  };

  return (
    <Card>
      <Title>{user ? t('admin.edit', { name: user.username }) : t('admin.add')}</Title>

      {!user && (
        <Field label={t('login.username')} hint={t('admin.usernameHint')}>
          <Input
            accessibilityLabel={t('login.username')}
            autoCapitalize="none"
            autoCorrect={false}
            value={form.username}
            onChangeText={set('username')}
          />
        </Field>
      )}
      <Field label={t('admin.fullName')}>
        <Input accessibilityLabel={t('admin.fullName')} value={form.full_name} onChangeText={set('full_name')} />
      </Field>
      <Field label={t('admin.role')}>
        <Choice
          options={ROLES.map((role) => ({ value: role, label: t(`roleName.${role}`) }))}
          value={form.role}
          onChange={set('role')}
        />
      </Field>
      {needsDepartment(form.role) && (
        <Field label={t('admin.department')}>
          <Choice
            options={departments.map((d) => ({ value: d.id, label: localName(d) }))}
            value={form.department_id}
            onChange={set('department_id')}
          />
        </Field>
      )}
      {!user && (
        <Field label={t('login.password')} hint={t('admin.passwordHint', { count: MIN_PASSWORD })}>
          <Input accessibilityLabel={t('login.password')} secureTextEntry value={form.password} onChangeText={set('password')} />
        </Field>
      )}

      {user && warnings(user, next, users).map((key) => <Alert key={key}>{t(key)}</Alert>)}
      <ErrorText code={error} />

      <Row>
        <Button icon="content-save-outline" title={t('admin.save')} disabled={!complete || busy} loading={busy} onPress={save} />
        <Button kind="outline" title={t('back')} disabled={busy} onPress={onCancel} />
      </Row>
    </Card>
  );
}

function PasswordForm({ user, onDone, onCancel }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api(`/users/${user.id}/password`, { method: 'POST', body: { password } });
      onDone(t('admin.passwordSaved'));
    } catch (err) {
      setError(err.code);
      setBusy(false);
    }
  };

  return (
    <Card>
      <Title>{t('admin.passwordFor', { name: user.username })}</Title>
      <Field label={t('admin.newPassword')} hint={t('admin.passwordHint', { count: MIN_PASSWORD })}>
        <Input accessibilityLabel={t('admin.newPassword')} secureTextEntry value={password} onChangeText={setPassword} />
      </Field>
      <ErrorText code={error} />
      <Row>
        <Button icon="key-outline" title={t('admin.save')} disabled={password.length < MIN_PASSWORD || busy} loading={busy} onPress={save} />
        <Button kind="outline" title={t('back')} disabled={busy} onPress={onCancel} />
      </Row>
    </Card>
  );
}

function UserCard({ user, users, departments, self, onEdit, onPassword, onDone, onError }) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const department = departments.find((d) => String(d.id) === String(user.department_id));
  const editable = user.role !== 'admin';

  const setActive = async (isActive) => {
    try {
      await api(`/users/${user.id}`, { method: 'PATCH', body: { is_active: isActive } });
      setConfirming(false);
      onDone(t('admin.saved'));
    } catch (err) {
      onError(err.code);
    }
  };

  return (
    <Card>
      <Title>{user.full_name}</Title>
      <Muted>
        {[user.username, t(`roleName.${user.role}`), department && localName(department)]
          .filter(Boolean).join(' · ')}
      </Muted>
      <View style={styles.state}>
        <Icon
          name={user.is_active ? 'check-circle-outline' : 'cancel'}
          size={14}
          color={user.is_active ? colors.primary : colors.danger}
        />
        <Text style={[styles.stateText, !user.is_active && { color: colors.danger }]}>
          {t(user.is_active ? 'admin.active' : 'admin.inactive')}
        </Text>
      </View>

      {confirming ? (
        <>
          {warnings(user, { ...user, is_active: false }, users).map((key) => (
            <Alert key={key}>{t(key)}</Alert>
          ))}
          <Alert>{t('admin.deactivateQuestion')}</Alert>
          <Row>
            <Button kind="danger" icon="account-off-outline" title={t('admin.deactivate')} onPress={() => setActive(false)} />
            <Button kind="outline" title={t('back')} onPress={() => setConfirming(false)} />
          </Row>
        </>
      ) : (
        <Row>
          {editable && <Button kind="outline" icon="pencil-outline" title={t('admin.editShort')} onPress={onEdit} />}
          {(editable || self) && <Button kind="outline" icon="key-outline" title={t('admin.changePassword')} onPress={onPassword} />}
          {editable && (
            <Button
              kind="outline"
              icon={user.is_active ? 'account-off-outline' : 'account-check-outline'}
              title={t(user.is_active ? 'admin.deactivate' : 'admin.activate')}
              onPress={() => (user.is_active ? setConfirming(true) : setActive(true))}
            />
          )}
        </Row>
      )}
    </Card>
  );
}

export default function Admin() {
  const { t } = useTranslation();
  const { user: me } = useSession();
  const { data, error, loading, reload } = useLoad(load);
  const [open, setOpen] = useState(null); // { mode: 'add' | 'edit' | 'password', user }
  const [message, setMessage] = useState(null);
  const [actionError, setActionError] = useState(null);

  const show = (mode, user) => {
    setMessage(null);
    setActionError(null);
    setOpen({ mode, user });
  };
  const done = (text) => {
    setOpen(null);
    setMessage(text);
    setActionError(null);
    reload();
  };
  const close = () => setOpen(null);

  return (
    <Screen
      title={t('role.admin')}
      loading={loading}
      onRefresh={reload}
      footer={open ? undefined : (
        <Button icon="account-plus-outline" title={t('admin.add')} onPress={() => show('add')} />
      )}
    >
      <ErrorText code={actionError ?? error} />
      {message ? <Muted>{message}</Muted> : null}

      {data && open?.mode === 'password' && <PasswordForm user={open.user} onDone={done} onCancel={close} />}
      {data && open && open.mode !== 'password' && (
        <UserForm user={open.user} users={data.users} departments={data.departments} onDone={done} onCancel={close} />
      )}
      {data && !open && data.users.map((user) => (
        <UserCard
          key={user.id}
          user={user}
          users={data.users}
          departments={data.departments}
          self={String(user.id) === String(me.id)}
          onEdit={() => show('edit', user)}
          onPassword={() => show('password', user)}
          onDone={done}
          onError={setActionError}
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { color: colors.text, fontFamily: fonts.medium, fontSize: 12, lineHeight: 18 },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipOn: { backgroundColor: colors.primary },
  chipText: { color: colors.primary, fontFamily: fonts.medium, fontSize: 13 },
  chipTextOn: { color: '#FFFFFF' },
  state: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stateText: { color: colors.primary, fontFamily: fonts.medium, fontSize: 12 },
});
