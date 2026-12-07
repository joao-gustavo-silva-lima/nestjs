export class SessionTooOldForMutationError extends Error {
  readonly code;

  constructor(mutation: 'UPDATE' | 'DELETE') {
    super(
      `Sessions performed more than 7 days ago are already contained in consolidated history and are not up to ${mutation.toLowerCase()}.`,
    );
    this.code = `SESSION_TOO_OLD_FOR_${mutation}`;
    this.name = 'SessionTooOldForMutation';
  }
}
