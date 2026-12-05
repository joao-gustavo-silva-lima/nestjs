export class SessionInFutureError extends Error {
  constructor() {
    super('performedAt must not be in the future.');
    this.name = 'SessionInFutureError';
  }
}
