export class SessionNotFoundError extends Error {
  readonly code = 'SESSION_NOT_FOUND';

  constructor(id: string) {
    super(`A session with id "${id}" was not found.`);
    this.name = 'SessionNotFoundError';
  }
}
