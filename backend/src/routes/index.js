const express = require('express');
const systemRoutes = require('./system.routes');
const authRoutes = require('./auth.routes');
const propertyRoutes = require('./property.routes');
const leadRoutes = require('./lead.routes');
const callRoutes = require('./call.routes');
const operationsRoutes = require('./operations.routes');

const router = express.Router();

router.use(systemRoutes);
router.use(authRoutes);
router.use(propertyRoutes);
router.use(leadRoutes);
router.use(callRoutes);
router.use(operationsRoutes);

module.exports = router;
