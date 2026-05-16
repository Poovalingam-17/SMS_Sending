import React, { useState, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { toast } from 'react-toastify';
import { DocumentArrowUpIcon, DocumentIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';

const NewMessage = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);

    const [formData, setFormData] = useState({
        department: '',
        class_name: '',
        year: '',
        section: '',
        advisor_name: '',
        test_name: '',
        sender_number: ''
    });

    const onDrop = useCallback(acceptedFiles => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
            'application/vnd.ms-excel': ['.xls']
        },
        maxFiles: 1
    });

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file) return toast.error("Please upload an Excel file.");

        const data = new FormData();
        Object.keys(formData).forEach(key => data.append(key, formData[key]));
        data.append('file', file);

        setLoading(true);
        try {
            const res = await axios.post('http://localhost:5000/api/messages/send', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            toast.success("Excel processing started!");
            navigate(`/status/${res.data.history_id}`);
        } catch (err) {
            toast.error(err.response?.data?.msg || "Failed to start processing");
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
            <div className="mb-8">
                <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">New Campaign</h1>
                <p className="text-slate-500 mt-2 text-lg">Upload your student result Excel sheet to notify parents instantly.</p>
            </div>

            <div className="glass-panel overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600/10 to-teal-500/10 px-8 py-5 border-b border-slate-200/50">
                    <h2 className="text-xl font-bold text-slate-700">Campaign Details</h2>
                </div>
                <form onSubmit={handleSubmit} className="p-8 space-y-8">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                        <div className="group">
                            <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1 group-focus-within:text-blue-600 transition-colors">Department</label>
                            <input type="text" name="department" placeholder="e.g. Computer Science" required className="input-premium" onChange={handleChange} />
                        </div>
                        <div className="group">
                            <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1 group-focus-within:text-blue-600 transition-colors">Class Name</label>
                            <input type="text" name="class_name" placeholder="e.g. B.Tech" required className="input-premium" onChange={handleChange} />
                        </div>
                        <div className="group">
                            <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1 group-focus-within:text-blue-600 transition-colors">Year</label>
                            <input type="number" name="year" placeholder="e.g. 2026" required className="input-premium" onChange={handleChange} />
                        </div>
                        <div className="group">
                            <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1 group-focus-within:text-blue-600 transition-colors">Section</label>
                            <input type="text" name="section" placeholder="e.g. A" required className="input-premium" onChange={handleChange} />
                        </div>
                        <div className="group">
                            <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1 group-focus-within:text-blue-600 transition-colors">Class Advisor Name</label>
                            <input type="text" name="advisor_name" placeholder="e.g. Prof. Smith" required className="input-premium" onChange={handleChange} />
                        </div>
                        <div className="group">
                            <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1 group-focus-within:text-blue-600 transition-colors">Test/Exam Name</label>
                            <input type="text" name="test_name" placeholder="e.g. Mid Term 1" required className="input-premium" onChange={handleChange} />
                        </div>
                        <div className="group md:col-span-2">
                            <label className="block text-sm font-semibold text-slate-600 mb-1 ml-1 group-focus-within:text-blue-600 transition-colors">Sender Display Number</label>
                            <input type="text" name="sender_number" required placeholder="e.g. +1234567890 (Your phone number)" className="input-premium max-w-md" onChange={handleChange} />
                        </div>
                    </div>

                    <div className="mt-10 pt-6 border-t border-slate-200/50">
                        <label className="block text-sm font-semibold text-slate-700 mb-3 ml-1">Upload Data Sheet (.xlsx, .xls)</label>
                        <div
                            {...getRootProps()}
                            className={clsx(
                                "border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 relative overflow-hidden group",
                                isDragActive ? "border-blue-500 bg-blue-50/50 scale-[1.02]" : "border-slate-300 hover:border-indigo-400 hover:bg-white border-opacity-70",
                                file && "bg-indigo-50/50 border-indigo-400"
                            )}
                        >
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                            <input {...getInputProps()} required={!file} />

                            {file ? (
                                <div className="flex flex-col items-center text-slate-700 relative z-10 animate-fade-in-up">
                                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md mb-4 text-indigo-500/20">
                                        <DocumentIcon className="w-10 h-10 text-indigo-600" />
                                    </div>
                                    <p className="font-bold text-lg text-slate-800">{file.name}</p>
                                    <p className="text-sm font-medium text-slate-500 mt-1">{(file.size / 1024).toFixed(2)} KB • Ready to upload</p>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center text-slate-500 relative z-10">
                                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                                        <DocumentArrowUpIcon className="w-8 h-8 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                                    </div>
                                    <p className="text-lg font-medium"><span className="text-indigo-600 font-bold">Click to browse</span> or drag & drop</p>
                                    <p className="text-sm mt-2 text-slate-400 font-medium bg-slate-50 px-3 py-1 rounded-md">Expected columns: Register Number, Student Name, Parent Phone Number, [Subjects...]</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end pt-8 mt-4 border-t border-slate-200/50">
                        <button
                            type="submit"
                            disabled={loading || !file}
                            className="bg-gradient-to-r from-teal-500 to-indigo-600 text-white px-8 py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 hover:-translate-y-0.5 focus:ring-4 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-50 disabled:shadow-none disabled:transform-none transition-all duration-300 min-w-[200px] flex justify-center items-center"
                        >
                            {loading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                                    </svg>
                                    Processing...
                                </>
                            ) : 'Launch Campaign'}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
};

export default NewMessage;
