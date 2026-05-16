import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircleIcon, XCircleIcon, ClockIcon } from '@heroicons/react/24/solid';
import { toast } from 'react-toastify';

const ProcessingStatus = () => {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [stopping, setStopping] = useState(false);

    useEffect(() => {
        let interval;

        const fetchStatus = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/history/${id}`);
                setData(res.data);

                // Stop polling if all records are processed or campaign is stopped
                const isComplete = res.data.records.every(r => r.status !== 'pending') || res.data.history.status === 'stopped';
                if (isComplete) {
                    clearInterval(interval);
                    if (res.data.history.status === 'stopped') {
                        // Optional: show a message if stopped state is first detected
                    }
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchStatus();
        interval = setInterval(fetchStatus, 3000); // Poll every 3 seconds

        return () => clearInterval(interval);
    }, [id]);

    const handleStop = async () => {
        if (!window.confirm("Are you sure you want to stop sending messages?")) return;
        setStopping(true);
        try {
            await axios.post(`http://localhost:5000/api/messages/stop/${id}`);
            toast.success("Stop requested. Finishing current message...");
        } catch (err) {
            console.error(err);
            toast.error("Failed to stop campaign");
            setStopping(false);
        }
    };

    if (loading) return <div className="text-center py-10">Loading status...</div>;
    if (!data) return <div className="text-center py-10">History not found</div>;

    const { history, records } = data;
    const processedCount = records.filter(r => r.status !== 'pending').length;
    const successCount = records.filter(r => r.status === 'sent').length;
    const failCount = records.filter(r => r.status === 'failed').length;
    const percentage = Math.round((processedCount / history.total_students) * 100) || 0;

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-2xl font-bold mb-2">Processing Status</h1>
                    <p className="text-slate-500">Live updates on SMS delivery progress for {history.class_name}</p>
                </div>
                {history.status !== 'stopped' && percentage < 100 && (
                    <button 
                        onClick={handleStop}
                        disabled={stopping}
                        className="bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-2 px-4 border border-red-200 rounded shadow-sm disabled:opacity-50"
                    >
                        {stopping ? 'Stopping...' : 'Stop Campaign'}
                    </button>
                )}
                {history.status === 'stopped' && (
                    <span className="bg-amber-100 text-amber-800 text-sm font-semibold px-3 py-1 rounded border border-amber-200">
                        Stopped
                    </span>
                )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                <div className="flex justify-between items-end mb-2">
                    <span className="text-sm font-semibold text-slate-700">Completion</span>
                    <span className="text-lg font-bold text-blue-600">{percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
                    <div
                        className="bg-blue-500 h-4 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                    ></div>
                </div>

                <div className="grid grid-cols-3 gap-6 mt-8">
                    <div className="bg-slate-50 p-6 rounded-lg border text-center">
                        <div className="text-3xl font-bold text-slate-900">{history.total_students}</div>
                        <div className="text-sm font-medium text-slate-500 mt-1">Total Records</div>
                    </div>
                    <div className="bg-teal-50 border-teal-100 p-6 rounded-lg border text-center">
                        <div className="text-3xl font-bold text-teal-600">{successCount}</div>
                        <div className="text-sm font-medium text-teal-700 mt-1">Sent</div>
                    </div>
                    <div className="bg-red-50 border-red-100 p-6 rounded-lg border text-center">
                        <div className="text-3xl font-bold text-red-600">{failCount}</div>
                        <div className="text-sm font-medium text-red-700 mt-1">Failed</div>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b bg-slate-50 flex justify-between items-center">
                    <h3 className="font-semibold text-slate-800">Live Student Feed</h3>
                    {(percentage === 100 || history.status === 'stopped') && (
                        <Link to={`/history/${id}`} className="text-sm font-medium text-blue-600 hover:text-blue-800">
                            View Full Details &rarr;
                        </Link>
                    )}
                </div>
                <ul className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                    {records.map(record => (
                        <li key={record._id} className="p-4 flex items-center justify-between">
                            <div>
                                <p className="font-medium text-sm text-slate-800">{record.name} <span className="text-slate-400 font-normal">({record.register_no})</span></p>
                                <p className="text-xs text-slate-500 mt-1">{record.parent_phone}</p>
                            </div>
                            <div>
                                {record.status === 'pending' && <ClockIcon className="w-6 h-6 text-amber-500" />}
                                {record.status === 'sent' && <CheckCircleIcon className="w-6 h-6 text-teal-500" />}
                                {record.status === 'failed' && <XCircleIcon className="w-6 h-6 text-red-500" />}
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

        </div>
    );
};

export default ProcessingStatus;
