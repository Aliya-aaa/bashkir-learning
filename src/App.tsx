import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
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
import { DictionaryPage } from './pages/DictionaryPage';
import { WordDetailPage } from './pages/WordDetailPage';
import { StatisticsPage } from './pages/StatisticsPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingState lines={4} />}>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="lessons" element={<LessonsPage />} />
            <Route path="lessons/:lessonId" element={<LessonPage />} />
            <Route path="games" element={<GamesPage />} />
            <Route path="games/wordle/:levelId" element={<WordlePage />} />
            <Route path="games/word-search/:levelId" element={<WordSearchPage />} />
            <Route path="stories" element={<StoriesPage />} />
            <Route path="stories/:storyId" element={<StoryPage />} />
            <Route path="dictionary" element={<DictionaryPage />} />
            <Route path="dictionary/:wordId" element={<WordDetailPage />} />
            <Route path="leaderboard" element={<LeaderboardPage />} />
            <Route path="statistics" element={<StatisticsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="auth" element={<AuthPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;