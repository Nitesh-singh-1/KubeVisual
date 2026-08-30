"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Target, Terminal, Award, CheckCircle2, ArrowRight } from "lucide-react";
import { MissionRunner } from "@/components/missions/MissionRunner";
import { MISSIONS } from "@/data/missions";
import { useProgressStore } from "@/lib/storage/progress-store";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";

function MissionsContent() {
  const searchParams = useSearchParams();
  const initialMission = searchParams.get("mission") || undefined;
  const { completedMissions } = useProgressStore();

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-[#080c14] p-4 sm:p-6 font-sans">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-400" />
            <h1 className="text-xl font-bold text-white">Kubernetes DevOps Missions</h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Hands-on troubleshooting challenges: diagnose broken images, fix service selectors, and scale HA applications.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="purple" size="md">
            {completedMissions.length} / {MISSIONS.length} Missions Completed
          </Badge>
          <Link href="/playground?tab=missions">
            <Button variant="primary" size="sm" icon={<Terminal className="w-4 h-4" />}>
              Open in Split Playground
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Mission Runner Body */}
      <div className="flex-1 overflow-y-auto">
        <MissionRunner initialMissionId={initialMission} />
      </div>
    </div>
  );
}

export default function MissionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-xs text-slate-500 font-mono">
          Loading Missions...
        </div>
      }
    >
      <MissionsContent />
    </Suspense>
  );
}
