'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { TRIAL_SCENARIOS } from '@/lib/data/simulations';
import { CareerId } from '@/lib/types/domain';
import { SimulationWorkspace } from '@/components/simulation/SimulationWorkspace';

export default function CareerTrialWorkspacePage() {
  const params = useParams<{ trialId: string }>();
  const trialId = params?.trialId as CareerId;
  const scenario = TRIAL_SCENARIOS[trialId];

  if (!scenario) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#302044]">Career Trial Not Found</h1>
        <p className="text-sm text-[#302044]/75">
          Choose one of the three available trials in Career Crossroads.
        </p>
        <Link
          href="/crossroads"
          className="inline-flex px-4 py-2 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
        >
          Back to Career Crossroads
        </Link>
      </div>
    );
  }

  return <SimulationWorkspace scenario={scenario} isTrialMode />;
}
