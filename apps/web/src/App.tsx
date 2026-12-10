import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import CoursePage from "./pages/CoursePage";
import InstructorDashboard from "./pages/InstructorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCompaniesPage from "./pages/AdminCompaniesPage";
import AdminFormsPage from "./pages/AdminFormsPage";
import AdminFormEditorPage from "./pages/AdminFormEditorPage";
import AdminFormSubmissionsPage from "./pages/AdminFormSubmissionsPage";
import PublicFormPage from "./pages/PublicFormPage";
import ExplorePage from "./pages/ExplorePage";
import CertificatesPage from "./pages/CertificatesPage";
import StudentResumePage from "./pages/StudentResumePage";
import CompanyActivationPage from "./pages/CompanyActivationPage";
import CompanyPortalPage from "./pages/CompanyPortalPage";
import InstructorSyllabus from "./pages/InstructorSyllabus";
import InstructorCourseProgress from "./pages/InstructorCourseProgress";
import InstructorSubmissions from "./pages/InstructorSubmissions";
import MyCoursesPage from "./pages/MyCoursesPage";
import ResourcesPage from "./pages/ResourcesPage";
import TermosPage from "./pages/TermosPage";
import PrivacidadePage from "./pages/PrivacidadePage";
import InstructorMeetings from "./pages/InstructorMeetings";
import MeetingProjection from "./pages/MeetingProjection";
import MeetingScanner from "./pages/MeetingScanner";
import NotFoundPage from "./pages/NotFoundPage";
import { AppLayout } from "./layouts/AppLayout";
import { Toaster } from "sileo";
import UpdateNotifier from "./components/UpdateNotifier";
import { ThemeProvider } from "./contexts/ThemeContext";
import { MeetingProvider } from "./contexts/MeetingContext";
import MeetingRoomPage from "./pages/MeetingRoomPage";
import logo from "./assets/logo.png";

// Clean Minimal Home Page
function Home() {
    return <LandingPage />;
}

function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
    }, [pathname]);

    return null;
}

// Fallback for external redirected routes caught by stale service worker
function RepositorioRedirect() {
    useEffect(() => {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then((registrations) => {
                const unregisterPromises = registrations.map((r) => r.unregister());
                Promise.all(unregisterPromises).finally(() => {
                    window.location.reload();
                });
            }).catch(() => {
                window.location.reload();
            });
        } else {
            window.location.reload();
        }
    }, []);

    return (
        <div className="flex h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
            <div className="flex flex-col items-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
                <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Redirecionando para o repositório...</p>
            </div>
        </div>
    );
}

function AppContent() {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <BrowserRouter>
            <ScrollToTop />
            <Toaster
                theme="light"
                position={isMobile ? "top-center" : "bottom-right"}
                offset={isMobile ? { top: 75 } : { bottom: 32, right: 24 }}
                options={{ duration: 4000, roundness: 16 }}
            />
            <UpdateNotifier />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/termos" element={<TermosPage />} />
                <Route path="/privacidade" element={<PrivacidadePage />} />
                <Route path="/inscricao/:slug" element={<PublicFormPage />} />
                <Route path="/empresa/ativar" element={<CompanyActivationPage />} />
                <Route path="/empresa" element={<CompanyPortalPage />} />
                <Route path="/reuniao/:cdSala" element={<MeetingRoomPage />} />
                <Route path="/instructor/meeting/:id/project" element={<MeetingProjection />} />

                {/* Persistent Layout for Authenticated Routes */}
                <Route element={<AppLayout />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/scan" element={<MeetingScanner />} />
                    <Route path="/course/:id" element={<CoursePage />} />
                    <Route path="/instructor" element={<InstructorDashboard />} />
                    <Route path="/instructor/course/:id/syllabus" element={<InstructorSyllabus />} />
                    <Route path="/instructor/course/:id/progress" element={<InstructorCourseProgress />} />
                    <Route path="/instructor/submissions" element={<InstructorSubmissions />} />
                    <Route path="/instructor/turma/:id/meetings" element={<InstructorMeetings />} />
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="/admin/empresas" element={<AdminCompaniesPage />} />
                    <Route path="/admin/formularios" element={<AdminFormsPage />} />
                    <Route path="/admin/formularios/novo" element={<AdminFormEditorPage />} />
                    <Route path="/admin/formularios/:id/editar" element={<AdminFormEditorPage />} />
                    <Route path="/admin/formularios/:id/respostas" element={<AdminFormSubmissionsPage />} />
                    <Route path="/my-courses" element={<MyCoursesPage />} />
                    <Route path="/explore" element={<ExplorePage />} />
                    <Route path="/certificates" element={<CertificatesPage />} />
                    <Route path="/resources" element={<ResourcesPage />} />
                    <Route path="/curriculo" element={<StudentResumePage />} />
                </Route>

                {/* Repositório fallback for stale service workers */}
                <Route path="/repositorio/*" element={<RepositorioRedirect />} />

                {/* Catch-all fallback */}
                <Route path="*" element={<NotFoundPage />} />
            </Routes>
        </BrowserRouter>
    );
}

function App() {
    return (
        <ThemeProvider>
            <MeetingProvider>
                <AppContent />
            </MeetingProvider>
        </ThemeProvider>
    );
}

export default App;
