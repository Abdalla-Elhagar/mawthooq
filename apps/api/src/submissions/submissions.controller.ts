import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { Public, Roles } from '../auth/decorators.js';
import { BranchFieldsSchema } from '../branches/branches.schemas.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PaginationSchema } from '../validation/index.js';
import { SubmissionsService } from './submissions.service.js';

export const CreateSubmissionSchema = z.object({
  nameAr: z.string().trim().min(2).max(200),
  nameEn: z.string().trim().min(2).max(200),
  categoryId: z.string().uuid(),
  managerName: z.string().trim().min(2).max(100),
  managerEmail: z.string().trim().email().max(254),
  managerPhone: z.string().trim().min(6).max(50),
  branch: BranchFieldsSchema,
});

export const DecideSubmissionSchema = z.object({
  status: z.enum(['approved', 'rejected', 'requested_changes']),
  adminNotes: z.string().trim().max(2000).optional(),
});

@Controller('api/v1/submissions')
export class SubmissionsController {
  constructor(private readonly submissions: SubmissionsService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  create(@Body(new ZodValidationPipe(CreateSubmissionSchema)) body: z.infer<typeof CreateSubmissionSchema>) {
    return this.submissions.create(body);
  }

  @Roles('admin')
  @Get()
  list(@Query(new ZodValidationPipe(PaginationSchema)) page: z.infer<typeof PaginationSchema>) {
    return this.submissions.list(page.limit, page.offset);
  }

  @Roles('admin')
  @Patch(':id')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(DecideSubmissionSchema)) body: z.infer<typeof DecideSubmissionSchema>,
  ) {
    return this.submissions.decide(id, body);
  }
}
