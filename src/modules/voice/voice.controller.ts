import { Request, Response, NextFunction } from 'express';
import { VoiceService } from './voice.service';
import { VoiceSessionManager } from './voice.session-manager';
import { asyncHandler } from '../../core/utils/async-handler';
import { sendCreated } from '../../core/utils/response';
import { InitSessionDto } from './dto/init-session.dto';

export class VoiceController {
  private service: VoiceService;

  constructor(sessionManager: VoiceSessionManager) {
    this.service = new VoiceService(sessionManager);
  }

  initSession = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const data = req.body as InitSessionDto;

    const metadata = {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
    };

    const result = await this.service.initializeSession(data, metadata);
    sendCreated(res, result, 'Voice session initialized');
  });
}
