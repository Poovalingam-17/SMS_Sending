import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format } from 'date-fns';
import { CheckCircleIcon, XCircleIcon, TrashIcon } from '@heroicons/react/24/solid';

const HistoryDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStatus();
    }, [id]);

    const fetchStatus = async () => {
        try {
            const res = await axios.get(`http://localhost:5000/api/history/${id}`);
            setData(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async (type = 'excel') => {
        try {
            const endpoint = type === 'pdf' ? 'download-pdf' : 'download';
            const fileName = type === 'pdf' ? 'Report.pdf' : 'Output.xlsx';
            const res = await axios.get(`http://localhost:5000/api/history/${id}/${endpoint}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
        } catch (err) {
            const endpoint = type === 'pdf' ? 'download-pdf' : 'download';
            window.open(`http://localhost:5000/api/history/${id}/${endpoint}`, '_blank');
        }
    };
    const handleDelete = async () => {
        if (!window.confirm("Are you sure you want to permanently delete this campaign and all associated files?")) return;
        try {
            await axios.delete(`http://localhost:5000/api/history/${id}`);
            navigate('/');
        } catch (err) {
            console.error('Delete failed', err);
            alert("Failed to delete campaign");
        }
    };

    if (loading) return <div className="text-center py-10">Loading details...</div>;
    if (!data) return <div className="text-center py-10">History not found</div>;

    const { history, records } = data;

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 border-b pb-2 mb-2 inline-block">Campaign Details</h1>
                    <p className="text-sm text-slate-500 mt-2">
                        Processed on {format(new Date(history.processed_date), 'MMMM do, yyyy h:mm a')}
                    </p>
                </div>
                <div className="space-x-3">
                    <Link to="/" className="text-slate-500 hover:text-slate-800 font-medium px-4 py-2">&larr; Back</Link>
                    {history.output_file_path && (
                        <button
                            onClick={() => handleDownload('excel')}
                            className="bg-teal-600 text-white px-5 py-2 rounded-lg font-medium shadow-sm hover:bg-teal-700 transition"
                        >
                            Download Excel Form
                        </button>
                    )}
                    {history.pdf_file_path && (
                        <button
                            onClick={() => handleDownload('pdf')}
                            className="bg-rose-600 text-white px-5 py-2 rounded-lg font-medium shadow-sm hover:bg-rose-700 transition ml-2"
                        >
                            Download PDF Report
                        </button>
                    )}
                    <button
                        onClick={handleDelete}
                        className="bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 px-5 py-2 rounded-lg font-medium transition flex items-center gap-2 inline-block"
                        title="Delete Campaign"
                    >
                        <TrashIcon className="w-5 h-5" /> Delete
                    </button>
                </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-white p-6 rounded-xl border shadow-sm">
                <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Dept</p>
                    <p className="font-medium mt-1">{history.department}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Class/Section</p>
                    <p className="font-medium mt-1">{history.class_name} ({history.section}) - Yr {history.year}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Advisor</p>
                    <p className="font-medium mt-1">{history.advisor_name}</p>
                </div>
                <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Total Students</p>
                    <p className="font-medium mt-1">{history.total_students}</p>
                </div>
            </div>

            {/* Records Table */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Student</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Phone</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Screenshot</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {records.map(r => (
                            <tr key={r._id} className="hover:bg-slate-50">
                                <td className="px-6 py-4">
                                    <div className="font-medium text-sm text-slate-900">{r.name}</div>
                                    <div className="text-xs text-slate-500">{r.register_no}</div>
                                </td>
                                <td className="px-6 py-4 text-sm text-slate-500">{r.parent_phone}</td>
                                <td className="px-6 py-4">
                                    {r.status === 'sent' ? (
                                        <span className="inline-flex items-center gap-1 text-teal-600 bg-teal-50 px-2.5 py-1 rounded-full text-xs font-medium">
                                            <CheckCircleIcon className="w-4 h-4" /> Sent
                                        </span>
                                    ) : r.status === 'failed' ? (
                                        <span className="inline-flex items-center gap-1 text-red-600 bg-red-50 px-2.5 py-1 rounded-full text-xs font-medium" title={r.error_message}>
                                            <XCircleIcon className="w-4 h-4" /> Failed
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full text-xs font-medium">
                                            Pending
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    {r.screenshot_path ? (
                                        <a href={`http://localhost:5000${r.screenshot_path}`} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                                            View Image
                                        </a>
                                    ) : (
                                        <span className="text-xs text-slate-400">N/A</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default HistoryDetail;
