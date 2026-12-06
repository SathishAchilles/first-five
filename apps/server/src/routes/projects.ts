import * as experiments from "../services/experiments";
import * as opportunities from "../services/opportunities";
import { explainOpportunity } from "../services/ai-evidence";
import * as acquisition from "../services/acquisition";
import { listFeedback } from "../services/feedback";
import type { FastifyInstance } from "fastify";
import { AddOriginSchema, CreateProjectSchema } from "@firstfive/shared";
import { z } from "zod";
import type { AppContext } from "../context";
import { requireUser, userId } from "../http";
import { assertHasAccess } from "../services/entitlements";
import * as projects from "../services/projects";
import { listStudies } from "../services/studies";

const IdParam = z.object({ id: z.string().uuid() });

export async function projectRoutes(app: FastifyInstance, ctx: AppContext) {
  app.addHook("preHandler", requireUser);
  // Workspace requires real access (verified payment or invitation code). Used-up grants still allow viewing prior work.
  app.addHook("preHandler", async (req) => assertHasAccess(ctx.db, userId(req)));

  app.get("/api/projects", async (req) => ({ projects: await projects.listProjects(ctx, userId(req)) }));

  app.post("/api/projects", async (req, reply) => {
    const input = CreateProjectSchema.parse(req.body);
    const p = await projects.createProject(ctx, userId(req), input);
    return reply.status(201).send(await projects.getProjectDetail(ctx, userId(req), p.id));
  });

  app.get("/api/projects/:id", async (req) => {
    const { id } = IdParam.parse(req.params);
    return projects.getProjectDetail(ctx, userId(req), id);
  });

  app.delete("/api/projects/:id", async (req) => {
    const { id } = IdParam.parse(req.params);
    await projects.deleteProject(ctx, userId(req), id);
    return { ok: true };
  });

  app.post("/api/projects/:id/origins", async (req) => {
    const { id } = IdParam.parse(req.params);
    const { origin } = AddOriginSchema.parse(req.body);
    await projects.addOrigin(ctx, userId(req), id, origin);
    return projects.getProjectDetail(ctx, userId(req), id);
  });

  app.delete("/api/projects/:id/origins", async (req) => {
    const { id } = IdParam.parse(req.params);
    const { origin } = AddOriginSchema.parse(req.body);
    await projects.removeOrigin(ctx, userId(req), id, origin);
    return projects.getProjectDetail(ctx, userId(req), id);
  });

  app.post("/api/projects/:id/snippet-copied", async (req) => {
    const { id } = IdParam.parse(req.params);
    await projects.markSnippetCopied(ctx, userId(req), id);
    return { ok: true };
  });

  app.post("/api/projects/:id/check-connection", async (req) => {
    const { id } = IdParam.parse(req.params);
    return projects.checkConnection(ctx, userId(req), id);
  });

  // Starts an authorized setup walkthrough (PRD: POST /api/sdk/setup/start).
  app.post("/api/projects/:id/setup-sessions", async (req) => {
    const { id } = IdParam.parse(req.params);
    return projects.startSetupSession(ctx, userId(req), id);
  });

  app.get("/api/projects/:id/discovery", async (req) => {
    const { id } = IdParam.parse(req.params);
    return projects.getDiscovery(ctx, userId(req), id);
  });

  app.get("/api/projects/:id/acquisition", async (req) => {
    const { id } = IdParam.parse(req.params);
    const q = z.object({ from: z.string().max(10).optional(), to: z.string().max(10).optional() }).parse(req.query);
    return acquisition.getAcquisition(ctx, userId(req), id, q);
  });

  app.post("/api/projects/:id/channel-performance", { bodyLimit: 1_048_576 }, async (req) => {
    const { id } = IdParam.parse(req.params);
    const { csv } = z.object({ csv: z.string().min(1).max(1_000_000) }).parse(req.body);
    return acquisition.importChannelPerformance(ctx, userId(req), id, csv);
  });

  app.get("/api/projects/:id/feedback", async (req) => listFeedback(ctx, userId(req), IdParam.parse(req.params).id));

  app.get("/api/projects/:id/opportunities", async (req) => ({
    opportunities: await opportunities.listOpportunities(ctx, userId(req), IdParam.parse(req.params).id),
  }));
  app.post("/api/projects/:id/opportunities", async (req, reply) =>
    reply.status(201).send(await opportunities.createOpportunity(ctx, userId(req), IdParam.parse(req.params).id, req.body)),
  );
  app.post("/api/opportunities/:id/explain", { config: { rateLimit: { max: 120, timeWindow: "1 hour", keyGenerator: (req) => `explain:${req.user?.id ?? req.ip}` } } }, async (req) =>
    explainOpportunity(ctx, userId(req), Boolean(req.user?.isGuest), IdParam.parse(req.params).id),
  );
  app.patch("/api/opportunities/:id", async (req) => opportunities.updateOpportunity(ctx, userId(req), IdParam.parse(req.params).id, req.body));
  app.delete("/api/opportunities/:id", async (req, reply) => {
    await opportunities.deleteOpportunity(ctx, userId(req), IdParam.parse(req.params).id);
    return reply.status(204).send();
  });

  app.get("/api/projects/:id/experiments", async (req) => ({ experiments: await experiments.listExperiments(ctx, userId(req), IdParam.parse(req.params).id) }));
  app.post("/api/projects/:id/experiments", async (req, reply) =>
    reply.status(201).send(await experiments.createExperiment(ctx, userId(req), Boolean(req.user?.isGuest), IdParam.parse(req.params).id, req.body)),
  );
  app.get("/api/experiments/:id", async (req) => experiments.getExperiment(ctx, userId(req), IdParam.parse(req.params).id));
  app.patch("/api/experiments/:id", async (req) => experiments.updateExperiment(ctx, userId(req), IdParam.parse(req.params).id, req.body));
  app.delete("/api/experiments/:id", async (req, reply) => {
    await experiments.deleteExperiment(ctx, userId(req), IdParam.parse(req.params).id);
    return reply.status(204).send();
  });
  app.post("/api/experiments/:id/approve", async (req) => experiments.approveExperiment(ctx, userId(req), IdParam.parse(req.params).id));
  app.post("/api/experiments/:id/start", async (req) => experiments.startExperiment(ctx, userId(req), IdParam.parse(req.params).id));
  app.post("/api/experiments/:id/results", async (req) => experiments.recordResults(ctx, userId(req), IdParam.parse(req.params).id, req.body));
  app.post("/api/experiments/:id/complete", async (req) => experiments.completeExperiment(ctx, userId(req), IdParam.parse(req.params).id, req.body));

  app.get("/api/projects/:id/studies", async (req) => {
    const { id } = IdParam.parse(req.params);
    await projects.getOwnedProject(ctx, userId(req), id);
    return { studies: await listStudies(ctx, userId(req), id) };
  });
}
