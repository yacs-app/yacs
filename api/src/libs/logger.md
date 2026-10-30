# Logging Guidelines

This project uses a centralized logging system based on the `debug` package for consistent and structured logging.

## Usage

### Import and Create Logger

```typescript
import { createLogger } from "../libs/logger";

const logger = createLogger("controller:user");
```

### Log Levels

```typescript
// Information messages
logger.info("User logged in", { userId: user.id });

// Error messages
logger.error("Database connection failed", { error: err.message });

// Debug messages (development)
logger.debug("Processing request", { data: requestData });

// Warning messages
logger.warn("Rate limit approaching", { usage: "80%" });
```

### Pre-configured Loggers

For common modules, use pre-configured loggers:

```typescript
import { serverLogger, controllerLogger, serviceLogger } from "../libs/logger";

serverLogger.info("Server started on port 3000");
controllerLogger.debug("Processing user request");
serviceLogger.error("Service unavailable");
```

## Environment Setup

Enable logging by setting the `DEBUG` environment variable:

```bash
# Enable all app logs
DEBUG=app:*

# Enable specific module logs
DEBUG=app:controller:*
DEBUG=app:service:*
DEBUG=app:model:*

# Enable multiple namespaces
DEBUG=app:controller:*,app:service:*
```

## Naming Conventions

Use hierarchical naming for loggers:

- `controller:user` - User controller
- `service:auth` - Authentication service
- `model:conversation` - Conversation model
- `libs:socket` - Socket utilities

## Migration from console.log

**Before:**

```typescript
console.log("User created:", user);
console.error("Database error:", err);
```

**After:**

```typescript
const logger = createLogger("service:user");

logger.info("User created", { user });
logger.error("Database error", { error: err });
```

## Benefits

- ✅ **Structured Logging**: Consistent format with timestamps and namespaces
- ✅ **Environment Control**: Enable/disable logs per environment
- ✅ **Performance**: Zero-cost when disabled in production
- ✅ **Filtering**: Enable only specific modules for debugging
- ✅ **Better Debugging**: Clear categorization and context
