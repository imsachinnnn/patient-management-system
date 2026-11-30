import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      service: 'patient-management-api',
      timestamp: new Date().toISOString(),
    };
  }
}
