export class SessionExceedsDailyVolumeError extends Error {
  readonly code = 'SESSION_EXCEEDS_DAILY_VOLUME';

  constructor() {
    super(
      "The sum of all daily sessions' durantionMinutes must not exceed 300 minutes",
    );
    this.name = 'SessionExceedsDailyVolumeError';
  }
}
