import Dashboard from './Dashboard';
import ProfilesProvider from './components/profile/ProfilesProvider';

function App() {
  return (
    <ProfilesProvider>
      <Dashboard />
    </ProfilesProvider>
  );
}

export default App;
