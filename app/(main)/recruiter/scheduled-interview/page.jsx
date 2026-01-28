"use client";
import { useUser } from "@/app/provider";
import { Button } from "@/components/ui/button";
import { supabase } from "@/services/supabaseClient";
import { Video } from "lucide-react";
import React, { useEffect, useState } from "react";
import InterviewCard from "../dashboard/_components/interviewcard";
import { useRouter } from "next/navigation";

function ScheduledInterview() {
  const { user } = useUser();
  const [interviewList, setInterviewList] = useState();

  useEffect(() => {
    user && GetInterviewList();
  }, [user]);
  const GetInterviewList = async () => {
    try {
      // 1. Fetch Interviews
      const { data: interviews, error: interviewError } = await supabase
        .from("Interviews")
        .select("jobPosition, duration, interview_id, created_at")
        .eq("user_id", user?.id)
        .order("id", { ascending: false });

      if (interviewError) {
        console.error("Error fetching interviews:", interviewError);
        return;
      }

      console.log("Interviews:", interviews);

      // 2. Fetch Interview Results for these interviews
      const interviewIds = interviews.map((item) => item.interview_id);

      const { data: results, error: resultsError } = await supabase
        .from("interview_results")
        .select("interview_id, email, conversation_transcript, completed_at")
        .in("interview_id", interviewIds);

      if (resultsError) {
        console.error("Error fetching results:", resultsError);
      }

      console.log("Results:", results);

      // 3. Merge data
      const mergedList = interviews.map((interview) => {
        const interviewResults = results?.filter(
          (result) => result.interview_id === interview.interview_id
        ) || [];
        return {
          ...interview,
          interview_results: interviewResults,
        };
      });

      setInterviewList(mergedList);
    } catch (error) {
      console.error("Unexpected error:", error);
    }
  };

  return (
    <div className="mt-5" >
      <h2 className="font-bold text-2xl mb-4" >Interview List with feedback</h2>
      {interviewList?.length === 0 ? (
        <div className="p-5 flex flex-col items-center gap-3 text-center text-gray-500 bg-white border rounded-xl shadow-sm">
          <Video className="text-primary h-10 w-10" />
          <h2 className="text-base">You don't have any interview created</h2>
          <Button
            className="cursor-pointer"
            onClick={() => router.push("/recruiter/dashboard/create-interview")}
          >
            + Create New Interview
          </Button>
        </div>
      ) : (
        interviewList && (
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-5">
            {interviewList?.map((interview, index) => (
              <InterviewCard interview={interview} key={index} viewDetail={true} />
            ))}
          </div>
        )
      )}
    </div>
  )
}

export default ScheduledInterview;
