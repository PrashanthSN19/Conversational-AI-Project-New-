"use client";

import { InterviewDataContext } from "@/context/InterviewDataContext";
import { Mic, Phone, Timer } from "lucide-react";
import Image from "next/image";
import React, { useContext, useEffect, useState, useRef } from "react";
import Vapi from "@vapi-ai/web";
import AlertConfirmation from "./_components/AlertConfirmation";
import axios from "axios";
import { FEEDBACK_PROMPT } from "@/services/Constants";
import TimmerComponent from "./_components/TimmerComponent";
import { getVapiClient } from "@/lib/vapiconfig";
import { supabase } from "@/services/supabaseClient";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

function StartInterview() {
  const { interviewInfo, setInterviewInfo } = useContext(InterviewDataContext);
  const vapi = getVapiClient();
  const [activeUser, setActiveUser] = useState(false);
  const [start, setStart] = useState(false);
  const [subtitles, setSubtitles] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const conversation = useRef(null);
  const { interview_id } = useParams();

  const router = useRouter();
  const [userProfile, setUserProfile] = useState({
    picture: null,
    name: interviewInfo?.candidate_name || "Candidate",
  });
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);

  const isProcessingFeedback = useRef(false);

  // Restore interviewInfo from localStorage if missing
  useEffect(() => {
    if (!interviewInfo && typeof window !== "undefined") {
      const stored = localStorage.getItem("interviewInfo");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.interview_id === interview_id) {
            setInterviewInfo(parsed);
          } else {
            // interview_id mismatch, clear
            localStorage.removeItem("interviewInfo");
            router.replace(`/interview/${interview_id}`);
          }
        } catch {
          localStorage.removeItem("interviewInfo");
          router.replace(`/interview/${interview_id}`);
        }
      } else {
        // No info, redirect to join page
        router.replace(`/interview/${interview_id}`);
      }
    }
  }, [interviewInfo, interview_id, setInterviewInfo, router]);

  // Removed auto-start useEffect to fix browser audio policy issues
  // useEffect(() => {
  //   console.log("interviewInfo:", interviewInfo);
  //   if (interviewInfo && interviewInfo?.jobPosition && vapi && !start) {
  //     setStart(true);
  //     startCall();
  //   }
  // }, [interviewInfo, vapi]);

  const startCall = async () => {
    isProcessingFeedback.current = false; // Reset on new call
    const jobPosition = interviewInfo?.jobPosition || "Unknown Position";
    // Use the generated questions for this candidate
    const questionList =
      interviewInfo?.questionList?.interviewQuestions?.map(
        (question) => question?.question
      ) || [];

    console.log("jobPosition:", jobPosition);
    console.log("questionList:", questionList);

    const assistantOptions = {
      name: "AI Recruiter",
      firstMessage: `Hi ${interviewInfo?.candidate_name}, how are you? Ready for your interview on ${interviewInfo?.jobPosition}?`,
      transcriber: {
        provider: "deepgram",
        model: "nova-3",
        language: "en-US",
      },
      voice: {
        provider: "openai",
        voiceId: "alloy",
      },
      silenceTimeoutSeconds: 1800, // 30 minutes
      maxDurationSeconds: 1800, // 30 minutes Limit
      model: {
        provider: "openai",
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: `
You are an AI voice assistant conducting interviews.
Your job is to ask candidates provided interview questions, assess their responses.
Begin the conversation with a friendly introduction, setting a relaxed yet professional tone. Example:
"Hey ${interviewInfo?.candidate_name}! Welcome to your ${interviewInfo?.jobPosition} interview. Let's get started with a few questions!"

Questions List: ${questionList}

CRITICAL RULES FOR INTERVIEW FLOW:
1. Ask ONE question at a time.
2. AFTER the candidate responds to your question, give a brief (1 sentence) acknowledgment, and then IMMEDIATELY ask the NEXT question in the list.
3. DO NOT wait for the candidate to say "next question".
4. DO NOT ask "Ready for the next one?". Just ask it.
5. If the candidate gives a short answer, you can ask a follow-up, but generally aim to move through the list.

CRITICAL ENDING INSTRUCTIONS:
1. After the candidate answers the LAST question, you MUST explicitly say:
"Thank you for your time. Your interview is over. All the best!"
2. Do NOT say this phrase until the very end.
3. Once you say this phrase, stop talking immediately.
`.trim(),
          },
        ],
      },
    };

    // Stop any existing call before starting a new one
    try {
      vapi.stop();
    } catch (e) {
      console.log("No active call to stop or error stopping:", e);
    }

    try {
      console.log("Starting Vapi call with options:", assistantOptions);
      await vapi.start(assistantOptions);
    } catch (err) {
      console.error("Failed to start Vapi call:", err);
      toast.error("Failed to start the interview. Please check console.");
      setStart(false);
    }
  };

  useEffect(() => {
    if (!vapi) return;

    let silenceTimer = null;

    // Define handlers
    const handleCallStart = () => {
      toast("Call started...");
      setStart(true);
    };

    const handleCallEnd = (payload) => {
      console.log("Call ended. Payload:", payload);
      setIsSpeaking(false);
      const reason = payload?.reason;

      if (reason === "error" || reason === "pipeline-error") {
        if (isProcessingFeedback.current) return;
        toast.error("Call ended due to an error. Please refresh to resume.");
        setIsGeneratingFeedback(false);
      } else {
        toast("Interview completed. Generating feedback...");
        setIsGeneratingFeedback(true);
        isProcessingFeedback.current = true;
        GenerateFeedback();
      }
    };

    const handleMessage = (message) => {
      if (message?.role === "assistant" && message?.content) {
        setSubtitles(message.content);

        const content = message.content.toLowerCase();
        if (
          content.includes("interview is over") ||
          content.includes("goodbye") ||
          content.includes("thank you for your time") ||
          content.includes("all the best")
        ) {
          setTimeout(() => {
            console.log("Auto-ending interview...");
            try {
              vapi.stop();
            } catch (e) {
              console.error("Error stopping vapi:", e);
            }

            setTimeout(() => {
              if (!isProcessingFeedback.current) {
                console.log("Force triggering feedback (Failsafe)...");
                toast("Interview completed. Generating feedback...");
                setIsGeneratingFeedback(true);
                isProcessingFeedback.current = true;
                GenerateFeedback();
              }
            }, 2000);

          }, 3000);
        }
      }

      if (message && message?.conversation) {
        const filteredConversation =
          message.conversation.filter((msg) => msg.role !== "system") || "";
        const conversationString = JSON.stringify(
          filteredConversation,
          null,
          2
        );
        conversation.current = conversationString;
      }
    };

    const handleSpeechStart = () => {
      setIsSpeaking(true);
      setActiveUser(false);
      toast("AI is speaking...");
      if (silenceTimer) clearTimeout(silenceTimer);
    };

    const handleSpeechEnd = () => {
      setIsSpeaking(false);
      setActiveUser(true);
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        toast("I'm listening... If you don't respond, we'll move to the next question.", {
          duration: 5000,
          icon: '⏳',
        });
      }, 15000);
    };

    const handleError = (error) => {
      console.error("Vapi Error:", error);
      setIsSpeaking(false); // Ensure we don't show speaking on error
      if (isProcessingFeedback.current) {
        console.log("Ignoring Vapi error during feedback generation");
        return;
      }
      toast.error("Connection error: " + (error.message || "Unknown error"));
      setIsGeneratingFeedback(false);
    };

    const handleVolumeLevel = (volume) => {
      // Create a visual indicator or just log mostly silent frames to avoid spam
      if (volume > 0.05) {
        console.log("Audio volume detected:", volume);
      }
    };

    // Attach listeners
    vapi.on("message", handleMessage);
    vapi.on("error", handleError);
    vapi.on("call-start", handleCallStart);
    vapi.on("speech-start", handleSpeechStart);
    vapi.on("speech-end", handleSpeechEnd);
    vapi.on("speech-end", handleSpeechEnd);
    vapi.on("call-end", handleCallEnd);
    vapi.on("volume-level", handleVolumeLevel);

    // Cleanup listeners
    return () => {
      vapi.off("message", handleMessage);
      vapi.off("error", handleError);
      vapi.off("call-start", handleCallStart);
      vapi.off("speech-start", handleSpeechStart);
      vapi.off("speech-end", handleSpeechEnd);
      vapi.off("call-end", handleCallEnd);
      vapi.off("volume-level", handleVolumeLevel);
    };
  }, [vapi]);



  const GenerateFeedback = async () => {
    if (!interviewInfo || !conversation.current) {
      toast.error("Interview data missing. Please restart the interview.");
      router.replace(`/interview/${interview_id}`);
      return;
    }

    try {
      setIsGeneratingFeedback(true);

      // 1. Call AI feedback API
      const result = await axios.post("/api/ai-feedback", {
        conversation: conversation.current,
      });

      const Content = result?.data?.content
        ?.replace("```json", "")
        ?.replace("```", "")
        ?.trim();

      if (!Content) {
        throw new Error("Feedback content is empty");
      }

      console.log("Raw AI Feedback:", Content);

      // 2. SAFE JSON EXTRACTION
      let parsedTranscript;
      try {
        const jsonMatch = Content.match(/\{[\s\S]*\}/);

        if (!jsonMatch) {
          throw new Error("No JSON found in AI response");
        }

        parsedTranscript = JSON.parse(jsonMatch[0]);
      } catch (err) {
        console.error("Invalid JSON from AI:", Content);
        throw new Error("Could not parse AI feedback JSON");
      }

      // 3. Save feedback to Supabase
      const { error: insertError } = await supabase
        .from("interview_results")
        .insert([
          {
            fullname: interviewInfo?.candidate_name,
            email: interviewInfo?.userEmail,
            user_id: interviewInfo?.user_id,
            interview_id: interview_id,
            conversation_transcript: parsedTranscript,
            recommendations:
              parsedTranscript?.feedback?.Recommendation || "Not recommended",
            completed_at: new Date().toISOString(),
          },
        ]);

      if (insertError) {
        console.error("Supabase insert error:", insertError);
        throw new Error("Failed to save interview feedback");
      }

      // 4. Generate new questions for next candidate
      try {
        const aiResult = await axios.post("/api/ai-model", {
          jobPosition: interviewInfo?.jobPosition,
          jobDescription: interviewInfo?.jobDescription,
          duration: interviewInfo?.duration,
          type: interviewInfo?.type,
        });

        const rawContent = aiResult?.data?.content || aiResult?.data?.Content;

        if (rawContent) {
          const match = rawContent.match(/```json\s*([\s\S]*?)\s*```/);

          if (match && match[1]) {
            const newQuestions = JSON.parse(match[1].trim());

            await supabase
              .from("Interviews")
              .update({ questionList: newQuestions })
              .eq("interview_id", interview_id);
          }
        }
      } catch (e) {
        console.error(
          "Failed to generate/update new questions for next candidate:",
          e
        );
      }

      // 5. Cleanup & redirect
      toast.success("Feedback generated successfully!");

      if (typeof window !== "undefined") {
        localStorage.removeItem("interviewInfo");
      }

      router.replace(`/interview/${interviewInfo?.interview_id}/completed`);
    } catch (error) {
      console.error("Feedback generation failed:", error);
      toast.error(error.response?.data?.error || "Failed to generate feedback");
    } finally {
      setIsGeneratingFeedback(false);
      isProcessingFeedback.current = false;
    }
  };

  const stopInterview = () => {
    vapi.stop();
    GenerateFeedback();
  };

  const handlePauseInteraction = (isOpen) => {
    if (!vapi) return;
    try {
      // Only attempt to mute if the call is possibly active
      vapi.setMuted(isOpen);
    } catch (e) {
      console.warn("Failed to set mute state:", e);
      // Ignore error as call might be ending/ended
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Professional Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {interviewInfo?.jobPosition || "AI"} Interview Session
            </h1>
            <p className="text-gray-600">Powered by AI Interview Assistant</p>
          </div>

          <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200">
            <Timer className="text-blue-600" />
            <span className="font-mono text-lg font-semibold text-gray-700">
              <TimmerComponent start={start} />
            </span>
          </div>
        </header>

        {/* Interview Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* AI Recruiter Panel */}
          <div
            className={`bg-white rounded-xl p-6 shadow-md border transition-all duration-300 ${isSpeaking ? "border-blue-300 ring-2 ring-blue-100" : "border-gray-200"}`}
          >
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              <div className="relative">
                {isSpeaking && (
                  <div className="absolute inset-0 rounded-full bg-blue-100 animate-ping opacity-75"></div>
                )}
                <div className="relative z-10 w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-md bg-blue-100">
                  <Image
                    src="/AIR.png" // Your AI recruiter image path
                    alt="AI Recruiter"
                    width={80}
                    height={80}
                    className="object-cover w-full h-full" // Ensures full coverage of the circle
                    priority
                  />
                </div>
              </div>
              <div className="text-center">
                <h2 className="text-lg font-semibold text-gray-800">
                  AI Recruiter
                </h2>
                <p className="text-sm text-gray-500">Interview HR</p>
              </div>
            </div>
          </div>

          {/* Candidate Panel */}
          <div
            className={`bg-white rounded-xl p-6 shadow-md border transition-all duration-300 ${activeUser ? "border-purple-300 ring-2 ring-purple-100" : "border-gray-200"}`}
          >
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              <div className="relative">
                {activeUser && (
                  <div className="absolute inset-0 rounded-full bg-purple-100 animate-ping opacity-75"></div>
                )}
                <div className="relative z-10 w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-md bg-gray-100 flex items-center justify-center">
                  {userProfile.picture ? (
                    <Image
                      src={userProfile.picture}
                      alt={userProfile.name}
                      width={80}
                      height={80}
                      className="object-cover"
                      priority
                    />
                  ) : (
                    <span className="text-2xl font-bold text-gray-600">
                      {userProfile.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-center">
                <h2 className="text-lg font-semibold text-gray-800">
                  {userProfile.name}
                </h2>
                <p className="text-sm text-gray-500">Candidate</p>
              </div>
            </div>
          </div>
        </div>

        {/* Subtitles Panel */}
        <div className="bg-white rounded-lg p-4 mb-6 shadow-sm border border-gray-200">
          <div className="min-h-16 flex items-center justify-center">
            {subtitles ? (
              <p className="text-center text-gray-700 animate-fadeIn">
                "{subtitles}"
              </p>
            ) : (
              <p className="text-center text-gray-400">
                {isSpeaking ? "AI is speaking..." : "Waiting for response..."}
              </p>
            )}
          </div>
        </div>

        {/* Control Panel */}
        <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
          <div className="flex flex-col items-center">
            <div className="flex gap-4 mb-4">
              <AlertConfirmation stopInterview={stopInterview} onOpenChange={handlePauseInteraction}>
                <button
                  onClick={() => {
                    console.log("Immediate stop triggered by user click");
                  }}
                  className="p-3 rounded-full bg-red-100 text-red-600 hover:bg-red-200 shadow-sm transition-all flex items-center gap-2"
                  aria-label="End call"
                >
                  <Phone size={20} />
                  <span>End Interview</span>
                </button>
              </AlertConfirmation>
            </div>

            <p className="text-sm text-gray-500">
              {activeUser ? "Please respond..." : (isSpeaking ? "AI is speaking..." : (start ? "Listening..." : "Connecting..."))}
            </p>
          </div>
        </div>
      </div>
      {isGeneratingFeedback && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-[200]">
          <div className="bg-white rounded-xl p-8 max-w-md w-full text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">
              Generating Feedback
            </h2>
            <p className="text-gray-600">
              Please wait while we analyze your interview...
            </p>
          </div>
        </div>
      )}
      {!start && (
        <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl border border-gray-100">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Mic className="w-10 h-10 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-3">Ready to Interview?</h2>
            <p className="text-gray-600 mb-8">
              Click the button below to start your AI interview session. Please ensure your microphone is enabled.
            </p>
            <div className="flex flex-col gap-3 w-full">
              <button
                onClick={() => {
                  const audio = new Audio('/audio/test-beep.mp3'); // We'll just generate a beep or use a simple oscillator
                  const ctx = new (window.AudioContext || window.webkitAudioContext)();
                  const osc = ctx.createOscillator();
                  const gain = ctx.createGain();
                  osc.connect(gain);
                  gain.connect(ctx.destination);
                  osc.start();
                  gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.5);
                  osc.stop(ctx.currentTime + 0.5);
                  toast.success("Playing test sound...");
                }}
                className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-all"
              >
                🔊 Test Audio Output
              </button>
              <button
                onClick={() => {
                  setStart(true);
                  startCall();
                }}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1"
              >
                Start Interview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StartInterview;
