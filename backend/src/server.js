import { createApp } from './app.js';
import { config } from './config/env.js';

const app = createApp();

app.listen(config.port, () => {
  console.log(
    `[Connect+ API] Running on http://localhost:${config.port}/api/v1 (mode: ${config.dataMode})`
  );
});
