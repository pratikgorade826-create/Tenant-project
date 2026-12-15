import Login from './pages/Login';

export default function App() {
  const handleLogin = (formData) => {
    console.log('Login submitted:', formData);
  };

  return (
    <Login
      companyName="Acme Corp"
      primaryColor="#2563eb"
      subtitle="Enterprise Workspace Portal"
      forgotPasswordHref="#forgot-password"
      onSubmit={handleLogin}
    />
  );
}
