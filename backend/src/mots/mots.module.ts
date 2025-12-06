import { Module } from '@nestjs/common';
import { MotsController } from './mots.controller';
import { MotsService } from './mots.service';

@Module({
  controllers: [MotsController],
  providers: [MotsService],
})
export class MotsModule {}
