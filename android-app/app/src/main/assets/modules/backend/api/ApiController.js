/**
 * Woobi - Backend Module
 * ApiController.js - Full REST API Endpoints with Security, Authentication & Entitlements
 */

import { API_ROUTES, HTTP_STATUS, ApiContract } from './ApiContract.js';
import { createRecommendationEngine } from '../../3d-studio-features/outfit-recommendations/index.js';
import { createWardrobeAiEngine } from '../wardrobe-ai/index.js';
import { createFashnVtonService } from '../fashn-vton/index.js';
import { createHunyuan3DService } from '../hunyuan3d/index.js';
import { createOpenTryOnService } from '../opentryon/index.js';

export class ApiController {
  constructor(router, { security, auth, database, storage, fashnVton = null, hunyuan3D = null, openTryOn = null }) {
    this.router = router;
    this.security = security;
    this.auth = auth;
    this.db = database;
    this.storage = storage;
    this.recommendationEngine = createRecommendationEngine();
    this.wardrobeAi = createWardrobeAiEngine();
    this.fashnVton = fashnVton || createFashnVtonService();
    this.hunyuan3D = hunyuan3D || createHunyuan3DService();
    this.openTryOn = openTryOn || createOpenTryOnService({
      fashnVton: this.fashnVton,
      hunyuan3D: this.hunyuan3D
    });

    this.setupMiddlewares();
    this.setupRoutes();
  }

  setupMiddlewares() {
    // 1. Security Headers & CORS
    this.router.use((req, res, next) => {
      this.security.applySecurityHeaders(res);
      const preflight = this.security.handleCors(req, res);
      if (preflight) return; // Handled

      // Rate limiting check
      const clientIp = (req.headers && (req.headers['x-forwarded-for'] || req.socket?.remoteAddress)) || '127.0.0.1';
      const rateStatus = this.security.checkRateLimit(clientIp);
      if (!rateStatus.allowed) {
        return this.router.sendJson(res, HTTP_STATUS.TOO_MANY_REQUESTS, ApiContract.createErrorEnvelope('Too many requests. Please slow down.'));
      }

      next();
    });
  }

  requireAuth(req, res) {
    const authResult = this.auth.authenticateRequest(req);
    if (!authResult.authenticated) {
      this.router.sendJson(res, HTTP_STATUS.UNAUTHORIZED, ApiContract.createErrorEnvelope('Unauthorized. Valid Bearer session token required.'));
      return null;
    }
    return authResult.user;
  }

