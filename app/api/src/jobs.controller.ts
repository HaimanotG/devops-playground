import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import type { Queue } from "bullmq";
import { metricsHandler, httpRequestDuration } from "./metrics";
import { QUEUE_TOKEN } from "./queue.constants";

interface CreateJobDto {
  type: string;
  imageUrl: string;
}

@Controller()
export class JobsController {
  constructor(@Inject(QUEUE_TOKEN) private readonly queue: Queue) {}

  @Get("/health")
  async health() {
    return { ok: true };
  }

  @Get("/metrics")
  async metrics(@Req() req: Request, @Res() res: Response) {
    await metricsHandler(req, res);
  }

  @Post("/jobs")
  @HttpCode(202)
  async createJob(@Body() body: CreateJobDto) {
    const { type, imageUrl } = body;
    if (!type || !imageUrl) {
      throw new BadRequestException(
        "Missing required fields: type and imageUrl"
      );
    }

    const end = httpRequestDuration.startTimer({
      method: "POST",
      route: "/jobs",
    });

    try {
      await this.queue.add(
        type,
        { imageUrl },
        { removeOnComplete: true, removeOnFail: false }
      );
      end({ status_code: "202" });
      return { accepted: true };
    } catch (error) {
      end({ status_code: "500" });
      throw error;
    }
  }
}
