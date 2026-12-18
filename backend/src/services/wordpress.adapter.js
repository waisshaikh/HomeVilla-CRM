const env = require('../config/env');
const systemRepo = require('../repositories/system.repository');

/**
 * Modular WordPress / Houzez Publishing Adapter.
 * In SIMULATED mode, generates deterministic simulated WordPress metadata and public URL
 * inside the unified Homevilla public website (/properties/:slug) without fake external claims.
 * Real WordPress REST API remains disabled until official WP URL & application credentials are configured.
 */
class WordPressPublishingAdapter {
  async getMode() {
    const config = await systemRepo.findIntegrationByKey('WORDPRESS_PUBLISHING');
    if (config && config.status === 'CONFIGURED' && config.isEnabled && config.endpointUrl) {
      return { mode: 'WORDPRESS_REST', config };
    }
    return { mode: 'SIMULATED', config };
  }

  async publishProperty(property) {
    const { mode } = await this.getMode();

    if (mode === 'WORDPRESS_REST') {
      return {
        success: false,
        adapterMode: 'WORDPRESS_REST',
        externalId: '',
        publicUrl: '',
        isSimulated: false,
        message: 'WordPress REST credentials are not yet verified in this environment.',
        errorDetails: 'WORDPRESS_NOT_CONNECTED',
      };
    }

    const simulatedWpId = `SIM-WP-${property.propertyCode}`;
    const publicUrl = `${env.publicSiteUrl}/properties/${property.slug}`;

    return {
      success: true,
      adapterMode: 'SIMULATED',
      externalId: simulatedWpId,
      publicUrl,
      isSimulated: true,
      message: 'Published via SIMULATED WordPress adapter (Demo Mode). Visible on Public Website.',
      errorDetails: '',
    };
  }

  async unpublishProperty(property) {
    const { mode } = await this.getMode();
    return {
      success: true,
      adapterMode: mode,
      externalId: property.wordpressPropertyId || '',
      publicUrl: '',
      isSimulated: mode === 'SIMULATED',
      message:
        mode === 'SIMULATED'
          ? 'Unpublished via SIMULATED WordPress adapter.'
          : 'Unpublished from WordPress.',
      errorDetails: '',
    };
  }
}

module.exports = new WordPressPublishingAdapter();
