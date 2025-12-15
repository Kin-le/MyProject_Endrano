import { Controller,  Get,  Post,  Put, Delete,  Body,Param, UseGuards, Req, BadRequestException,} from '@nestjs/common';
import { PositionsService } from './positions.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Request } from 'express';

@Controller('positions')
export class PositionsController {
  constructor(private positionsService: PositionsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getAll() {
    return this.positionsService.getAll();
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.positionsService.findById(+id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async create(
    @Body() body: { position_code: string; position_name: string },
    @Req() req: Request
  ) {
    const user = req.user as { id: number };
    if (!user?.id || typeof user.id !== 'number') {
      throw new BadRequestException('user_id is required (from authenticated user)');
    }

    return this.positionsService.createPosition(
      body.position_code,
      body.position_name,
      user.id
    );
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() body: { position_code?: string; position_name?: string }
  ) {
    return this.positionsService.updatePosition(+id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.positionsService.deletePosition(+id);
  }
}