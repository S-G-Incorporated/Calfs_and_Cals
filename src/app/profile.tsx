import { useLocalSearchParams } from 'expo-router';

import { ProfileScreen } from '@/components/profile';

/** `open=target` folds the target weight out, for links that lead straight to it. */
export default function Profile() {
  const { open } = useLocalSearchParams<{ open?: string }>();
  return <ProfileScreen openTarget={open === 'target'} />;
}
