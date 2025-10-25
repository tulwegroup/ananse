'use client'

import { EvidenceManagement } from '@/components/evidence-management'

export default function EvidencePage() {
  return (
    <div className="p-6">
      <EvidenceManagement 
        shipmentId="SHP-2025-001" 
        evidenceId={`evidence_${Date.now()}`}
      />
    </div>
  )
}