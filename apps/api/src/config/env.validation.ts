type EnvironmentConfig = Record<string, unknown>;

type AiProvider = 'gemini' | 'mock';

type ValidatedEnvironment = EnvironmentConfig & {
  AI_PROVIDER: AiProvider;
  DATABASE_URL: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL: string;
  JWT_EXPIRES_IN: string;
  JWT_SECRET: string;
  PORT: number;
  WEB_ORIGIN: string;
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
  const aiProvider =
    typeof config.AI_PROVIDER === 'string' && config.AI_PROVIDER === 'gemini'
      ? config.AI_PROVIDER
      : 'mock';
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
    AI_PROVIDER: aiProvider,
    DATABASE_URL: readRequiredString(config, 'DATABASE_URL'),
    GEMINI_API_KEY:
      aiProvider === 'gemini'
        ? readRequiredString(config, 'GEMINI_API_KEY')
        : typeof config.GEMINI_API_KEY === 'string'
          ? config.GEMINI_API_KEY
          : undefined,
    GEMINI_MODEL:
      typeof config.GEMINI_MODEL === 'string' &&
      config.GEMINI_MODEL.trim().length > 0
        ? config.GEMINI_MODEL
        : 'gemini-3.1-flash-lite',
    JWT_EXPIRES_IN:
      typeof config.JWT_EXPIRES_IN === 'string' &&
      config.JWT_EXPIRES_IN.trim().length > 0
        ? config.JWT_EXPIRES_IN
        : '1h',
    JWT_SECRET: readRequiredString(config, 'JWT_SECRET'),
    PORT: port,
    WEB_ORIGIN:
      typeof config.WEB_ORIGIN === 'string' &&
      config.WEB_ORIGIN.trim().length > 0
        ? config.WEB_ORIGIN
        : 'http://localhost:3000',
  };
}
