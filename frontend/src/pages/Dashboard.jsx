import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { InformationCircleIcon, DocumentArrowDownIcon, TrashIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';

const Dashboard = () => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/history');
            setHistory(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async (id, fileName, type = 'excel') => {
        try {
            const endpoint = type === 'pdf' ? 'download-pdf' : 'download';
            const res = await axios.get(`http://localhost:5000/api/history/${id}/${endpoint}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName || (type === 'pdf' ? 'report.pdf' : 'output.xlsx'));
            document.body.appendChild(link);
            link.click();
        } catch (err) {
            console.error('Download failed', err);
            // Fallback redirect to handle browser default download or view
            const endpoint = type === 'pdf' ? 'download-pdf' : 'download';
            window.open(`http://localhost:5000/api/history/${id}/${endpoint}`, '_blank');
        }
    };
    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to permanently delete this campaign and all associated files?")) return;
        try {
            await axios.delete(`http://localhost:5000/api/history/${id}`);
            setHistory(history.filter(item => item._id !== id));
        } catch (err) {
            console.error('Delete failed', err);
            alert("Failed to delete campaign");
        }
    };

    if (loading) return <div className="text-center py-10">Loading...</div>;

    return (
        <div className="space-y-8 animate-fade-in-up">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Recent Campaigns</h1>
                    <p className="text-slate-500 mt-2 text-lg">View past SMS campaigns and download execution reports.</p>
                </div>
                <Link
                    to="/new-message"
                    className="bg-gradient-to-r from-teal-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:shadow-lg hover:shadow-indigo-500/30 hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2 whitespace-nowrap"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New Campaign
                </Link>
            </div>

            <div className="glass-panel overflow-hidden">
                {history.length === 0 ? (
                    <div className="p-16 text-center">
                        <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                            <DocumentArrowDownIcon className="w-12 h-12 text-slate-400" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-700 mb-2">No campaigns yet</h3>
                        <p className="text-slate-500 max-w-sm mx-auto">Start your first SMS campaign to notify parents about student results.</p>
                        <Link to="/new-message" className="inline-block mt-6 text-indigo-600 font-semibold hover:text-indigo-800 transition-colors">Create Campaign &rarr;</Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200/60">
                            <thead className="bg-slate-50/80 backdrop-blur-sm">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-widest">Date & Time</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-widest">Campaign Details</th>
                                    <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-widest">Students</th>
                                    <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-widest">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white/40">
                                {history.map((item) => (
                                    <tr key={item._id} className="hover:bg-indigo-50/40 transition-colors group">
                                        <td className="px-6 py-5 whitespace-nowrap">
                                            <div className="text-sm font-semibold text-slate-800">
                                                {format(new Date(item.processed_date), 'MMM d, yyyy')}
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1">
                                                {format(new Date(item.processed_date), 'h:mm a')}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="text-sm font-bold text-indigo-900 mb-1">{item.department}</div>
                                            <div className="text-sm text-slate-600 flex items-center gap-2">
                                                <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-medium">{item.class_name}</span>
                                                <span className="text-slate-400">&bull;</span>
                                                <span>Year {item.year}</span>
                                                <span className="text-slate-400">&bull;</span>
                                                <span>Sec {item.section}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 whitespace-nowrap text-center">
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-blue-100 to-indigo-100 text-indigo-800 border border-indigo-200/50 shadow-sm">
                                                {item.total_students} Recipients
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium space-x-4">
                                            <Link to={`/history/${item._id}`} className="text-indigo-600 hover:text-indigo-900 inline-flex items-center gap-1.5 transition-colors font-semibold opacity-80 group-hover:opacity-100">
                                                <InformationCircleIcon className="w-5 h-5" /> Details
                                            </Link>
                                            {item.output_file_path && (
                                                <button
                                                    onClick={() => handleDownload(item._id, `Output_${item.class_name}.xlsx`, 'excel')}
                                                    className="text-teal-600 hover:text-teal-900 inline-flex items-center gap-1.5 transition-colors font-semibold bg-teal-50 hover:bg-teal-100 px-3 py-1.5 rounded-lg opacity-80 group-hover:opacity-100"
                                                    title="Download Excel Report"
                                                >
                                                    <DocumentArrowDownIcon className="w-5 h-5" /> Excel
                                                </button>
                                            )}
                                            {item.pdf_file_path && (
                                                <button
                                                    onClick={() => handleDownload(item._id, `Report_${item.class_name}.pdf`, 'pdf')}
                                                    className="text-rose-600 hover:text-rose-900 inline-flex items-center gap-1.5 transition-colors font-semibold bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg opacity-80 group-hover:opacity-100 ml-2"
                                                    title="Download PDF containing screenshots"
                                                >
                                                    <DocumentArrowDownIcon className="w-5 h-5" /> PDF
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDelete(item._id)}
                                                className="text-red-500 hover:text-red-700 inline-flex items-center gap-1.5 transition-colors font-semibold bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg opacity-80 group-hover:opacity-100"
                                                title="Delete Campaign"
                                            >
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
