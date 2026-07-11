type EnvironmentConfig = Record<string, unknown>;

type ValidatedEnvironment = EnvironmentConfig & {
  DATABASE_URL: string;
  JWT_EXPIRES_IN: string;
  JWT_SECRET: string;
  PORT: number;
};

function readRequiredString(config: EnvironmentConfig, key: string): string {
  const value = config[key];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${key} environment variable is required`);
  }

  return value;
}

export function validateEnvironment(
  config: EnvironmentConfig,
): ValidatedEnvironment {
  const portValue = config.PORT;
  const port =
    typeof portValue === 'string' && portValue.trim().length > 0
      ? Number(portValue)
      : 3001;

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  return {
    ...config,
    DATABASE_URL: readRequiredString(config, 'DATABASE_URL'),
    JWT_EXPIRES_IN:
      typeof config.JWT_EXPIRES_IN === 'string' &&
      config.JWT_EXPIRES_IN.trim().length > 0
        ? config.JWT_EXPIRES_IN
        : '1h',
    JWT_SECRET: readRequiredString(config, 'JWT_SECRET'),
    PORT: port,
  };
}
