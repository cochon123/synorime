import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { MotsModule } from './mots/mots.module';

@Module({
  imports: [PrismaModule, MotsModule],
})
export class AppModule {}