  setupRoutes() {
    // Health Check
    this.router.get(API_ROUTES.HEALTH, (req, res) => {
      this.router.sendJson(res, HTTP_STATUS.OK, {
        status: 'UP',
        service: 'Woobi Modular Monorepo API',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      });
    });

    // ------------------------------------------------------------------------
    // 1. AUTHENTICATION ENDPOINTS
    // ------------------------------------------------------------------------
    this.router.post(API_ROUTES.AUTH_REGISTER, async (req, res) => {
      const body = req.body || {};
      const { email, password, displayName } = body;
      const result = await this.auth.register(email, password, displayName);
      if (!result.success) {
        return this.router.sendJson(res, HTTP_STATUS.BAD_REQUEST, ApiContract.createErrorEnvelope(result.error));
      }
      return this.router.sendJson(res, HTTP_STATUS.CREATED, ApiContract.createSuccessEnvelope(result));
    });

    this.router.post(API_ROUTES.AUTH_LOGIN, async (req, res) => {
      const body = req.body || {};
      const { email, password } = body;
      const result = await this.auth.login(email, password);
      if (!result.success) {
        return this.router.sendJson(res, HTTP_STATUS.UNAUTHORIZED, ApiContract.createErrorEnvelope(result.error));
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(result));
    });

    this.router.post(API_ROUTES.AUTH_LOGOUT, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const authHeader = req.headers.authorization || req.headers.Authorization;
      const token = authHeader.slice(7).trim();
      this.auth.revokeToken(token);

      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope({ message: 'Session logged out and revoked' }));
    });

    this.router.get(API_ROUTES.AUTH_ME, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const user = await this.db.users.findById(authUser.userId);
      if (!user) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('User record not found'));
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role
      }));
    });

    // ------------------------------------------------------------------------
    // 2. USER PROFILE ENDPOINTS
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.USER_PROFILE, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const user = await this.db.users.findById(authUser.userId);
      if (!user) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('User not found'));
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope({
        id: user.id,
        email: user.email,
        displayName: user.displayName
      }));
    });

    this.router.put(API_ROUTES.USER_PROFILE, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      const updates = {};
      if (body.displayName) updates.displayName = this.security.sanitizeString(body.displayName);

      const updated = await this.db.users.update(authUser.userId, updates);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(updated));
    });

    // ------------------------------------------------------------------------
    // 3. SERVER-AUTHORITATIVE SUBSCRIPTION ENTITLEMENTS
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.USER_SUBSCRIPTION, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      let sub = await this.db.subscriptions.getForUser(authUser.userId);
      if (!sub) {
        sub = await this.db.subscriptions.setEntitlement(authUser.userId, { plan: 'free', isPremium: false });
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(sub));
    });

    this.router.post(API_ROUTES.USER_SUBSCRIPTION_VERIFY, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      const { requestedPlan, devVerificationKey } = body;

      // Anti-tampering check: clients cannot self-grant premium without server verification
      const isFree = requestedPlan === 'free';
      const isDevMode = process.env.NODE_ENV !== 'production';
      const isAllowedDevKey = isDevMode && (devVerificationKey === 'WOOBI_DEV_VERIFIED_UPGRADE' || process.env.ALLOW_DEV_ENTITLEMENT_UPGRADE === 'true');

      if (!isFree && !isAllowedDevKey) {
        return this.router.sendJson(
          res,
          HTTP_STATUS.FORBIDDEN,
          ApiContract.createErrorEnvelope('Unauthorized entitlement upgrade. Self-granting premium access is strictly prohibited. Production upgrades require a verified payment gateway.')
        );
      }

      const isPremium = requestedPlan === 'monthly' || requestedPlan === 'annual' || requestedPlan === 'basic' || requestedPlan === 'pro';
      const entitlement = await this.db.subscriptions.setEntitlement(authUser.userId, {
        plan: requestedPlan || 'free',
        isPremium,
        status: 'active'
      });

      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(entitlement));
    });

    // ------------------------------------------------------------------------
    // 4. WARDROBE ITEMS (USER-SCOPED)
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.WARDROBE_ITEMS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const items = await this.db.wardrobe.findByUser(authUser.userId);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(items));
    });

    this.router.post(API_ROUTES.WARDROBE_ITEMS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      if (!body.name || !body.category) {
        return this.router.sendJson(res, HTTP_STATUS.BAD_REQUEST, ApiContract.createErrorEnvelope('Name and category required'));
      }

      const item = await this.db.wardrobe.create({
        ...body,
        name: this.security.sanitizeString(body.name),
        userId: authUser.userId
      });

      return this.router.sendJson(res, HTTP_STATUS.CREATED, ApiContract.createSuccessEnvelope(item));
    });

    this.router.delete(API_ROUTES.WARDROBE_ITEM_DETAIL, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const itemId = req.params.id;
      const success = await this.db.wardrobe.deleteForUser(itemId, authUser.userId);
      if (!success) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('Item not found or unauthorized'));
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope({ deleted: true, id: itemId }));
    });

    // ------------------------------------------------------------------------
    // 4B. AI DIGITAL WARDROBE (ASYNC JOBS, TAP-SEGMENTATION & HEURISTICS)
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.WARDROBE_AI_TRIALS, async (req, res) => {
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(this.wardrobeAi.trialPresets));
    });

    this.router.post(API_ROUTES.WARDROBE_AI_UPLOAD, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      const { imageUrl = 'assets/placeholder_outfit.jpg', metadata = {} } = body;

      const job = this.wardrobeAi.queue.createJob(authUser.userId, imageUrl, metadata);
      return this.router.sendJson(res, HTTP_STATUS.CREATED, ApiContract.createSuccessEnvelope({
        jobId: job.jobId,
        status: job.status,
        createdAt: job.createdAt
      }));
    });

    this.router.post(API_ROUTES.WARDROBE_AI_PROCESS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      const { jobId, tapCoordinates, targetZone, imageUrl } = body;

      let job = jobId ? this.wardrobeAi.queue.getJob(jobId) : null;
      if (!job && imageUrl) {
        job = this.wardrobeAi.queue.createJob(authUser.userId, imageUrl);
      }

      if (!job) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('Processing job not found.'));
      }

      this.wardrobeAi.queue.updateJob(job.jobId, { status: 'processing' });

      // Run Garment Segmentation Engine
      const tapX = tapCoordinates?.x ?? 0.5;
      const tapY = tapCoordinates?.y ?? 0.5;
      const extracted = await this.wardrobeAi.segmentation.segmentGarment({
        imageUrl: job.imageUrl,
        tapX,
        tapY,
        targetZone
      });

      this.wardrobeAi.queue.completeJob(job.jobId, [extracted]);

      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope({
        jobId: job.jobId,
        status: 'completed',
        extractedGarment: extracted
      }));
    });

    this.router.get(API_ROUTES.WARDROBE_AI_JOB, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const jobId = req.params.id;
      const job = this.wardrobeAi.queue.getJob(jobId);
      if (!job || job.userId !== authUser.userId) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('Job not found or access denied.'));
      }

      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(job));
    });

    this.router.post(API_ROUTES.OUTFITS_GENERATE, async (req, res) => {
      const body = req.body || {};
      const { top, bottom, shoes, occasion = 'office', preferenceScore = 80 } = body;

      const result = this.wardrobeAi.recommendations.scoreOutfit({
        top,
        bottom,
        shoes,
        occasion,
        preferenceScore
      });

      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(result));
    });

    // ------------------------------------------------------------------------
    // 4C. FASHN VTON v1.5 PHOTOREALISTIC PIXEL-SPACE VIRTUAL TRY-ON
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.TRYON_V15_STATUS, async (req, res) => {
      const status = await this.fashnVton.getStatus();
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(status));
    });

    this.router.post(API_ROUTES.TRYON_V15_RUN, async (req, res) => {
      const body = req.body || {};
      if (!body.personImage || !body.garmentImage) {
        return this.router.sendJson(
          res,
          HTTP_STATUS.BAD_REQUEST,
          ApiContract.createErrorEnvelope('Both personImage and garmentImage are required for FASHN VTON v1.5.')
        );
      }

      const result = await this.fashnVton.runTryOn({
        personImage: body.personImage,
        garmentImage: body.garmentImage,
        category: body.category || 'tops',
        subcategory: body.subcategory || '',
        garmentPhotoType: body.garmentPhotoType || 'auto',
        imageContext: body.imageContext || null,
        numSamples: body.numSamples || 1,
        numTimesteps: body.numTimesteps || 30,
        guidanceScale: body.guidanceScale || 1.5,
        seed: body.seed ?? 42,
        segmentationFree: body.segmentationFree !== false,
        provider: body.provider || 'auto',
        modelName: body.modelName || 'tryon-v1.5'
      });

      if (!result.success) {
        return this.router.sendJson(
          res,
          HTTP_STATUS.BAD_REQUEST,
          ApiContract.createErrorEnvelope(result.error || 'FASHN VTON v1.5 inference failed', result)
        );
      }

      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(result));
    });

    this.router.get(API_ROUTES.TRYON_V15_JOB, async (req, res) => {
      const job = this.fashnVton.getJob(req.params.id);
      if (!job) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('FASHN VTON job not found'));
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(job));
    });

    // ------------------------------------------------------------------------
    // 4D. TENCENT HUNYUAN3D-2.1 IMAGE-TO-3D & PBR MATERIAL RECONSTRUCTION
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.HUNYUAN3D_STATUS, async (req, res) => {
      const status = await this.hunyuan3D.getStatus();
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(status));
    });

    this.router.post(API_ROUTES.HUNYUAN3D_GENERATE, async (req, res) => {
      const body = req.body || {};
      if (!body.garmentImage) {
        return this.router.sendJson(
          res,
          HTTP_STATUS.BAD_REQUEST,
          ApiContract.createErrorEnvelope('garmentImage is required for Hunyuan3D-2.1 3D reconstruction.')
        );
      }

      const result = await this.hunyuan3D.generate3DGarment(body);
      if (!result.success) {
        return this.router.sendJson(
          res,
          HTTP_STATUS.BAD_REQUEST,
          ApiContract.createErrorEnvelope(result.error || 'Hunyuan3D-2.1 generation failed', result)
        );
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(result));
    });

    this.router.get(API_ROUTES.HUNYUAN3D_JOB, async (req, res) => {
      const job = this.hunyuan3D.getJob(req.params.id);
      if (!job) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('Hunyuan3D job not found'));
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(job));
    });

    // ------------------------------------------------------------------------
    // 4E. OPENTRYON UNIFIED REGISTRY & SITUATION ROUTER
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.OPENTRYON_STATUS, async (req, res) => {
      const status = await this.openTryOn.getStatus();
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(status));
    });

    this.router.post(API_ROUTES.OPENTRYON_PREPROCESS, async (req, res) => {
      const prep = this.openTryOn.analyzeAndPreprocessSituation(req.body || {});
      const statusCode = prep.valid ? HTTP_STATUS.OK : HTTP_STATUS.BAD_REQUEST;
      return this.router.sendJson(
        res,
        statusCode,
        prep.valid ? ApiContract.createSuccessEnvelope(prep) : ApiContract.createErrorEnvelope(prep.error, prep)
      );
    });

    this.router.post(API_ROUTES.OPENTRYON_INVOKE, async (req, res) => {
      const body = req.body || {};
      const result = await this.openTryOn.invokeModel({
        service: body.service || 'vton',
        model: body.model || 'auto',
        payload: body.payload || body,
        dryRun: Boolean(body.dryRun),
        fallback: body.fallback !== false
      });
      if (!result.success) {
        return this.router.sendJson(
          res,
          HTTP_STATUS.BAD_REQUEST,
          ApiContract.createErrorEnvelope(result.error || 'OpenTryOn invocation failed', result)
        );
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(result));
    });

    // ------------------------------------------------------------------------
    // 5. SAVED LOOKS (USER-SCOPED)
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.SAVED_LOOKS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const looks = await this.db.looks.findByUser(authUser.userId);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(looks));
    });

    this.router.post(API_ROUTES.SAVED_LOOKS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      const look = await this.db.looks.create({
        ...body,
        name: this.security.sanitizeString(body.name || 'Untitled Look'),
        userId: authUser.userId
      });

      return this.router.sendJson(res, HTTP_STATUS.CREATED, ApiContract.createSuccessEnvelope(look));
    });

    this.router.delete(API_ROUTES.SAVED_LOOK_DETAIL, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const lookId = req.params.id;
      const success = await this.db.looks.deleteForUser(lookId, authUser.userId);
      if (!success) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('Look not found or unauthorized'));
      }
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope({ deleted: true, id: lookId }));
    });

    // ------------------------------------------------------------------------
    // 6. AVATAR PREFERENCES
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.AVATAR_PREFERENCES, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const avatar = await this.db.avatar.getForUser(authUser.userId);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(avatar || {}));
    });

    this.router.put(API_ROUTES.AVATAR_PREFERENCES, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      const saved = await this.db.avatar.saveForUser(authUser.userId, body);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(saved));
    });

    // ------------------------------------------------------------------------
    // 7. USER APPLICATION SETTINGS
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.USER_SETTINGS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const settings = await this.db.settings.getForUser(authUser.userId);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(settings || {}));
    });

    this.router.put(API_ROUTES.USER_SETTINGS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const body = req.body || {};
      const saved = await this.db.settings.saveForUser(authUser.userId, body);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(saved));
    });

    // ------------------------------------------------------------------------
    // 8. DAILY STREAK
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.STREAK_STATUS, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const record = await this.db.streak.getForUser(authUser.userId);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(record || { currentStreak: 0, bestStreak: 0 }));
    });

    this.router.post(API_ROUTES.STREAK_RECORD, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const record = await this.db.streak.recordStreak(authUser.userId);
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(record));
    });

    // ------------------------------------------------------------------------
    // 8B. DAILY AI OUTFIT RECOMMENDATIONS
    // ------------------------------------------------------------------------
    this.router.get(API_ROUTES.RECOMMENDATIONS_TODAY, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const dateStr = (req.query && req.query.date) || new Date().toISOString().slice(0, 10);
      let items = [];
      if (this.db.wardrobe && typeof this.db.wardrobe.listForUser === 'function') {
        items = await this.db.wardrobe.listForUser(authUser.userId);
      }
      const rec = this.recommendationEngine.generateDailyRecommendation(items, { dateStr });
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(rec));
    });

    this.router.get(API_ROUTES.RECOMMENDATIONS_HISTORY, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const history = this.recommendationEngine.getRecommendationHistory();
      return this.router.sendJson(res, HTTP_STATUS.OK, ApiContract.createSuccessEnvelope(history));
    });

    // ------------------------------------------------------------------------
    // 9. STORAGE & MEDIA UPLOADS
    // ------------------------------------------------------------------------
    this.router.post(API_ROUTES.STORAGE_UPLOAD, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      let buffer = null;
      let filename = 'upload.png';

      if (Buffer.isBuffer(req.body)) {
        buffer = req.body;
      } else if (req.body && typeof req.body === 'object' && req.body.data) {
        // Base64 dataURL fallback
        const base64Data = req.body.data.replace(/^data:image\/\w+;base64,/, '');
        buffer = Buffer.from(base64Data, 'base64');
        if (req.body.filename) filename = req.body.filename;
      }

      if (!buffer) {
        return this.router.sendJson(res, HTTP_STATUS.BAD_REQUEST, ApiContract.createErrorEnvelope('Binary or base64 image data required'));
      }

      const saveRes = await this.storage.saveUserFile(authUser.userId, filename, buffer);
      if (!saveRes.success) {
        return this.router.sendJson(res, HTTP_STATUS.BAD_REQUEST, ApiContract.createErrorEnvelope(saveRes.error));
      }

      return this.router.sendJson(res, HTTP_STATUS.CREATED, ApiContract.createSuccessEnvelope(saveRes.file));
    });

    this.router.get(API_ROUTES.STORAGE_FILE, async (req, res) => {
      const authUser = this.requireAuth(req, res);
      if (!authUser) return;

      const filename = req.params.filename;
      const fileRes = await this.storage.getFile(authUser.userId, filename);
      if (!fileRes.found) {
        return this.router.sendJson(res, HTTP_STATUS.NOT_FOUND, ApiContract.createErrorEnvelope('File not found or unauthorized'));
      }

      res.writeHead(HTTP_STATUS.OK, {
        'Content-Type': fileRes.mimeType,
        'Cache-Control': 'private, max-age=3600'
      });
      return res.end(fileRes.buffer);
    });
  }
}

export function createApiController(router, services) {
  return new ApiController(router, services);
}

export default ApiController;
