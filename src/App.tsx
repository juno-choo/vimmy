import { Layout } from './components/Layout';
import { ThemeToggle } from './components/ThemeToggle';
import { Onboarding } from './components/Onboarding';
import { useKeyCapture } from './hooks/useKeyCapture';
import './App.css';

function App() {
  useKeyCapture();
  return (
    <>
      <ThemeToggle />
      <Onboarding />
      <Layout />
    </>
  );
}

export default App;
