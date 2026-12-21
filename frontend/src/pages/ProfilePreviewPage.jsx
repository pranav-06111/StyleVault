import { useState } from 'react';
import { useToast } from '../components/ui/Toast.jsx';
import { ProfileContent } from '../features/profile/ProfileContent.jsx';
import {
  PROFILE_PREVIEW_STATS,
  PROFILE_PREVIEW_USER,
} from '../features/profile/profilePreviewFixture.js';
import {
  validatePasswordChange,
  validateProfileDetails,
} from '../features/profile/profileValidation.js';

export function ProfilePreviewPage() {
  const { showToast } = useToast();
  const [previewUser, setPreviewUser] = useState(PROFILE_PREVIEW_USER);
  const [name, setName] = useState(PROFILE_PREVIEW_USER.name);
  const [email, setEmail] = useState(PROFILE_PREVIEW_USER.email);
  const [profileCurrentPassword, setProfileCurrentPassword] = useState('');
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordValues, setPasswordValues] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [statusBanner, setStatusBanner] = useState(null);

  return (
    <ProfileContent
      user={previewUser}
      stats={PROFILE_PREVIEW_STATS}
      memberSinceOverride="NOVEMBER 2026"
      statusBanner={statusBanner}
      onDismissStatus={() => setStatusBanner(null)}
      onLogout={() => {
        showToast({ message: 'Preview mode only — your real session was not ended.' });
      }}
      profileForm={{
        name,
        email,
        currentPassword: profileCurrentPassword,
        errors: profileErrors,
        isSaving: false,
        onNameChange: setName,
        onEmailChange: setEmail,
        onCurrentPasswordChange: setProfileCurrentPassword,
        onSubmit: (event) => {
          event.preventDefault();
          const errs = validateProfileDetails({
            name,
            email,
            currentEmail: previewUser.email,
            currentPassword: profileCurrentPassword || 'preview',
          });
          if (Object.keys(errs).length > 0) {
            setProfileErrors(errs);
            setStatusBanner({ message: Object.values(errs)[0], isError: true });
            return;
          }
          setProfileErrors({});
          setPreviewUser((prev) => ({
            ...prev,
            name: name.trim(),
            email: email.trim().toLowerCase(),
          }));
          setStatusBanner({
            message: 'Preview mode only — profile changes were not persisted.',
            isError: false,
          });
        },
      }}
      passwordForm={{
        ...passwordValues,
        errors: passwordErrors,
        isSaving: false,
        onFieldChange: (field, val) =>
          setPasswordValues((prev) => ({ ...prev, [field]: val })),
        onSubmit: (event) => {
          event.preventDefault();
          const errs = validatePasswordChange(passwordValues);
          if (Object.keys(errs).length > 0) {
            setPasswordErrors(errs);
            setStatusBanner({ message: Object.values(errs)[0], isError: true });
            return;
          }
          setPasswordErrors({});
          setPasswordValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
          setStatusBanner({
            message: 'Preview mode only — password was not changed.',
            isError: false,
          });
        },
      }}
    />
  );
}
