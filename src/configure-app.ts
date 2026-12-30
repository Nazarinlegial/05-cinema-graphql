import {
  type INestApplication,
  type ArgumentsHost,
  ValidationPipe,
  Catch,
  Logger,
  HttpException,
} from '@nestjs/common';
import { type GqlExceptionFilter } from '@nestjs/graphql';
import { BaseExceptionFilter } from '@nestjs/core';
import { GraphQLError } from 'graphql';

@Catch()
class ApiErrorFilter extends BaseExceptionFilter implements GqlExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    if (host.getType() === 'http') return super.catch(error, host);
    if (error instanceof HttpException) {
      const codes: Record<number, string> = {
        400: 'BAD_USER_INPUT',
        404: 'NOT_FOUND',
        409: 'CONFLICT',
      };
      const code = codes[error.getStatus()];
      if (code) {
        const body = error.getResponse();
        const message =
          typeof body === 'object' &&
          'message' in body &&
          Array.isArray(body.message)
            ? body.message.join(', ')
            : error.message;
        return new GraphQLError(message, { extensions: { code } });
      }
    }
    Logger.error(error, 'GraphQL');
    return new GraphQLError('Внутрішня помилка сервера', {
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    });
  }
}

export function configureApp(app: INestApplication) {
  app.useGlobalFilters(new ApiErrorFilter(app.getHttpAdapter()));
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
}
