const { triggerCloudflarePagesDeploy } = require('./cloudflareDeploy');
const { onHomepageSnapshotWritten } = require('./snapshotAutoDeploy');

module.exports = {
  ...require('./setAdminClaim'),
  triggerCloudflarePagesDeploy,
  onHomepageSnapshotWritten,
  ...require('./homepageSnapshotAdmin'),
  ...require('./factoryReset'),
  ...require('./contactFormSubmit'),
};
