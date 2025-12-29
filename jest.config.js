module.exports = {
    testEnvironment: 'node',
    testMatch: [
        '**/test/unit-tests/**/*.test.js',
        '**/test/unit-tests/**/*.spec.js',
        '**/test/unit-tests/**/*Test.js'
    ],
    collectCoverageFrom: [
        'apps/**/*.js',
        '!apps/**/node_modules/**',
        '!apps/**/vendor/**'
    ],
    coverageDirectory: 'coverage',
    verbose: true
};

