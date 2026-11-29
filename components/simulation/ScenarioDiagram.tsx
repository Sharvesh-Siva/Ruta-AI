'use client';

import React from 'react';
import { CareerId } from '@/lib/types/domain';

export function ScenarioDiagram({ careerId }: { careerId: CareerId }) {
  if (careerId === 'embedded-systems') {
    return (
      <div className="border border-white/16 bg-[#170C29] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E4D7FF]/80 mb-3">
          <span className="font-semibold text-white">Bench Schematic &amp; Bus Voltage Capture</span>
          <span className="font-mono-tabular text-[#EDE4FF]">I²C Standard · 100 kHz · 3.3V Logic</span>
        </div>
        <svg
          viewBox="0 0 680 220"
          className="w-full h-auto"
          role="img"
          aria-label="ESP32 to BME280 I2C wiring schematic showing 3.28V rail, SCL at 3.27V, and SDA stuck at 0.18V"
        >
          {/* ESP32 Block */}
          <rect x="16" y="20" width="174" height="176" rx="4" fill="#2A1748" stroke="#7E57C2" strokeWidth="1.5" />
          <text x="32" y="48" fill="#FFFFFF" fontSize="13" fontWeight="700">ESP32-WROOM-32</text>
          <text x="32" y="66" fill="#E4D7FF" fontSize="11">3.3V Host MCU</text>
          <text x="176" y="96" fill="#EDE4FF" fontSize="11" textAnchor="end">3V3 Out</text>
          <text x="176" y="130" fill="#B388FF" fontSize="11" textAnchor="end">GPIO22 (SCL)</text>
          <text x="176" y="164" fill="#E8B56A" fontSize="11" textAnchor="end">GPIO21 (SDA)</text>
          <text x="176" y="186" fill="#E4D7FF" fontSize="11" textAnchor="end">GND</text>

          {/* 3.3V Rail */}
          <line x1="190" y1="92" x2="490" y2="92" stroke="#B388FF" strokeWidth="2" />
          <text x="340" y="81" fill="#EDE4FF" fontSize="11" textAnchor="middle" fontWeight="600">
            VIN = 3.28 V DC (Nominal)
          </text>

          {/* Pull-up Resistor Hint Nodes */}
          <line x1="255" y1="92" x2="255" y2="126" stroke="#9A7FD1" strokeWidth="1.5" strokeDasharray="3 3" />
          <rect x="241" y="101" width="28" height="15" rx="2" fill="#3B2163" stroke="#B388FF" />
          <text x="255" y="112" fill="#EDE4FF" fontSize="9.5" textAnchor="middle">4.7k</text>

          <line x1="305" y1="92" x2="305" y2="160" stroke="#E8B56A" strokeWidth="1.5" strokeDasharray="3 3" />
          <rect x="291" y="101" width="28" height="15" rx="2" fill="#3B2163" stroke="#E8B56A" />
          <text x="305" y="112" fill="#E8B56A" fontSize="9.5" textAnchor="middle" fontWeight="700">? R</text>

          {/* SCL Line */}
          <line x1="190" y1="126" x2="490" y2="126" stroke="#B388FF" strokeWidth="2" />
          <rect x="342" y="114" width="136" height="18" rx="2" fill="#170C29" />
          <text x="410" y="127" fill="#EDE4FF" fontSize="10.5" textAnchor="middle" fontWeight="600">
            SCL Idle: 3.27 V (OK)
          </text>

          {/* SDA Line (Fault) */}
          <line x1="190" y1="160" x2="490" y2="160" stroke="#E8B56A" strokeWidth="2.5" />
          <rect x="332" y="148" width="148" height="18" rx="2" fill="#170C29" />
          <text x="406" y="161" fill="#E8B56A" fontSize="10.5" textAnchor="middle" fontWeight="700">
            SDA Stuck: 0.18 V (LOW)
          </text>

          {/* GND Line */}
          <line x1="190" y1="182" x2="490" y2="182" stroke="#9A7FD1" strokeWidth="1.5" />

          {/* BME280 Block */}
          <rect x="490" y="20" width="174" height="176" rx="4" fill="#2A1748" stroke="#7E57C2" strokeWidth="1.5" />
          <text x="506" y="48" fill="#FFFFFF" fontSize="13" fontWeight="700">BME280 Module</text>
          <text x="506" y="66" fill="#E4D7FF" fontSize="11">Addr 0x76 / 0x77</text>
          <text x="506" y="96" fill="#EDE4FF" fontSize="11">VIN</text>
          <text x="506" y="130" fill="#B388FF" fontSize="11">SCL</text>
          <text x="506" y="164" fill="#E8B56A" fontSize="11">SDA</text>
          <text x="506" y="186" fill="#E4D7FF" fontSize="11">GND · CSB (?)</text>
        </svg>
      </div>
    );
  }

  if (careerId === 'software-engineer') {
    return (
      <div className="border border-white/16 bg-[#170C29] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E4D7FF]/80 mb-3">
          <span className="font-semibold text-white">Concurrent Worker Execution Timeline</span>
          <span className="font-mono-tabular text-[#EDE4FF]">invoice_id: inv_4821 · 2 Workers</span>
        </div>
        <svg
          viewBox="0 0 680 195"
          className="w-full h-auto"
          role="img"
          aria-label="Sequence timeline showing Worker A and Worker B overlapping SELECT and INSERT within 7 milliseconds"
        >
          {/* Time Axis */}
          <line x1="90" y1="30" x2="650" y2="30" stroke="#7E57C2" strokeWidth="1" />
          <text x="110" y="20" fill="#E4D7FF" fontSize="10.5">14:02:11.012</text>
          <text x="275" y="20" fill="#E4D7FF" fontSize="10.5">14:02:11.019 (+7ms)</text>
          <text x="485" y="20" fill="#E8B56A" fontSize="10.5" fontWeight="600">14:02:11.135 (Duplicate Insert)</text>

          {/* Worker A */}
          <text x="16" y="74" fill="#FFFFFF" fontSize="11.5" fontWeight="700">Worker A</text>
          <rect x="105" y="54" width="102" height="30" rx="3" fill="#2A1748" stroke="#B388FF" strokeWidth="1.5" />
          <text x="156" y="73" fill="#EDE4FF" fontSize="10.5" textAnchor="middle">SELECT (0 rows)</text>
          <rect x="213" y="54" width="235" height="30" rx="3" fill="#2A1748" stroke="#7E57C2" />
          <text x="330" y="73" fill="#E4D7FF" fontSize="10.5" textAnchor="middle">provisionUserCredits (~120ms)</text>
          <rect x="454" y="54" width="115" height="30" rx="3" fill="#3B2163" stroke="#B388FF" strokeWidth="1.5" />
          <text x="511" y="73" fill="#FFFFFF" fontSize="10.5" textAnchor="middle" fontWeight="600">INSERT #1</text>

          {/* Worker B */}
          <text x="16" y="138" fill="#FFFFFF" fontSize="11.5" fontWeight="700">Worker B</text>
          <rect x="172" y="118" width="102" height="30" rx="3" fill="#2A1748" stroke="#E8B56A" strokeWidth="1.5" />
          <text x="223" y="137" fill="#E8B56A" fontSize="10.5" textAnchor="middle">SELECT (0 rows)</text>
          <rect x="280" y="118" width="235" height="30" rx="3" fill="#2A1748" stroke="#7E57C2" />
          <text x="397" y="137" fill="#E4D7FF" fontSize="10.5" textAnchor="middle">provisionUserCredits (~120ms)</text>
          <rect x="521" y="118" width="130" height="30" rx="3" fill="#451A03" stroke="#E8B56A" strokeWidth="1.5" />
          <text x="586" y="137" fill="#E8B56A" fontSize="10.5" textAnchor="middle" fontWeight="700">INSERT #2 (Fault)</text>

          {/* Race Window Callout */}
          <line x1="172" y1="98" x2="454" y2="98" stroke="#E8B56A" strokeDasharray="4 3" strokeWidth="1.5" />
          <text x="313" y="111" fill="#E8B56A" fontSize="10.5" textAnchor="middle" fontWeight="600">
            Unprotected TOCTOU Race Window (No Unique Constraint)
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="border border-white/16 bg-[#170C29] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E4D7FF]/80 mb-3">
        <span className="font-semibold text-white">Week-3 Client Event vs Backend Activity Comparison</span>
        <span className="font-mono-tabular text-[#EDE4FF]">Day-7 Retention Cohorts</span>
      </div>
      <svg
        viewBox="0 0 680 195"
        className="w-full h-auto"
        role="img"
        aria-label="Bar comparison showing iOS v4.2 at 43%, Android v4.1 at 39%, and Android v4.2 at 0.4% client telemetry versus 38% backend API activity"
      >
        {/* iOS v4.2 */}
        <text x="16" y="46" fill="#FFFFFF" fontSize="11.5" fontWeight="600">iOS v4.2 (n=1,420)</text>
        <rect x="186" y="32" width="225" height="20" rx="2" fill="#7E57C2" />
        <text x="422" y="46" fill="#EDE4FF" fontSize="11">43.0% client · 43.2% backend</text>

        {/* Android v4.1 */}
        <text x="16" y="96" fill="#FFFFFF" fontSize="11.5" fontWeight="600">Android v4.1 (n=610)</text>
        <rect x="186" y="82" width="204" height="20" rx="2" fill="#7E57C2" />
        <text x="402" y="96" fill="#EDE4FF" fontSize="11">39.0% client · 39.3% backend</text>

        {/* Android v4.2 */}
        <text x="16" y="144" fill="#E8B56A" fontSize="11.5" fontWeight="700">Android v4.2 (n=1,890)</text>
        <rect x="186" y="126" width="6" height="14" rx="2" fill="#E8B56A" />
        <text x="200" y="137" fill="#E8B56A" fontSize="10.5" fontWeight="600">0.4% client lesson_completed (8 events)</text>
        <rect x="186" y="146" width="198" height="14" rx="2" fill="#B388FF" />
        <text x="394" y="157" fill="#EDE4FF" fontSize="10.5" fontWeight="600">38.0% backend_api_active (718 users)</text>
      </svg>
    </div>
  );
}
