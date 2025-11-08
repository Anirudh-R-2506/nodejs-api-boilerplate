# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2025-01-08

### Added
- Initial boilerplate release
- JWT authentication with fingerprint validation
- Refresh token system with database whitelist
- User registration and login
- Protected user endpoints
- Request validation using Joi
- Error handling with ApiError
- Security middleware (Helmet, CORS, XSS)
- Rate limiting for auth endpoints
- Client fingerprinting (CAZ middleware)
- Request ID tracking
- Winston logging with Morgan HTTP logging
- Prisma ORM with PostgreSQL
- Redis client integration
- Code generation with Plop
- Comprehensive documentation

### Security
- bcryptjs password hashing
- JWT token signing and verification
- Device fingerprinting to prevent token sharing
- Refresh token whitelisting for revocation
- Rate limiting on authentication endpoints
- XSS protection middleware
- CORS with origin validation
- Helmet security headers

### Developer Experience
- Hot reload with Bun runtime
- Code generator for new endpoints
- TypeScript-like validation with Joi
- Structured error responses
- Request tracing with UUIDs
- Clean modular architecture

---

## Version Format

This project follows [Semantic Versioning](https://semver.org/):
- **MAJOR** version for incompatible API changes
- **MINOR** version for new functionality (backwards compatible)
- **PATCH** version for bug fixes (backwards compatible)
