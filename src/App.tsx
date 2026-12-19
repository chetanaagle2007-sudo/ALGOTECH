import { Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { publicRoutes } from '@/data/publicRoutes';
import NotFoundPage from '@/pages/NotFoundPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<p className="mx-auto max-w-7xl px-4 py-16" role="status">Loading page…</p>}>
            <Routes>
              {publicRoutes.map(({ path, Page }) => <Route key={path} path={path} element={<Page />} />)}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </MotionConfig>
  );
}
