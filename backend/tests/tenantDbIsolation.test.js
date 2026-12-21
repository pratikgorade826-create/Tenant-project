
require('dotenv').config();

const assert = require('assert');
const { getTenantDb } = require('../config/tenantDbManager');
const getProjectItemModel = require('../models/ProjectItem');

(async () => {
    const tenantAConnection = getTenantDb('tenant_a_db');
    const tenantBConnection = getTenantDb('tenant_b_db');

    try {
        await Promise.all([
            tenantAConnection.asPromise(),
            tenantBConnection.asPromise()
        ]);

        const ItemA = getProjectItemModel(tenantAConnection);
        const ItemB = getProjectItemModel(tenantBConnection);

        const created = await ItemA.create({
            title: 'Secret Alpha Task',
            priority: 'high'
        });

        const leaked = await ItemB.findById(created._id);

        assert.strictEqual(
            leaked,
            null,
            'CRITICAL: Tenant A data leaked into Tenant B DB!'
        );

        console.log(
            'Physical DB isolation verified across tenant_a_db and tenant_b_db!'
        );

        await ItemA.findByIdAndDelete(created._id);
    } catch (error) {
        console.error('Isolation test failed:', error);
        process.exitCode = 1;
    } finally {
        await Promise.all([
            tenantAConnection.close(),
            tenantBConnection.close()
        ]);
    }
})();
