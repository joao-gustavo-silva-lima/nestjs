export class SessionInFutureError extends Error {
  readonly code = 'SESSION_IN_FUTURE';

  constructor() {
    super('performedAt must not be in the future.');
    this.name = 'SessionInFutureError';
  }
}
