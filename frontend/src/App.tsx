import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginScreen from "./components/LoginScreen";
import Layout from "./components/Layout";

function AppShell() {
  const { curUser } = useAuth();
  return curUser ? <Layout /> : <LoginScreen />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
