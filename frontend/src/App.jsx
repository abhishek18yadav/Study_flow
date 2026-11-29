import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Home from './pages/Home';
import ExistingMaterial from './pages/ExistingMaterial';
import Flashcards from './pages/Flashcards';
import Quiz from './pages/Quiz';
import Result from './pages/Result';

export default function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/materials" element={<ExistingMaterial />} />
          <Route path="/materials/:id/flashcards" element={<Flashcards />} />
          <Route path="/quiz/:quizId" element={<Quiz />} />
          <Route path="/result/:attemptId" element={<Result />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
