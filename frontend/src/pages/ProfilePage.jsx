import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDashboard } from '../features/dashboard/useDashboard.js';
import { ProfileContent } from '../features/profile/ProfileContent.jsx';
import { ProfileLoadingState } from '../features/profile/ProfileLoadingState.jsx';
import {
  mapProfileApiError,
  validatePasswordChange,
  validateProfileDetails,
} from '../features/profile/profileValidation.js';
import { useChangePassword, useUpdateProfile } from '../features/profile/useProfile.js';

export function ProfilePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, isLoading: isAuthLoading, isError: isAuthError, refetchAuth, logout } = useAuth();
  const dashboardQuery = useDashboard();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileCurrentPassword, setProfileCurrentPassword] = useState('');
  const [profileErrors, setProfileErrors] = useState({});

  const [passwordValues, setPasswordValues] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [statusBanner, setStatusBanner] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const hydratedUserIdRef = useRef(null);
  const savingProfileRef = useRef(false);
  const savingPasswordRef = useRef(false);

  useEffect(() => {
    if (user?.id && hydratedUserIdRef.current !== user.id) {
      hydratedUserIdRef.current = user.id;
      setName(user.name || '');
      setEmail(user.email || '');
      setProfileCurrentPassword('');
      setProfileErrors({});
    }
  }, [user]);

  if (isAuthLoading && !user) {
    return <ProfileLoadingState />;
  }

  if (isAuthError || !user) {
    return (
      <div className="bg-secondary-bg flex-1 py-section-lg">
        <div className="max-w-5xl mx-auto px-gutter-md lg:px-page-margin">
          <ErrorState
            title="UNABLE TO LOAD PROFILE"
            message="We could not retrieve your account information right now. Please try again."
            onRetry={() => refetchAuth()}
          />
        </div>
      </div>
    );
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    if (savingProfileRef.current || updateProfileMutation.isPending) return;

    const nextErrors = validateProfileDetails({
      name,
      email,
      currentEmail: user.email,
      currentPassword: profileCurrentPassword,
    });
    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      setStatusBanner({
        message: Object.values(nextErrors)[0],
        isError: true,
      });
      return;
    }

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const currentNormalizedEmail = (user.email || '').trim().toLowerCase();

    const payload = {};
    if (trimmedName !== (user.name || '').trim()) payload.name = trimmedName;
    if (normalizedEmail !== currentNormalizedEmail) {
      payload.email = normalizedEmail;
      payload.currentPassword = profileCurrentPassword;
    }

    if (Object.keys(payload).length === 0) {
      setStatusBanner({ message: 'No profile changes to save.', isError: false });
      return;
    }

    savingProfileRef.current = true;
    setProfileErrors({});
    setStatusBanner(null);

    try {
      const updatedUser = await updateProfileMutation.mutateAsync(payload);
      if (updatedUser) {
        setName(updatedUser.name || trimmedName);
        setEmail(updatedUser.email || normalizedEmail);
      }
      setProfileCurrentPassword('');
      const msg = payload.email
        ? 'Profile and email updated. Other active sessions have been revoked.'
        : 'Profile details saved to your archive.';
      setStatusBanner({ message: msg, isError: false });
      showToast({ message: msg });
    } catch (err) {
      const mapped = mapProfileApiError(err, 'Unable to update profile.');
      setProfileErrors(mapped.fieldErrors);
      setStatusBanner({ message: mapped.message, isError: true });
    } finally {
      savingProfileRef.current = false;
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    if (savingPasswordRef.current || changePasswordMutation.isPending) return;

    const nextErrors = validatePasswordChange(passwordValues);
    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      setStatusBanner({
        message: Object.values(nextErrors)[0],
        isError: true,
      });
      return;
    }

    savingPasswordRef.current = true;
    setPasswordErrors({});
    setStatusBanner(null);

    try {
      const result = await changePasswordMutation.mutateAsync(passwordValues);
      setPasswordValues({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      const msg =
        result?.message || 'Password updated. Other active sessions have been revoked.';
      setStatusBanner({ message: msg, isError: false });
      showToast({ message: msg });
    } catch (err) {
      const mapped = mapProfileApiError(err, 'Unable to update password.');
      setPasswordErrors(mapped.fieldErrors);
      setStatusBanner({ message: mapped.message, isError: true });
    } finally {
      savingPasswordRef.current = false;
    }
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setIsLoggingOut(false);
    }
  }

  return (
    <ProfileContent
      user={user}
      stats={dashboardQuery.data?.stats ?? null}
      isStatsLoading={dashboardQuery.isLoading}
      statusBanner={statusBanner}
      onDismissStatus={() => setStatusBanner(null)}
      isLoggingOut={isLoggingOut}
      onLogout={handleLogout}
      profileForm={{
        name,
        email,
        currentPassword: profileCurrentPassword,
        errors: profileErrors,
        isSaving: updateProfileMutation.isPending,
        onNameChange: (val) => {
          setName(val);
          setProfileErrors((prev) => ({ ...prev, name: undefined }));
        },
        onEmailChange: (val) => {
          setEmail(val);
          setProfileErrors((prev) => ({ ...prev, email: undefined, currentPassword: undefined }));
        },
        onCurrentPasswordChange: (val) => {
          setProfileCurrentPassword(val);
          setProfileErrors((prev) => ({ ...prev, currentPassword: undefined }));
        },
        onSubmit: handleProfileSubmit,
      }}
      passwordForm={{
        ...passwordValues,
        errors: passwordErrors,
        isSaving: changePasswordMutation.isPending,
        onFieldChange: (field, val) => {
          setPasswordValues((prev) => ({ ...prev, [field]: val }));
          setPasswordErrors((prev) => ({ ...prev, [field]: undefined }));
        },
        onSubmit: handlePasswordSubmit,
      }}
    />
  );
}
