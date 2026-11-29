'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getSimulationById, TRIAL_SCENARIOS } from '@/lib/data/simulations';
import { SimulationWorkspace } from '@/components/simulation/SimulationWorkspace';
import { CAREER_LIST } from '@/lib/data/careers';

export default function SimulationLabPage() {
  const params = useParams<{ simulationId: string }>();
  const simulationId = params?.simulationId ?? 'sim-embedded-i2c';
  const scenario = getSimulationById(simulationId);

  if (!scenario) {
    return (
      <div className="bg-[#24143D] text-white min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Simulation Not Found</h1>
        <p className="text-sm text-[#E4D7FF]">
          Select one of the three active technical simulations below.
        </p>
        <div className="flex flex-wrap gap-3">
          {CAREER_LIST.map((c) => (
            <Link
              key={c.id}
              href={`/lab/${TRIAL_SCENARIOS[c.id].id}`}
              className="px-4 py-2 rounded-md bg-[#EDE4FF] text-[#302044] text-xs font-semibold"
            >
              {c.shortLabel} Lab
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Compact Career Lab Switcher */}
      <div className="bg-[#170C29] border-b border-white/16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#E4D7FF]/80">Simulation Track:</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {CAREER_LIST.map((c) => {
              const sim = TRIAL_SCENARIOS[c.id];
              const active = sim.id === scenario.id;
              return (
                <Link
                  key={c.id}
                  href={`/lab/${sim.id}`}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#EDE4FF] text-[#302044] font-semibold'
                      : 'text-[#E4D7FF]/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {c.shortLabel}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <SimulationWorkspace scenario={scenario} isTrialMode={false} />
    </div>
  );
}
