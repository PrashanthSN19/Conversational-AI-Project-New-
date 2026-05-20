'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Upload, FileText, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useUser } from '@/app/provider';
import axios from 'axios';

function CreateFromCV() {
  const router = useRouter();
  const { user } = useUser();
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (user && user.credits <= 0) {
      toast.error("You don't have enough credits to create an interview");
      router.push('/recruiter/billing');
    }
  }, [user, router]);

  const validateAndSetFile = (selectedFile) => {
    const validTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ];
    const validExtensions = ['.pdf', '.docx', '.doc'];
    const name = selectedFile.name.toLowerCase();

    if (!validTypes.includes(selectedFile.type) && !validExtensions.some(ext => name.endsWith(ext))) {
      toast.error('Please upload a PDF or Word document (.pdf, .docx, .doc)');
      return;
    }
    setFile(selectedFile);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      toast.error('Please select a CV file first.');
      return;
    }

    setAnalyzing(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('/api/recruiter/analyze-cv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const { result } = response.data;

      if (result) {
        toast.success('CV analyzed successfully!');
        localStorage.setItem('cv_analysis', JSON.stringify(result));
        router.push('/recruiter/dashboard/create-interview?source=cv');
      } else {
        throw new Error('Analysis returned no data');
      }
    } catch (error) {
      console.error('CV Analysis Error:', error);
      toast.error(error.response?.data?.error || 'Failed to analyze CV. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mt-10 px-6 md:px-24 lg:px-44">
      <div className="flex gap-5 items-center mb-8">
        <ArrowLeft onClick={() => router.back()} className="cursor-pointer hover:text-blue-600 transition-colors" />
        <div>
          <h2 className="font-bold text-2xl">Create Interview via Resume (CV)</h2>
          <p className="text-gray-500">Fast-track your interview setup by uploading a candidate's CV</p>
        </div>
      </div>

      <div
        className={`bg-white border-2 border-dashed rounded-2xl p-10 text-center transition-colors ${dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-200'}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {!file ? (
          <div className="flex flex-col items-center">
            <div className="bg-blue-50 p-4 rounded-full mb-4">
              <Upload className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Upload Candidate Resume</h3>
            <p className="text-gray-500 mb-6 max-w-sm mx-auto">
              Drop your PDF or Word document here, or click to browse. We'll extract skills and suggest questions.
            </p>
            <Button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Upload className="mr-2 h-4 w-4" /> Browse File
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc"
              className="hidden"
              onChange={handleFileChange}
            />
            <p className="text-xs text-gray-400 mt-4">Supports: PDF, DOCX, DOC</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="bg-green-50 p-4 rounded-full mb-4">
              <FileText className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold mb-1">{file.name}</h3>
            <p className="text-gray-500 mb-6">
              {(file.size / 1024).toFixed(1)} KB · Ready to analyze
            </p>
            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => setFile(null)}
                disabled={analyzing}
              >
                Change File
              </Button>
              <Button
                onClick={handleAnalyze}
                className="bg-blue-600 hover:bg-blue-700 text-white min-w-[140px]"
                disabled={analyzing}
              >
                {analyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  'Start Analysis'
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      {analyzing && (
        <div className="mt-8 p-6 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-4">
          <div className="bg-blue-600 p-2 rounded-lg text-white flex-shrink-0">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div>
            <h4 className="font-semibold text-blue-900">AI is reading the resume...</h4>
            <p className="text-blue-700 text-sm">
              We're extracting skills, experience, and generating tailored interview questions. This usually takes 10-20 seconds.
            </p>
          </div>
        </div>
      )}

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-4 bg-gray-50 rounded-lg">
          <CheckCircle2 className="w-5 h-5 text-blue-600 mb-2" />
          <h4 className="font-medium text-sm">Automatic Parsing</h4>
          <p className="text-xs text-gray-500">No more manual entry of job details</p>
        </div>
        <div className="p-4 bg-gray-50 rounded-lg">
          <CheckCircle2 className="w-5 h-5 text-blue-600 mb-2" />
          <h4 className="font-medium text-sm">Targeted Questions</h4>
          <p className="text-xs text-gray-500">Questions specific to the candidate's actual projects</p>
        </div>
        <div className="p-4 bg-gray-50 rounded-lg">
          <CheckCircle2 className="w-5 h-5 text-blue-600 mb-2" />
          <h4 className="font-medium text-sm">Save Time</h4>
          <p className="text-xs text-gray-500">Create professional interviews in under a minute</p>
        </div>
      </div>
    </div>
  );
}

export default CreateFromCV;
