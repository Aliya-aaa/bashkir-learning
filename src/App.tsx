import React, { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingState } from './components/common/AsyncStateView';
import { DashboardPage } from './pages/DashboardPage';
import { LessonsPage } from './pages/LessonsPage';
import { LessonPage } from './pages/LessonPage';
import { GamesPage } from './pages/GamesPage';
import { WordlePage } from './pages/WordlePage';
import { WordSearchPage } from './pages/WordSearchPage';
import { StoriesPage } from './pages/StoriesPage';
import { StoryPage } from './pages/StoryPage';
import { BookPage } from './pages/BookPage';
import { DictionaryPage } from './pages/DictionaryPage';
import { WordDetailPage } from './pages/WordDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));

export function App() {
  return (
    <HashRouter>
      <Suspense fallback={<LoadingState lines={4} />}>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="lessons" element={<LessonsPage />} />
            <Route path="lessons/:lessonId" element={<LessonPage />} />
            <Route path="games" element={<GamesPage />} />
            <Route path="games/wordle" element={<WordlePage />} />
            <Route path="games/wordle/:levelId" element={<WordlePage />} />
            <Route path="games/word-search" element={<WordSearchPage />} />
            <Route path="games/word-search/:levelId" element={<WordSearchPage />} />
            <Route path="stories" element={<StoriesPage />} />
            <Route path="stories/books/:bookId" element={<BookPage />} />
            <Route path="stories/:storyId" element={<StoryPage />} />
            <Route path="dictionary" element={<DictionaryPage />} />
            <Route path="dictionary/:wordId" element={<WordDetailPage />} />
            <Route path="leaderboard" element={<LeaderboardPage />} />
            <Route path="statistics" element={<Navigate to="/profile" replace />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="auth" element={<AuthPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}

export default App;