import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let errors: any = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as Record<string, any>;
        message = resObj.message || exception.message;
        errors = resObj.errors || (Array.isArray(resObj.message) ? resObj.message : null);
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      // Handle known TypeORM / Postgres error codes gracefully if they bubble up
      const err = exception as any;
      if (err.code === '23505') {
        // Unique violation
        status = HttpStatus.CONFLICT;
        message = 'A record with this unique value already exists.';
      } else if (err.code === '23503') {
        // Foreign key violation
        status = HttpStatus.BAD_REQUEST;
        message = 'Referenced entity does not exist.';
      } else if (err.code === '42P01') {
        // Undefined table
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'Database tables are missing. Please open pgAdmin, select patient_management database, and run backend/src/database/schema.sql in the Query Tool.';
      } else if (err.code === '28P01') {
        // Auth failed
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'PostgreSQL password authentication failed. Check DB_PASSWORD in backend/.env.';
      } else if (err.code === 'ECONNREFUSED') {
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'Could not connect to PostgreSQL on port 5432. Ensure PostgreSQL service is running.';
      }
      this.logger.error(
        `Unexpected error: ${exception.message}`,
        exception.stack,
      );
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      errors,
    });
  }
}
