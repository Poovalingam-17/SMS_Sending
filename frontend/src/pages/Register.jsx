import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';

const Register = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { register } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await register(username, email, password);
            toast.success('Registration successful!');
            navigate('/');
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden">
            {/* Background glowing orbs */}
            <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none"></div>

            <div className="w-full max-w-md glass-panel overflow-hidden animate-fade-in-up">
                <div className="bg-white/40 p-8 text-center border-b border-white/50 backdrop-blur-md">
                    <h1 className="text-3xl font-extrabold text-gradient drop-shadow-sm">
                        Join EduSMS
                    </h1>
                    <p className="mt-2 text-sm font-medium text-slate-600">Create your new account</p>
                </div>
                <form className="p-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="animate-fade-in-up delay-100">
                        <label className="block text-sm font-semibold text-slate-700 ml-1 mb-1">Name</label>
                        <input
                            type="text"
                            required
                            className="input-premium"
                            placeholder="John Doe"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </div>
                    <div className="animate-fade-in-up delay-200">
                        <label className="block text-sm font-semibold text-slate-700 ml-1 mb-1">Email Address</label>
                        <input
                            type="email"
                            required
                            className="input-premium"
                            placeholder="you@school.edu"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <div className="animate-fade-in-up delay-300">
                        <label className="block text-sm font-semibold text-slate-700 ml-1 mb-1">Password</label>
                        <input
                            type="password"
                            required
                            className="input-premium"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                    <div className="animate-fade-in-up delay-300 pt-2">
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary"
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                                    </svg>
                                    Registering...
                                </span>
                            ) : 'Create Account'}
                        </button>
                    </div>
                </form>
                <div className="pb-8 text-center text-sm font-medium text-slate-600 animate-fade-in-up delay-300">
                    Already have an account? <Link to="/login" className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors">Sign in</Link>
                </div>
            </div>
        </div>
    );
};

export default Register;
