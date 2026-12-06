import { ToastProvider } from './components/ui/toast';
import { AuthProvider } from './context/AuthContext';
import { AppRouter } from './routes/AppRouter';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
