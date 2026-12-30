
const test = require('node:test');
const assert = require('node:assert/strict');

const { register, login } = require('../controllers/authController');

const createResponse = () => {
    const res = {
        statusCode: 200,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };

    return res;
};

test('Register returns 400 when name is missing', async () => {
    const req = {
        body: {
            email: 'user@example.com',
            password: 'password123'
        }
    };

    const res = createResponse();

    await register(req, res, (err) => {
        throw err;
    });

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
});

test('Register returns 400 for short password', async () => {
    const req = {
        body: {
            name: 'Test User',
            email: 'user@example.com',
            password: '123'
        }
    };

    const res = createResponse();

    await register(req, res, (err) => {
        throw err;
    });

    assert.equal(res.statusCode, 400);
});

test('Login returns 400 when credentials are missing', async () => {
    const req = {
        body: {
            email: '',
            password: ''
        }
    };

    const res = createResponse();

    await login(req, res, (err) => {
        throw err;
    });

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
});
