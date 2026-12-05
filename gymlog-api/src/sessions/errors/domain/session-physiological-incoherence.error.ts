export class SessionPhysiologicalIncoherenceError extends Error {
  constructor() {
    super('durationMinutes must not exceed 90 minutes when intensity is 5.');
    this.name = 'SessionPhysiologicalIncoherenceError';
  }
}
