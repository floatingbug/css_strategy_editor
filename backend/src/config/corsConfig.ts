import type { CorsOptions } from 'cors';

// Browser origins differ per deployment, so they come from the environment.
// CORS_ORIGINS is a comma separated list; CLIENT_BASE_URL is the fallback.
const productionOrigins = (process.env.CORS_ORIGINS ?? process.env.CLIENT_BASE_URL ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);

const production: CorsOptions = {
    origin: productionOrigins,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
};

const develop: CorsOptions = {
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
};

const corsConfig = { production, develop };

export type CorsConfig = typeof corsConfig;

export default corsConfig;
