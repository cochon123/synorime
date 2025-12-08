import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Activer CORS pour permettre au frontend de communiquer avec l'API
  app.enableCors({
    origin: [
      'http://localhost:5173',
      'http://localhost:4173',
      'http://frontend:4173',
      'http://127.0.0.1:4173',
      'http://0.0.0.0:4173'
    ],
    methods: ['GET', 'POST'],
    credentials: true,
  });
  
  // Préfixe global pour l'API
  app.setGlobalPrefix('api');
  
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Serveur démarré sur http://localhost:${port}`);
  console.log(`📚 API disponible sur http://localhost:${port}/api`);
}
bootstrap();
