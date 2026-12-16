
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MarketingLayout from "./components/marketing/MarketingLayout";
import Home from "./pages/marketing/Home";
import HowItWorks from "./pages/marketing/HowItWorks";
import Communities from "./pages/marketing/Communities";
import TrustAndSafety from "./pages/marketing/TrustAndSafety";
import About from "./pages/marketing/About";
import Contact from "./pages/marketing/Contact";
import Privacy from "./pages/marketing/Privacy";
import Terms from "./pages/marketing/Terms";
import NotFound from "./pages/NotFound";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Dashboard from "./pages/Dashboard";
import Tools from "./pages/tools/Tools";
import ToolDetail from "./pages/tools/ToolDetail";
import AddTool from "./pages/tools/AddTool";
import Groups from "./pages/groups/Groups";
import GroupDetail from "./pages/groups/GroupDetail";
import CreateGroup from "./pages/groups/CreateGroup";
import GroupInvitations from "./pages/groups/Invitations";
import JoinGroup from "./pages/groups/JoinGroup";
import Requests from "./pages/requests/Requests";
import Projects from "./pages/projects/Projects";
import ProjectNew from "./pages/projects/ProjectNew";
import ProjectDetail from "./pages/projects/ProjectDetail";
import ProjectEdit from "./pages/projects/ProjectEdit";
import RequestDetail from "./pages/requests/RequestDetail";
import SearchResults from "./pages/SearchResults";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Help from "./pages/Help";
import Install from "./pages/Install";
import { AuthProvider } from "./contexts/AuthContext";
import RequireAuth from "./components/auth/RequireAuth";
import Layout from "./components/layout/Layout";
import EditTool from "./pages/tools/EditTool";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public marketing site */}
            <Route element={<MarketingLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/communities" element={<Communities />} />
              <Route path="/trust-and-safety" element={<TrustAndSafety />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/install" element={<Install />} />
            {/* Public route for joining a group via invitation */}
            <Route path="/invite/:inviteCode" element={<JoinGroup />} />
            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/tools" element={<Tools />} />
                <Route path="/tools/:id" element={<ToolDetail />} />
                <Route path="/tools/:id/edit" element={<EditTool />} />
                <Route path="/tools/add" element={<AddTool />} />
                <Route path="/groups" element={<Groups />} />
                <Route path="/groups/:id" element={<GroupDetail />} />
                <Route path="/groups/create" element={<CreateGroup />} />
                <Route path="/groups/invitations" element={<GroupInvitations />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/new" element={<ProjectNew />} />
                <Route path="/projects/:id" element={<ProjectDetail />} />
                <Route path="/projects/:id/edit" element={<ProjectEdit />} />
                <Route path="/requests" element={<Requests />} />
                <Route path="/requests/:id" element={<RequestDetail />} />
                <Route path="/search" element={<SearchResults />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/help" element={<Help />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
