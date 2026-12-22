import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function parseDataUrl(dataUrl?: string): { mime_type: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
  if (!match) return null;
  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  return { mime_type: mime, data: match[2] };
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/ai/analyze-progress', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets to enable AI progress verification.',
      });
      return;
    }

    try {
      const {
        complaintId,
        domain,
        subType,
        title,
        description,
        targetValue,
        unit,
        contractorClaimPercent,
        contractorNotes,
        citizenDisputeNote,
        inspectorNotes,
        beforeImageDataUrl,
        afterImageDataUrl,
        evidenceImages = [],
        language = 'English',
      } = req.body ?? {};

      const inputBlocks: Array<
        { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
      > = [];

      const beforeImg = parseDataUrl(beforeImageDataUrl);
      if (beforeImg) {
        inputBlocks.push({
          type: 'text',
          text: 'Image A — Initial citizen / before-work live camera capture:',
        });
        inputBlocks.push({
          type: 'image',
          mime_type: beforeImg.mime_type,
          data: beforeImg.data,
        });
      }

      const afterImg = parseDataUrl(afterImageDataUrl);
      if (afterImg) {
        inputBlocks.push({
          type: 'text',
          text: 'Image B — Latest contractor / inspector live camera capture:',
        });
        inputBlocks.push({
          type: 'image',
          mime_type: afterImg.mime_type,
          data: afterImg.data,
        });
      }

      if (Array.isArray(evidenceImages)) {
        evidenceImages.slice(0, 2).forEach((url: string, idx: number) => {
          const parsed = parseDataUrl(url);
          if (parsed && url !== beforeImageDataUrl && url !== afterImageDataUrl) {
            inputBlocks.push({
              type: 'text',
              text: `Additional live camera evidence #${idx + 1}:`,
            });
            inputBlocks.push({
              type: 'image',
              mime_type: parsed.mime_type,
              data: parsed.data,
            });
          }
        });
      }

      const promptText = `Analyze this civic work record and determine an objective, fair completion progress percentage and contractor performance percentage.

Complaint ID: ${complaintId || 'N/A'}
Department: ${domain || 'Civic'}
Issue Type: ${subType || 'General'}
Title: ${title || ''}
Description: ${description || ''}
Work Target: ${targetValue ?? 'N/A'} ${unit || ''}
Contractor Claimed Progress: ${contractorClaimPercent ?? 'Not reported'}%
Contractor Notes: ${contractorNotes || 'None'}
Citizen Dispute / Report: ${citizenDisputeNote || 'No dispute filed'}
Inspector Observations: ${inspectorNotes || 'Pending on-site notes'}
Live Images Provided: ${inputBlocks.filter((b) => b.type === 'image').length}

Rules:
- If live images are present, inspect whether visible work matches the claimed percentage and check for the timestamp/camera watermark integrity.
- If a citizen disputes the contractor's high claim (e.g., 90% vs 50%), weigh all notes and evidence carefully and flag discrepancyDetected: true.
- Never inflate progress without evidence.
- Respond in ${language === 'English' ? 'clear English' : `${language} (with numbers in standard digits)`}.`;

      inputBlocks.push({ type: 'text', text: promptText });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputBlocks,
        system_instruction:
          'You are an impartial municipal AI quality auditor for Civic Command. Evaluate citizen reports, contractor progress updates, dispute statements, and timestamped live-camera captures to calculate fair progressPercent (0-100) and contractor performanceScore (0-100). Return only valid JSON matching the schema.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              estimatedProgressPercent: {
                type: 'integer',
                description: 'Objective completion percentage from 0 to 100.',
              },
              performanceScore: {
                type: 'integer',
                description: 'Contractor performance and honesty score from 0 to 100.',
              },
              confidence: {
                type: 'string',
                description: 'One of: High, Medium, Low',
              },
              discrepancyDetected: {
                type: 'boolean',
                description: 'True if contractor claim conflicts materially with evidence or citizen dispute.',
              },
              verdict: {
                type: 'string',
                description: 'Short verdict heading, e.g. Progress Verified, Partial Work - Rework Needed, Dispute Confirmed.',
              },
              summary: {
                type: 'string',
                description: '2-3 crisp sentences explaining the progress percentage and performance score.',
              },
              recommendedAction: {
                type: 'string',
                description: 'Clear next step for Municipality, Inspector, and Contractor.',
              },
              checks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    passed: { type: 'boolean' },
                    detail: { type: 'string' },
                  },
                  required: ['label', 'passed', 'detail'],
                },
              },
            },
            required: [
              'estimatedProgressPercent',
              'performanceScore',
              'confidence',
              'discrepancyDetected',
              'verdict',
              'summary',
              'recommendedAction',
              'checks',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw);

      res.json({
        estimatedProgressPercent: Math.max(0, Math.min(100, Math.round(Number(parsed.estimatedProgressPercent) || 0))),
        performanceScore: Math.max(0, Math.min(100, Math.round(Number(parsed.performanceScore) || 0))),
        confidence: parsed.confidence || 'Medium',
        discrepancyDetected: Boolean(parsed.discrepancyDetected),
        verdict: String(parsed.verdict || 'Assessment Complete'),
        summary: String(parsed.summary || ''),
        recommendedAction: String(parsed.recommendedAction || ''),
        checks: Array.isArray(parsed.checks) ? parsed.checks.slice(0, 5) : [],
        analyzedAt: new Date().toLocaleString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      console.error('AI progress verification error:', errObj);
      const statusCode = errObj?.status && errObj.status >= 400 && errObj.status < 600 ? errObj.status : 500;
      res.status(statusCode).json({
        error:
          errObj?.message ||
          'Failed to analyze progress with AI. Please verify your Gemini API key in Settings > Secrets and try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-hmr-ws-client',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('@vite/client') || id.includes('vite/dist/client/client.mjs')) {
              const patched = code
                .replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled */'
                )
                .replace('console.debug("[vite] connecting...");', '');
              return { code: patched, map: null };
            }
            return null;
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Civic Command server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
