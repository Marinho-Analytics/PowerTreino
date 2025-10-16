import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import SubscriptionSuccess from "./pages/SubscriptionSuccess";

// Admin pages
import AdminDashboard from "./pages/admin/Dashboard";

// Professor pages
import ProfessorDashboard from "./pages/professor/Dashboard";
import ProfessorStudents from "./pages/professor/Students";
import ProfessorSettings from "./pages/professor/Settings";
import ProfessorStudentProfile from "./pages/StudentProfile";
import Exercises from "./pages/Exercises";
import WorkoutBuilder from "./pages/WorkoutBuilder";
import Progress from "./pages/Progress";
import Feedbacks from "./pages/Feedbacks";

// Student pages
import StudentDashboard from "./pages/student/Dashboard";
import StudentSettings from "./pages/student/Settings";
import StudentWorkouts from "./pages/student/Workouts";
import StudentProgress from "./pages/student/Progress";
import StudentMessages from "./pages/student/Messages";
import StudentProfile from "./pages/student/Profile";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children, requireRole }: { children: React.ReactNode; requireRole?: "admin" | "professor" | "aluno" }) => {
  const { loading, isAuthenticated, profile, user } = useAuth();
  const { role, loading: roleLoading } = useUserRole(user);

  if (loading || roleLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    </div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  // Use role from useUserRole (more reliable for admin check) or fallback to profile
  const userRole = role || profile?.role;

  if (requireRole && userRole !== requireRole) {
    const defaultPath = userRole === "admin" ? "/admin" : userRole === "professor" ? "/professor" : "/aluno";
    return <Navigate to={defaultPath} replace />;
  }

  return <>{children}</>;
};

const AppRoutes = () => {
  const { loading, isAuthenticated, profile, user } = useAuth();
  const { role, loading: roleLoading } = useUserRole(user);

  if (loading || roleLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    </div>;
  }

  // Use role from useUserRole (more reliable for admin check) or fallback to profile
  const userRole = role || profile?.role;

  const getDefaultPath = () => {
    if (userRole === "admin") return "/admin";
    if (userRole === "professor") return "/professor";
    return "/aluno";
  };

  return (
    <Routes>
      <Route path="/" element={isAuthenticated ? (
        <Navigate to={getDefaultPath()} replace />
      ) : <Landing />} />
      <Route path="/auth" element={isAuthenticated ? (
        <Navigate to={getDefaultPath()} replace />
      ) : <Auth />} />
      <Route path="/subscription-success" element={<ProtectedRoute><SubscriptionSuccess /></ProtectedRoute>} />
      
      {/* Admin Routes */}
      <Route path="/admin" element={<ProtectedRoute requireRole="admin"><AdminDashboard /></ProtectedRoute>} />

      {/* Professor Routes */}
      <Route path="/professor" element={<ProtectedRoute requireRole="professor"><ProfessorDashboard /></ProtectedRoute>} />
      <Route path="/professor/alunos" element={<ProtectedRoute requireRole="professor"><ProfessorStudents /></ProtectedRoute>} />
      <Route path="/professor/alunos/:id" element={<ProtectedRoute requireRole="professor"><ProfessorStudentProfile /></ProtectedRoute>} />
      <Route path="/professor/exercicios" element={<ProtectedRoute requireRole="professor"><Exercises /></ProtectedRoute>} />
      <Route path="/professor/treinos" element={<ProtectedRoute requireRole="professor"><WorkoutBuilder /></ProtectedRoute>} />
      <Route path="/professor/progresso" element={<ProtectedRoute requireRole="professor"><Progress /></ProtectedRoute>} />
      <Route path="/professor/feedbacks" element={<ProtectedRoute requireRole="professor"><Feedbacks /></ProtectedRoute>} />
      <Route path="/professor/configuracoes" element={<ProtectedRoute requireRole="professor"><ProfessorSettings /></ProtectedRoute>} />
      
      {/* Student Routes */}
      <Route path="/aluno" element={<ProtectedRoute requireRole="aluno"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/aluno/treinos" element={<ProtectedRoute requireRole="aluno"><StudentWorkouts /></ProtectedRoute>} />
      <Route path="/aluno/progresso" element={<ProtectedRoute requireRole="aluno"><StudentProgress /></ProtectedRoute>} />
      <Route path="/aluno/mensagens" element={<ProtectedRoute requireRole="aluno"><StudentMessages /></ProtectedRoute>} />
      <Route path="/aluno/perfil" element={<ProtectedRoute requireRole="aluno"><StudentProfile /></ProtectedRoute>} />
      <Route path="/aluno/configuracoes" element={<ProtectedRoute requireRole="aluno"><StudentSettings /></ProtectedRoute>} />
      
      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
