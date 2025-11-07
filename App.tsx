
import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import AdminPage from './pages/AdminPage';
import Header from './components/Header';
import { supabase } from './services/supabase';
import type { ClubInfo } from './types';
import Spinner from './components/Spinner';

const AppContent: React.FC = () => {
    const { session, profile, loading } = useAuth();
    const [page, setPage] = useState<'home' | 'login' | 'admin'>('home');
    const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null);

    useEffect(() => {
        const fetchClubInfo = async () => {
            const { data, error } = await supabase.from('clubs').select('*').limit(1).single();
            if (data) {
                setClubInfo(data);
            }
        };
        fetchClubInfo();
        
        const channel = supabase.channel('realtime:public:clubs')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'clubs' }, (payload) => {
              fetchClubInfo();
          }).subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);


    useEffect(() => {
        if (loading) return; // Don't run navigation logic while auth is resolving

        if (session && profile?.role === 'admin') {
            if (page !== 'admin') setPage('admin');
        } else if (session) {
            // After login, if the user is on the login page, redirect them home.
            if (page === 'login') setPage('home');
        } else {
            // If the user is logged out and on a protected page like 'admin', send them home.
            if (page === 'admin') setPage('home');
        }
    }, [session, profile, page, loading]);

    const renderPage = () => {
        switch (page) {
            case 'login':
                return <LoginPage setPage={setPage} />;
            case 'admin':
                return <AdminPage />;
            case 'home':
            default:
                return <HomePage />;
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-primary flex justify-center items-center">
                <Spinner />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-primary flex flex-col">
            <Header clubName={clubInfo?.name || "Badminton Club"} setPage={setPage} />
            <main className="flex-grow container mx-auto px-4 py-8">
                {renderPage()}
            </main>
            <footer className="bg-secondary text-center p-4 text-medium">
                <p>&copy; {new Date().getFullYear()} {clubInfo?.name || "Badminton Club"}. All rights reserved.</p>
            </footer>
        </div>
    );
};

const App: React.FC = () => (
    <AuthProvider>
        <AppContent />
    </AuthProvider>
);

export default App;
