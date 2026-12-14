export type SimulationProfile = { id: string; name: string; role: 'Source' | 'Destination'; status: 'Ready' | 'Paused' };
export type SimulationDecision = 'PREVIEW READY' | 'NEEDS REVIEW' | 'FILTERED' | 'PAUSED' | 'CONFIGURATION BLOCKED';
export type SimulationDestinationResult = { destinationId: string; destinationName: string; decision: SimulationDecision; explanation: string };
export type SimulationInput = { profiles: SimulationProfile[]; mapping: Record<string, boolean>; paused: boolean; requireReview: boolean; maxDestinations: number };
export type SimulationResult = { sampleId: string; sourceName: string; sampleLabel: string; referenceUnits: number; destinations: SimulationDestinationResult[]; summary: { previewReady: number; needsReview: number; filtered: number; paused: number; blocked: number } };
export function runLocalSimulation(input: SimulationInput): SimulationResult {
  const source = input.profiles.find(profile => profile.role === 'Source' && profile.status === 'Ready');
  const destinations = input.profiles.filter(profile => profile.role === 'Destination');
  const invalidConfiguration = !source || destinations.length === 0 || destinations.length > input.maxDestinations;
  const results = destinations.map(destination => {
    let decision: SimulationDecision;
    let explanation: string;
    if (input.paused) { decision = 'PAUSED'; explanation = 'The local simulation is paused.'; }
    else if (invalidConfiguration) { decision = 'CONFIGURATION BLOCKED'; explanation = 'Resolve the source or destination profile configuration first.'; }
    else if (destination.status !== 'Ready') { decision = 'FILTERED'; explanation = 'The destination profile is marked paused.'; }
    else if (!input.mapping[destination.id]) { decision = 'FILTERED'; explanation = 'The local routing preview is disabled for this destination.'; }
    else if (input.requireReview) { decision = 'NEEDS REVIEW'; explanation = 'The workspace review flag is enabled; this sample is held for review.'; }
    else { decision = 'PREVIEW READY'; explanation = 'The sample passed local preview checks; nothing is transmitted.'; }
    return { destinationId: destination.id, destinationName: destination.name, decision, explanation };
  });
  return { sampleId: 'SAMPLE-EURUSD-001', sourceName: source?.name ?? 'No ready source', sampleLabel: 'EURUSD · upward scenario · illustrative only', referenceUnits: 1, destinations: results,
    summary: { previewReady: results.filter(row => row.decision === 'PREVIEW READY').length, needsReview: results.filter(row => row.decision === 'NEEDS REVIEW').length, filtered: results.filter(row => row.decision === 'FILTERED').length, paused: results.filter(row => row.decision === 'PAUSED').length, blocked: results.filter(row => row.decision === 'CONFIGURATION BLOCKED').length } };
}
