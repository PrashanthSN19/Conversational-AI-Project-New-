"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

// ── helpers ──────────────────────────────────────────────────────────────────

const SKILL_LABELS = {
  TechnicalSkills: "Technical Skills",
  Communication: "Communication",
  ProblemSolving: "Problem Solving",
  Behavioral: "Behavioral",
  Experience: "Experience",
  Analysis: "Analysis",
  Thinking: "Thinking",
};

const BAR_COLORS = [
  "#6366f1", // indigo
  "#22d3ee", // cyan
  "#f59e0b", // amber
  "#10b981", // emerald
  "#f43f5e", // rose
  "#a78bfa", // violet
  "#34d399", // green
];

const getScoreColor = (score) => {
  if (score >= 8) return "#10b981"; // green
  if (score >= 5) return "#f59e0b"; // amber
  return "#f43f5e";                  // red
};

const getScoreLabel = (score) => {
  if (score >= 8) return "Excellent";
  if (score >= 6) return "Good";
  if (score >= 4) return "Average";
  return "Needs Work";
};

// Custom tooltip for bar chart
const CustomBarTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    const { name, value } = payload[0];
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-4 py-3 text-sm">
        <p className="font-semibold text-gray-800 mb-1">{name}</p>
        <p className="text-indigo-600 font-bold">{value}/10</p>
        <p className="text-gray-500">{getScoreLabel(value)}</p>
      </div>
    );
  }
  return null;
};



// ── main component ────────────────────────────────────────────────────────────

function CandidateGraphModal({ open, onClose, candidate }) {
  const feedback = candidate?.conversation_transcript?.feedback || {};
  const rating = feedback?.rating || {};

  // Build a normalised array of { skill (display name), score, fullMark }
  const skillData = Object.entries(rating)
    .filter(([, val]) => typeof val === "number")
    .map(([key, value], idx) => ({
      key,
      name: SKILL_LABELS[key] || key.replace(/([A-Z])/g, " $1").trim(),
      value,
      color: BAR_COLORS[idx % BAR_COLORS.length],
    }));



  // Overall score
  const scores = skillData.map((d) => d.value);
  const overall =
    scores.length > 0
      ? +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
      : 0;

  const overallColor = getScoreColor(overall);
  const candidateName = candidate?.fullname || "Candidate";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gray-800">
            📊 Performance Graph
          </DialogTitle>
        </DialogHeader>

        {/* ── Candidate identity + overall ─────────────────────────── */}
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl px-5 py-4 border border-indigo-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-indigo-600 flex items-center justify-center shadow">
              <span className="text-white font-bold text-lg">
                {candidateName[0]?.toUpperCase() ?? "?"}
              </span>
            </div>
            <div>
              <p className="font-semibold text-gray-800">{candidateName}</p>
              <p className="text-xs text-gray-500">{candidate?.email || ""}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500 mb-0.5">Overall Score</p>
            <p
              className="text-3xl font-extrabold"
              style={{ color: overallColor }}
            >
              {overall}
              <span className="text-base font-normal text-gray-400">/10</span>
            </p>
            <p className="text-xs font-medium" style={{ color: overallColor }}>
              {getScoreLabel(overall)}
            </p>
          </div>
        </div>

        {/* ── Skill score cards ─────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-3">
          {skillData.map(({ key, name, value, color }) => (
            <div
              key={key}
              className="rounded-xl border bg-white px-4 py-3 shadow-sm flex flex-col gap-1"
            >
              <p className="text-xs text-gray-500 truncate">{name}</p>
              <p
                className="text-2xl font-bold"
                style={{ color: getScoreColor(value) }}
              >
                {value}
                <span className="text-sm font-normal text-gray-400">/10</span>
              </p>
              {/* mini bar */}
              <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
                <div
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: `${value * 10}%`,
                    backgroundColor: getScoreColor(value),
                  }}
                />
              </div>
              <p className="text-xs" style={{ color: getScoreColor(value) }}>
                {getScoreLabel(value)}
              </p>
            </div>
          ))}
        </div>

        {/* ── Bar Chart ────────────────────────────────────────────── */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            📈 Skills Bar Chart
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={skillData.map((d) => ({ name: d.name, Score: d.value, color: d.color }))}
              margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#6b7280" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                tick={{ fontSize: 11, fill: "#6b7280" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomBarTooltip />} />
              <Bar dataKey="Score" radius={[6, 6, 0, 0]} maxBarSize={50}>
                {skillData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>



        {/* ── Footer note ───────────────────────────────────────────── */}
        <p className="text-center text-xs text-gray-400 pb-1">
          Graph generated dynamically from AI evaluation data · Scores out of 10
        </p>
      </DialogContent>
    </Dialog>
  );
}

export default CandidateGraphModal;
