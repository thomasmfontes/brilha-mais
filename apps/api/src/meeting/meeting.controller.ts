import { Controller, Get, Post, Body, Param, UseGuards, Req } from '@nestjs/common';
import { MeetingService } from './meeting.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('meetings')
export class MeetingController {
  constructor(private readonly meetingService: MeetingService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createRoom(@Body() body: { nome?: string }, @Req() req: any) {
    const sala = await this.meetingService.createRoom(body?.nome, req.user?.id);
    return { success: true, data: sala };
  }

  @Get(':cdSala')
  @UseGuards(JwtAuthGuard)
  async getRoom(@Param('cdSala') cdSala: string) {
    const sala = await this.meetingService.getRoomByCode(cdSala);
    return { success: true, data: sala };
  }

  @Post('token')
  @UseGuards(JwtAuthGuard)
  async generateToken(
    @Body() body: { roomCode: string; participantName?: string },
    @Req() req: any,
  ) {
    const user = req.user;
    const data = await this.meetingService.generateToken({
      roomCode: body.roomCode,
      participantName: body.participantName || user?.name || user?.email || 'Participante',
      userId: user?.id || null,
      avatarUrl: user?.avatarUrl || null,
    });
    return { success: true, data };
  }

  @Post('leave')
  @UseGuards(JwtAuthGuard)
  async leaveSession(@Body() body: { participantIdentity: string }) {
    return this.meetingService.leaveSession(body?.participantIdentity);
  }
}
