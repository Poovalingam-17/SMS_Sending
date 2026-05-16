import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
    HomeIcon,
    PaperAirplaneIcon,
    ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline';
import clsx from 'clsx';

const Layout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { name: 'Dashboard', path: '/', icon: HomeIcon },
        { name: 'Send Messages', path: '/new-message', icon: PaperAirplaneIcon },
    ];

    return (
        <div className="flex h-screen bg-transparent relative overflow-hidden text-slate-800">
            {/* Background glowing orbs for the app */}
            <div className="absolute top-[-20%] right-[-10%] w-[800px] h-[800px] bg-blue-400/10 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-teal-400/10 rounded-full blur-[100px] pointer-events-none"></div>

            {/* Sidebar */}
            <div className="w-64 bg-slate-900/95 backdrop-blur-2xl text-white flex flex-col border-r border-slate-700/50 shadow-2xl relative z-10 transition-all">
                <div className="p-6 border-b border-slate-700/50">
                    <h1 className="text-2xl font-extrabold text-gradient drop-shadow-sm flex items-center gap-2 tracking-tight">
                        EduSMS
                    </h1>
                </div>

                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.name}
                                to={item.path}
                                className={clsx(
                                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium",
                                    isActive ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-indigo-500/30" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                                )}
                            >
                                <Icon className="w-5 h-5 flex-shrink-0" />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-6 border-t border-slate-700/50 bg-slate-900/50">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center text-white font-bold shadow-inner">
                            {user?.username ? user.username.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Session</p>
                            <p className="text-sm font-bold truncate text-slate-200">{user?.username || 'User'}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-2.5 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 rounded-xl transition-all font-medium w-full"
                    >
                        <ArrowRightOnRectangleIcon className="w-5 h-5" />
                        Sign Out
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col relative z-0 h-screen overflow-hidden">
                <header className="h-20 bg-white/40 backdrop-blur-xl border-b border-white/40 flex items-center px-8 shadow-[0_4px_20px_rgb(0,0,0,0.03)] z-10 sticky top-0">
                    <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 tracking-tight">
                        {navItems.find(i => i.path === location.pathname)?.name || 'Campaign Details'}
                    </h2>
                </header>
                <main className="flex-1 overflow-x-hidden p-6 md:p-8 lg:p-10 hide-scrollbar pb-20">
                    <div className="max-w-7xl mx-auto h-full animate-fade-in-up">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;
