export class SessionExceedsDailyVolumeError extends Error {
  constructor() {
    super(
      "The sum of all daily sessions' durantionMinutes must not exceed 300 minutes",
    );
    this.name = 'SessionExceedsDailyVolumeError';
  }
}
