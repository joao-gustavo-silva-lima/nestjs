export class SessionPhysiologicalIncoherenceError extends Error {
  readonly code = 'SESSION_PHYSIOLOGICAL_INCOHERENCE';

  constructor() {
    super('durationMinutes must not exceed 90 minutes when intensity is 5.');
    this.name = 'SessionPhysiologicalIncoherenceError';
  }
}
