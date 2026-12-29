import '../node/env.js';
import { createEditorServer } from '../node/server.js';

const port = Number(process.env.PORT) || 5173;
createEditorServer().listen(port, '127.0.0.1', () => console.log(`Editor: http://localhost:${port}`));
