export class UnauthorizedError extends Error {
  readonly code = 'UNAUTHORIZED';

  constructor() {
    super('The API Key is required for authorization.');
    this.name = 'UnauthorizedError';
  }
}
