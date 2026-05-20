'use client';

import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Progress } from '@/components/ui/progress';
import FormContainer from './_components/FormContainer';
import QuestionList from './_components/QuestionList';
import { toast } from 'sonner';
import InterviewLink from './_components/InterviewLink';
import { useUser } from '@/app/provider';

function CreateInterview() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({});
  const [interviewId, setInterviewId] = useState();
  const { user } = useUser();
  const [loading, setLoading] = useState(false);

  // Check credits and check for CV analysis data
  useEffect(() => {
    if (user && user.credits <= 0) {
      toast.error("You don't have enough credits to create an interview");
      router.push('/recruiter/billing');
    }

    // Check for CV analysis source
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('source') === 'cv') {
        const storedAnalysis = localStorage.getItem('cv_analysis');
        if (storedAnalysis) {
          try {
            const analysis = JSON.parse(storedAnalysis);
            setFormData({
              jobPosition: analysis.jobPosition || '',
              jobDescription: analysis.jobDescription || '',
              duration: '10 Min', // Default duration
              type: ['Technical'], // Default type
              cvQuestions: analysis.interviewQuestions || null
            });
            toast.success("Loaded details from CV analysis");
          } catch (e) {
            console.error("Failed to parse CV analysis", e);
          }
        }
      }
    }
  }, [user, router]);

  const onHandleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const onGoToNext = () => {
    // First check credits
    if (user?.credits <= 0) {
      toast.error("Please purchase credits to create an interview");
      router.push('/recruiter/billing');
      return;
    }

    // Then validate form fields
    let missingField = '';
    if (!formData.jobPosition) missingField = 'Job Position';
    else if (!formData.jobDescription) missingField = 'Job Description';
    else if (!formData.duration) missingField = 'Duration';
    else if (!formData.type) missingField = 'Interview Type';

    if (missingField) {
      toast.error(`${missingField} is required`);
      return;
    }

    setStep(step + 1);
  };

  const onCreateLink = async (interview_id) => {
    setLoading(true);

    // Double-check credits before proceeding
    if (user?.credits <= 0) {
      toast.error("Please purchase credits to create an interview");
      router.push('/recruiter/billing');
      setLoading(false);
      return;
    }

    try {
      setInterviewId(interview_id);
      setStep(step + 1);
    } catch (error) {
      toast.error("Failed to create interview link");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-10 px-10 md:px-24 lg:px-44 xl:px-56">
      <div className="flex gap-5 items-center">
        <ArrowLeft onClick={() => router.back()} className="cursor-pointer" />
        <h2 className="font-bold text-2xl">Create New Interview</h2>
      </div>


      <Progress value={step * 33.33} className="my-5 h-2 w-full" />

      {step === 1 && (
        <FormContainer
          formData={formData}
          onHandleInputChange={onHandleInputChange}
          GoToNext={onGoToNext}
        />
      )}

      {step === 2 && (
        <QuestionList
          formData={formData}
          onCreateLink={onCreateLink}
          loading={loading}
        />
      )}

      {step === 3 && (
        <InterviewLink
          interview_id={interviewId}
          formData={formData}
        />
      )}
    </div>
  );
}

export default CreateInterview;