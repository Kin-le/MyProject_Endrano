import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { OkPacket, RowDataPacket } from 'mysql2';

@Injectable()
export class PositionsService {
  constructor(private db: DatabaseService) {}

  private pool = () => this.db.getPool();

  async createPosition(position_code: string, position_name: string, user_id: number) {
    if (!position_code || typeof position_code !== 'string') {
      throw new BadRequestException('position_code is required and must be a string');
    }
    if (!position_name || typeof position_name !== 'string') {
      throw new BadRequestException('position_name is required and must be a string');
    }
    if (!user_id || typeof user_id !== 'number' || user_id <= 0) {
      throw new BadRequestException('user_id is required and must be a positive number');
    }

    const [userRows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT id FROM users WHERE id = ?',
      [user_id],
    );
    if (!userRows || userRows.length === 0) {
      throw new BadRequestException('Referenced user_id does not exist');
    }

    const [result] = await this.pool().execute<OkPacket>(
      'INSERT INTO positions (position_code, position_name, user_id) VALUES (?, ?, ?)',
      [position_code, position_name, user_id],
    );

    return {
      position_id: result.insertId,
      position_code,
      position_name,
      user_id,
    };
  }

  async findById(position_id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT position_id, position_code, position_name, user_id, created_at, updated_at FROM positions WHERE position_id = ?',
      [position_id],
    );
    return rows.length > 0 ? rows[0] : null;
  }

  async getAll() {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT position_id, position_code, position_name, user_id, created_at, updated_at FROM positions',
    );
    return rows;
  }

  async updatePosition(position_id: number, partial: { position_code?: string; position_name?: string }) {
    const fields: string[] = [];
    const values: any[] = [];

    if (partial.position_code !== undefined) {
      if (typeof partial.position_code !== 'string') {
        throw new BadRequestException('position_code must be a string');
      }
      const code = partial.position_code.trim();
      if (code.length === 0) throw new BadRequestException('position_code cannot be empty');
      if (code.length > 100) throw new BadRequestException('position_code must be at most 100 characters');
      fields.push('position_code = ?');
      values.push(code);
    }

    if (partial.position_name !== undefined) {
      if (typeof partial.position_name !== 'string') {
        throw new BadRequestException('position_name must be a string');
      }
      const name = partial.position_name.trim();
      if (name.length === 0) throw new BadRequestException('position_name cannot be empty');
      if (name.length > 300) throw new BadRequestException('position_name must be at most 300 characters');
      fields.push('position_name = ?');
      values.push(name);
    }

    if (fields.length === 0) return await this.findById(position_id);

    values.push(position_id);
    const sql = `UPDATE positions SET ${fields.join(', ')} WHERE position_id = ?`;
    const [res] = await this.pool().execute<OkPacket>(
      sql,
      values,
    );

    if (res.affectedRows === 0) {
      throw new NotFoundException('Position not found');
    }

    return this.findById(position_id);
  }

  async deletePosition(position_id: number) {
    const [res] = await this.pool().execute<OkPacket>(
      'DELETE FROM positions WHERE position_id = ?',
      [position_id],
    );
    return res.affectedRows > 0;
  }
}