import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { validate } from './config/database';
import { FilmsModule } from './films/films.module';
import { HallsModule } from './halls/halls.module';
import { ShowingsModule } from './showings/showings.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'schema.gql'),
      sortSchema: true,
      playground: false,
      includeStacktraceInErrorResponses: false,
      formatError: ({ message, extensions, path }) => {
        const code = extensions?.code;
        if (
          code === 'GRAPHQL_VALIDATION_FAILED' ||
          code === 'GRAPHQL_PARSE_FAILED'
        )
          return {
            message: 'Некоректний запит',
            path,
            extensions: { code: 'BAD_USER_INPUT' },
          };
        if (
          code === 'BAD_USER_INPUT' ||
          code === 'NOT_FOUND' ||
          code === 'CONFLICT'
        )
          return { message, path, extensions: { code } };
        return {
          message: 'Внутрішня помилка сервера',
          path,
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        };
      },
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
      }),
    }),
    FilmsModule,
    HallsModule,
    ShowingsModule,
  ],
})
export class AppModule {}
