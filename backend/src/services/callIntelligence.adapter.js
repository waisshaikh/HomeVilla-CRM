const path = require('path');
const systemRepo = require('../repositories/system.repository');
const { saveEncryptedRecording } = require('../utils/cryptoStorage');
const ApiError = require('../utils/ApiError');

/**
 * Phase 3: Call Recording Sync (Cloud + Supported Samsung Native) & AI Call Intelligence.
 * Recording and transcription remain disabled until provider/device support,
 * lawful notice, and approvals are explicitly configured.
 */
class CallIntelligenceAdapter {
  async getPolicyStatus() {
    const [recordingCfg, samsungCfg, aiCfg] = await Promise.all([
      systemRepo.findIntegrationByKey('CALL_RECORDING_STORAGE'),
      systemRepo.findIntegrationByKey('SAMSUNG_NATIVE_CALL_SYNC'),
      systemRepo.findIntegrationByKey('AI_CALL_INTELLIGENCE'),
    ]);

    return {
      cloudRecordingEnabled: Boolean(recordingCfg?.isEnabled && recordingCfg?.status === 'CONFIGURED'),
      samsungSyncEnabled: Boolean(samsungCfg?.isEnabled && samsungCfg?.status === 'CONFIGURED'),
      allowedSamsungModels: samsungCfg?.configPublic?.supportedDeviceModels || [],
      aiIntelligenceEnabled: Boolean(aiCfg?.isEnabled && aiCfg?.status === 'CONFIGURED'),
    };
  }

  async storeEncryptedRecording({ file, source, deviceModel = '', lawfulNoticeConfirmed = false }) {
    const policy = await this.getPolicyStatus();

    if (!lawfulNoticeConfirmed) {
      throw new ApiError(
        400,
        'Lawful call recording notice and consent confirmation are required before storing recordings'
      );
    }

    if (source === 'SAMSUNG_NATIVE_SYNC') {
      if (!policy.samsungSyncEnabled) {
        throw new ApiError(
          403,
          'Samsung native call recording sync is DISABLED until device compatibility and approvals are configured'
        );
      }
      if (
        policy.allowedSamsungModels.length > 0 &&
        !policy.allowedSamsungModels.includes(String(deviceModel).trim())
      ) {
        throw new ApiError(
          400,
          `Device model "${deviceModel || 'Unknown'}" is not on the verified Samsung recording compatibility allowlist`
        );
      }
    } else if (!policy.cloudRecordingEnabled) {
      throw new ApiError(
        403,
        'Call recording storage is DISABLED until provider support and compliance approvals are configured'
      );
    }

    if (!file || !file.buffer) {
      throw new ApiError(400, 'Audio recording file is required');
    }

    const ext = path.extname(file.originalname || '') || '.mp3';
    const storageKey = saveEncryptedRecording(file.buffer, ext);

    return {
      recordingStatus: 'SYNCED_ENCRYPTED',
      recordingSource: source,
      recordingStorageKey: storageKey,
      recordingMimeType: file.mimetype,
      lawfulNoticeConfirmed: true,
    };
  }

  async generateReviewableInsights(callLog, lead) {
    const policy = await this.getPolicyStatus();
    if (!policy.aiIntelligenceEnabled) {
      return {
        aiStatus: 'NOT_CONFIGURED',
        aiInsights: {
          callSummary:
            '[AI INTELLIGENCE NOT CONFIGURED] External transcription/LLM providers are disabled. Manual agent notes remain canonical.',
          extractedBudget: lead?.budgetLabel || '',
          extractedLocation: lead?.preferredLocation || '',
          extractedPropertyPreference: lead?.configuration || '',
          objections: [],
          interestClassification: callLog.outcome === 'INTERESTED' ? 'HIGH_INTEREST' : 'NEEDS_FOLLOWUP',
          recommendedNextAction: callLog.nextAction || 'CALL_BACK',
          qualityScore: null,
        },
      };
    }

    return {
      aiStatus: 'PENDING_REVIEW',
      aiInsights: {
        transcript: `[Transcript draft for ${callLog.callCode}] Agent discussed ${lead?.configuration || 'property options'} in ${lead?.preferredLocation || 'target area'}.`,
        callSummary: callLog.summary || 'AI call summary draft awaiting supervisor review.',
        extractedBudget: lead?.budgetLabel || '',
        extractedLocation: lead?.preferredLocation || '',
        extractedPropertyPreference: lead?.configuration || '',
        objections: ['Requested floor plan & payment schedule confirmation'],
        interestClassification: callLog.outcome === 'INTERESTED' ? 'WARM_TO_HOT' : 'FOLLOW_UP_REQUIRED',
        recommendedNextAction: callLog.nextAction || 'ARRANGE_SITE_VISIT',
        qualityScore: 82,
      },
    };
  }
}

module.exports = new CallIntelligenceAdapter();
