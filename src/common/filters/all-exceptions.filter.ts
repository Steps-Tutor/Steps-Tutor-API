import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      this.logger.error(
        `Unhandled non-HTTP exception: ${this.getMessage(exception)}`,
      );
      return super.catch(exception, host);
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message = this.getMessage(exception);
    const stack = exception instanceof Error ? exception.stack : undefined;

    this.logger.error(
      `Unhandled exception: ${request.method} ${request.url} - status ${status} - ${message}`,
      stack,
    );

    if (exception instanceof HttpException) {
      response.status(status).json(exception.getResponse());
      return;
    }

    const cause = exception instanceof Error ? exception.cause : undefined;
    const nestedCause = cause instanceof Error ? cause.cause : undefined;

    response.status(status).json({
      status,
      timestamp: new Date().toISOString(),
      path: request.url,
      success: false,
      error: 'Internal server error',
      cause,
      message,
      data: null,
      details: nestedCause instanceof Error ? nestedCause.message : undefined,
    });
  }

  private getMessage(exception: unknown): string {
    return exception instanceof Error
      ? exception.message
      : JSON.stringify(exception);
  }
}
