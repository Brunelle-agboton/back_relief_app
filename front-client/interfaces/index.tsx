import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const { authState, isLoading } = useAuth();
  const router = useRouter();

  if (authState.isAuthenticated) {
     router.replace('/(tabs)');
  } else {
    router.replace('/_home');
  }
  return ;
}