import pino from 'pino';
import { config } from '../config';

export const logger = pino({
  level: config.server.env === 'production' ? 'info' : 'debug',
  transport:
    config.server.env === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss Z',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
});
