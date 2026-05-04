import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PeladaRoute } from "@/components/PeladaRoute";
import Auth from "./pages/Auth";
import Home from "./pages/Home";
import CeoDashboard from "./pages/CeoDashboard";
import PeladaDetail from "./pages/PeladaDetail";
import AdminTime from "./pages/AdminTime";
import PartidaDetail from "./pages/PartidaDetail";
import JogadorPanel from "./pages/JogadorPanel";
import Rankings from "./pages/Rankings";
import ConviteAceitar from "./pages/ConviteAceitar";
import NotFound from "./pages/NotFound";
import Dashboard from "./pages/Dashboard";
import MatchHistory from "./pages/MatchHistory";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Auth />} />
            <Route path="/auth" element={<Navigate to="/login" replace />} />
            <Route path="/convite/:token" element={<ConviteAceitar />} />
            <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/match-history" element={<ProtectedRoute><MatchHistory /></ProtectedRoute>} />
            <Route path="/ceo" element={<ProtectedRoute role="ceo"><CeoDashboard /></ProtectedRoute>} />
            <Route
              path="/ceo/peladas/:id"
              element={(
                <ProtectedRoute>
                  <PeladaRoute>
                    <PeladaDetail />
                  </PeladaRoute>
                </ProtectedRoute>
              )}
            />
            <Route path="/admin" element={<ProtectedRoute role="admin_time"><AdminTime /></ProtectedRoute>} />
            <Route path="/partida/:id" element={<ProtectedRoute><PartidaDetail /></ProtectedRoute>} />
            <Route path="/jogador" element={<ProtectedRoute role="jogador"><JogadorPanel /></ProtectedRoute>} />
            <Route path="/pelada/:id/rankings" element={<ProtectedRoute><Rankings /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
