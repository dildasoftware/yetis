import type { RouteObject } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { SchoolGate } from './components/SchoolGate';
import Login from './pages/Login';
import Invitations from './pages/Invitations';
import Dashboard from './pages/Dashboard';
import Eval from './pages/Eval';
import Journey from './pages/Journey';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import PackageReview from './pages/PackageReview';
import ParentMessage from './pages/ParentMessage';
import PrintA4 from './pages/PrintA4';
import StudentLab from './pages/StudentLab';
import StudentLessons from './pages/StudentLessons';
import StudentPackage from './pages/StudentPackage';
import StudentPackages from './pages/StudentPackages';
import TeacherToday from './pages/TeacherToday';
import Warmup from './pages/Warmup';

// Rotalar: docs/PROJE.md bölüm 12. /parent, rol geçişindeki "Veli" için (tasarım kararı 3).
export const routes: RouteObject[] = [
  { path: '/', element: <Login /> },
  { path: '/kayit', element: <Login /> },
  { path: '/giris/:kind', element: <Login /> },
  { path: '/tanitim', element: <Home /> },
  {
    element: <SchoolGate />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/teacher', element: <TeacherToday /> },
          { path: '/teacher/davetler', element: <Invitations /> },
          { path: '/teacher/package/:id', element: <PackageReview /> },
          { path: '/teacher/dashboard', element: <Dashboard /> },
          { path: '/teacher/warmup/:class/:subject', element: <Warmup /> },
          { path: '/student/:id', element: <StudentPackages /> },
          { path: '/student/:id/lessons', element: <StudentLessons /> },
          { path: '/student/:id/lab', element: <StudentLab /> },
          { path: '/lab', element: <StudentLab /> },
          { path: '/student/:id/package/:pid', element: <StudentPackage /> },
          { path: '/student/:id/journey', element: <Journey /> },
          { path: '/oyun', element: <Journey /> },
          { path: '/parent', element: <ParentMessage /> },
          { path: '/eval', element: <Eval /> },
          { path: '*', element: <NotFound /> },
        ],
      },
      { path: '/print/:pid', element: <PrintA4 /> },
    ],
  },
];
