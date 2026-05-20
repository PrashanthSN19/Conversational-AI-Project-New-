"use client"
import { Link2, File as FileIcon } from 'lucide-react'
import React, { useState } from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

function CreateOptions() {
  const [interviewUrl, setInterviewUrl] = useState('');

  const handleOpenInterview = () => {
    const trimmed = interviewUrl.trim();

    if (!trimmed) {
      toast.error('Please paste an interview link first.');
      return;
    }

    // Basic URL validation
    try {
      const url = new URL(trimmed);
      window.open(trimmed, '_blank', 'noopener,noreferrer');
      toast.success('Opening interview in a new tab...');
    } catch {
      toast.error('Invalid URL. Please paste a valid interview link.');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleOpenInterview();
  };

  return (
    <div className='flex justify-center'>

      {/* Paste Interview Link Card */}
      <div className='bg-white border border-gray-200 rounded-lg p-5 shadow-sm flex flex-col h-full max-w-2xl w-full'>
        <Link2 className='p-2 text-blue-600 bg-blue-50 rounded-lg h-12 w-12' />
        <h2 className="mt-3 font-semibold">Paste Your Interview Link Here</h2>
        <p className='text-gray-500 text-sm mb-4'>
          Got an interview link from your recruiter? Paste it below and click Open Interview.
        </p>

        <Input
          value={interviewUrl}
          onChange={(e) => setInterviewUrl(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="https://your-interview-link.com/interview/..."
          className="mb-3"
        />

        <div className="mt-auto">
          <Button
            onClick={handleOpenInterview}
            className="w-full cursor-pointer bg-blue-600 hover:bg-blue-700"
          >
            Open Interview
          </Button>
        </div>
      </div>

    </div>
  )
}

export default CreateOptions