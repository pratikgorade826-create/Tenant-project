const { loadBackendEnv, validateBackendEnv } = require('./config/env');
loadBackendEnv();

const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const Tenant = require('./models/Tenant');
const bcrypt = require('bcryptjs');
const { getTenantDb } = require('./config/tenantDbManager');
const getTenantUserModel = require('./models/TenantUser');
const getProjectItemModel = require('./models/ProjectItem');

const seedTenantWorkspace = async ({ tenantRecord, adminUser, defaultProjects }) => {
    await Tenant.updateOne(
        { tenantId: tenantRecord.tenantId },
        { $setOnInsert: tenantRecord },
        { upsert: true, runValidators: true }
    );

    const tenantConn = getTenantDb(tenantRecord.dbName);
    await tenantConn.asPromise();

    const TenantUser = getTenantUserModel(tenantConn);
    await TenantUser.updateOne(
        { email: adminUser.email.toLowerCase() },
        { $setOnInsert: adminUser },
        { upsert: true, runValidators: true }
    );

    const ProjectItem = getProjectItemModel(tenantConn);
    for (const item of defaultProjects) {
        await ProjectItem.updateOne(
            { title: item.title },
            { $setOnInsert: item },
            { upsert: true, runValidators: true }
        );
    }

    return tenantConn;
};

const seedDatabase = async () => {
    const openedConnections = [];
    try {
        validateBackendEnv({ requireJwtSecret: false });
        await connectDB();

        await mongoose.connection
            .collection('tenants')
            .dropIndex('slug_1')
            .catch(() => {});

        const hash = await bcrypt.hash('password123', 10);

        const workspaces = [
            {
                tenantRecord: {
                    tenantId: 'T001',
                    companyName: 'ABC Ltd.',
                    subdomain: 'company-a',
                    dbName: 'tenant_a_db',
                    status: 'active',
                    branding: {
                        primaryColor: '#2563eb',
                        logo: ''
                    }
                },
                adminUser: {
                    name: 'Alice Admin',
                    email: 'admin@companya.com',
                    passwordHash: hash,
                    role: 'admin'
                },
                defaultProjects: [
                    {
                        title: 'Website Development',
                        description: 'Develop company website',
                        status: 'in-progress',
                        priority: 'high'
                    },
                    {
                        title: 'Database Design',
                        description: 'Design company database',
                        status: 'todo',
                        priority: 'medium'
                    }
                ]
            },
            {
                tenantRecord: {
                    tenantId: 'T002',
                    companyName: 'XYZ Pvt. Ltd.',
                    subdomain: 'company-b',
                    dbName: 'tenant_b_db',
                    status: 'active',
                    branding: {
                        primaryColor: '#16a34a',
                        logo: ''
                    }
                },
                adminUser: {
                    name: 'Bob Admin',
                    email: 'admin@companyb.com',
                    passwordHash: hash,
                    role: 'admin'
                },
                defaultProjects: [
                    {
                        title: 'Mobile Application',
                        description: 'Develop mobile application',
                        status: 'todo',
                        priority: 'high'
                    },
                    {
                        title: 'Testing',
                        description: 'Perform application testing',
                        status: 'in-progress',
                        priority: 'medium'
                    }
                ]
            }
        ];

        for (const workspace of workspaces) {
            const conn = await seedTenantWorkspace(workspace);
            openedConnections.push(conn);
            console.log(`Ensured tenant workspace '${workspace.tenantRecord.subdomain}' (${workspace.tenantRecord.dbName})`);
        }

        console.log('TenantOS database initialization complete (non-destructive).');
    } catch (error) {
        console.error('Database seeding failed:', error.message);
        process.exitCode = 1;
    } finally {
        await Promise.all(
            openedConnections.map((conn) => conn.close().catch(() => {}))
        );
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect().catch(() => {});
        }
    }
};

if (require.main === module) {
    seedDatabase();
}

module.exports = { seedDatabase };