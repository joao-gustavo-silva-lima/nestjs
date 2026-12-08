export class MissingEnvironmentVariablesError extends Error {
  readonly code = 'MISSING_ENVIRONMENT_VARIABLES';

  constructor(...missingVariables: string[]) {
    super(
      `The application requires the following enviroment variables: ${missingVariables.join(', ')}`,
    );
    this.name = 'MissingEnvironmentVariablesError';
  }
}
