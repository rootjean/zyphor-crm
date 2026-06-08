import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './modules/auth/auth.module';
import { LeadsModule } from './modules/leads/leads.module';
import { ChatsModule } from './modules/chats/chats.module';
import { WhatsappModule } from './modules/whatsapp/whatsapp.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DATABASE_HOST', 'localhost'),
        port: config.get<number>('DATABASE_PORT', 5432),
        username: config.get('DATABASE_USER', 'crm_user'),
        password: config.get('DATABASE_PASSWORD', 'crm_pass'),
        database: config.get('DATABASE_NAME', 'crm_saas'),
        autoLoadEntities: true,
        synchronize: true, // Only for dev — use migrations in prod
      }),
      inject: [ConfigService],
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        uri: config.get('MONGODB_URI', 'mongodb://localhost:27017/crm_saas_messages'),
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    LeadsModule,
    ChatsModule,
    WhatsappModule,
    AdminModule,
  ],
})
export class AppModule {}
