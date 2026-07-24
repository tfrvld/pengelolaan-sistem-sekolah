import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginScreen from "./components/LoginScreen";
import GantiPasswordWajib from "./components/GantiPasswordWajib";
import Layout from "./components/Layout";

function AppShell() {
  const { curUser, initializing } = useAuth();

  if (initializing) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f172a",
        }}
      >
        <div className="spinner-border text-light" role="status"></div>
      </div>
    );
  }

  if (!curUser) return <LoginScreen />;
  if (curUser.wajibGantiPassword) return <GantiPasswordWajib />;
  return <Layout />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
