type LogLevel = 'info' | 'warn' | 'error';

class Logger {
  info(message: string, ...meta: any[]) {
    this.log('info', message, ...meta);
  }

  warn(message: string, ...meta: any[]) {
    this.log('warn', message, ...meta);
  }

  error(message: string, ...meta: any[]) {
    this.log('error', message, ...meta);
  }

  private log(level: LogLevel, message: string, ...meta: any[]) {
    const timestamp = new Date().toISOString();
    const formattedMeta = meta.length > 0 ? ' | Meta: ' + JSON.stringify(meta) : '';
    
    if (level === 'error') {
      console.error(`[${timestamp}] [ERROR] ${message}${formattedMeta}`);
      
      // Integration hook for Sentry or similar observability tools
      const sentryDsn = process.env.SENTRY_DSN;
      if (sentryDsn) {
        // If Sentry is installed, capture exception
        try {
          const sentryPkg = '@sentry/nextjs';
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const Sentry = require(sentryPkg);
          Sentry.captureException(new Error(message));
        } catch (e) {
          // Silent fallback if Sentry package is not present
        }
      }
    } else if (level === 'warn') {
      console.warn(`[${timestamp}] [WARN] ${message}${formattedMeta}`);
    } else {
      console.log(`[${timestamp}] [INFO] ${message}${formattedMeta}`);
    }
  }
}

export const logger = new Logger();
export default logger;
